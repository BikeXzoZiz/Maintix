import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  UnsupportedMediaTypeException
} from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { AuthUser } from "../common/current-user.decorator";
import { page } from "../common/api-response";
import { canAccessProject } from "../projects/projects.service";
import { AssignTicketDto, CreateTicketDto, TicketQueryDto, UpdateStatusDto, UpdateTicketDto } from "./dto";

const transitions: Record<string, string[]> = {
  new: ["acknowledged", "assigned", "cancelled"],
  acknowledged: ["assigned", "cancelled"],
  assigned: ["in_progress", "cancelled"],
  in_progress: ["waiting", "completed", "cancelled"],
  waiting: ["in_progress", "cancelled"],
  completed: ["closed"],
  closed: [],
  cancelled: []
};

const allowedMime = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "video/mp4",
  "video/quicktime",
  "video/webm",
  "application/pdf",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
];

@Injectable()
export class TicketsService {
  constructor(private readonly prisma: PrismaService) {}

  async list(user: AuthUser, query: TicketQueryDto) {
    const where = this.listScope(user, query);
    const [data, total] = await Promise.all([
      this.prisma.ticket.findMany({
        where,
        skip: (query.page - 1) * query.limit,
        take: query.limit,
        orderBy: { [this.sortField(query.sort)]: query.order },
        include: this.includes()
      }),
      this.prisma.ticket.count({ where })
    ]);
    return page(data.map((ticket) => this.mapTicket(ticket)), query.page, query.limit, total);
  }

  async create(user: AuthUser, dto: CreateTicketDto) {
    if (!canAccessProject(user, dto.projectId)) throw new ForbiddenException("Project out of scope");
    if (!dto.buildingText && !dto.unitText && !dto.areaText) throw new BadRequestException("At least one location field is required");
    await this.assertRequesterPolicy(user, dto.projectId);
    const project = await this.prisma.project.findUniqueOrThrow({ where: { id: dto.projectId } });
    const locationText = [dto.buildingText, dto.floor && `Floor ${dto.floor}`, dto.unitText, dto.areaText].filter(Boolean).join(" / ");
    const ticketNo = await this.nextTicketNo(project.code);
    const slaDueAt = await this.calculateSlaDue(dto.projectId, dto.category, dto.priority);
    const ticket = await this.prisma.ticket.create({
      data: {
        ...dto,
        ticketNo,
        locationText,
        createdById: user.id,
        slaDueAt,
        slaStatus: this.slaStatus(slaDueAt)
      },
      include: this.includes()
    });
    await this.audit(user.id, dto.projectId, ticket.id, "ticket.create", "ticket", ticket.id, { ticketNo });
    return this.mapTicket(ticket, true);
  }

  async get(user: AuthUser, id: string) {
    const ticket = await this.findScoped(user, id);
    return this.mapTicket(ticket, true);
  }

  async update(user: AuthUser, id: string, dto: UpdateTicketDto) {
    const ticket = await this.findScoped(user, id);
    if (["closed", "cancelled"].includes(ticket.status)) throw new BadRequestException("Closed or cancelled ticket is read-only");
    const updated = await this.prisma.ticket.update({
      where: { id },
      data: dto,
      include: this.includes()
    });
    await this.audit(user.id, ticket.projectId, id, "ticket.update", "ticket", id, dto);
    return this.mapTicket(updated, true);
  }

  async assign(user: AuthUser, id: string, dto: AssignTicketDto) {
    const ticket = await this.findScoped(user, id);
    const technician = await this.prisma.user.findFirst({
      where: {
        id: dto.assignedToId,
        isActive: true,
        memberships: { some: { projectId: ticket.projectId } },
        roles: { some: { role: { key: "technician" }, projectId: ticket.projectId } }
      }
    });
    if (!technician) throw new BadRequestException("Assigned user must be an active technician in the project");
    if (ticket.status === "in_progress" && !dto.note) throw new BadRequestException("note is required when reassigning in progress ticket");
    const status = ["new", "acknowledged"].includes(ticket.status) ? "assigned" : ticket.status;
    const updated = await this.prisma.ticket.update({
      where: { id },
      data: { assignedToId: dto.assignedToId, status },
      include: this.includes()
    });
    await this.commentInternal(id, user.id, dto.note ?? `Assigned to ${technician.fullName}`);
    await this.audit(user.id, ticket.projectId, id, "ticket.assign", "ticket", id, dto);
    return this.mapTicket(updated, true);
  }

  async updateStatus(user: AuthUser, id: string, dto: UpdateStatusDto) {
    const ticket = await this.findScoped(user, id);
    const canProjectUpdate = user.permissions.includes("*") || user.permissions.includes("ticket.assign");
    if (!canProjectUpdate && ticket.assignedToId !== user.id) throw new ForbiddenException("Only assignee can update this ticket");
    if (!transitions[ticket.status]?.includes(dto.status)) throw new BadRequestException("TICKET_INVALID_STATUS_TRANSITION");
    if (dto.status === "completed" && !dto.note) throw new BadRequestException("note is required when completing ticket");
    const updated = await this.prisma.ticket.update({
      where: { id },
      data: {
        status: dto.status,
        closedAt: dto.status === "closed" ? new Date() : ticket.closedAt,
        cancelledAt: dto.status === "cancelled" ? new Date() : ticket.cancelledAt
      },
      include: this.includes()
    });
    if (dto.note) await this.commentInternal(id, user.id, dto.note);
    await this.audit(user.id, ticket.projectId, id, `ticket.status.${dto.status}`, "ticket", id, dto);
    return this.mapTicket(updated, true);
  }

  async close(user: AuthUser, id: string, note?: string) {
    return this.updateStatus(user, id, { status: "closed", note: note ?? "Closed" });
  }

  async cancel(user: AuthUser, id: string, note?: string) {
    const ticket = await this.findScoped(user, id);
    if (!transitions[ticket.status]?.includes("cancelled")) throw new BadRequestException("TICKET_INVALID_STATUS_TRANSITION");
    const updated = await this.prisma.ticket.update({
      where: { id },
      data: { status: "cancelled", cancelledAt: new Date() },
      include: this.includes()
    });
    if (note) await this.commentInternal(id, user.id, note);
    await this.audit(user.id, ticket.projectId, id, "ticket.cancel", "ticket", id, { note });
    return this.mapTicket(updated, true);
  }

  async comments(user: AuthUser, id: string, body: string) {
    const ticket = await this.findScoped(user, id);
    const comment = await this.commentInternal(id, user.id, body);
    await this.audit(user.id, ticket.projectId, id, "ticket.comment", "ticket_comment", comment.id);
    return comment;
  }

  async timeline(user: AuthUser, id: string) {
    const ticket = await this.findScoped(user, id);
    const [comments, audit] = await Promise.all([
      this.prisma.ticketComment.findMany({ where: { ticketId: id }, include: { author: true }, orderBy: { createdAt: "desc" } }),
      this.prisma.auditLog.findMany({ where: { ticketId: id }, include: { actor: true }, orderBy: { createdAt: "desc" } })
    ]);
    return [
      ...comments.map((item) => ({ id: item.id, type: "comment", body: item.body, actor: item.author?.fullName, createdAt: item.createdAt })),
      ...audit.map((item) => ({ id: item.id, type: item.action, body: item.action, actor: item.actor?.fullName, createdAt: item.createdAt }))
    ].sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  }

  async attachments(user: AuthUser, ticketId: string) {
    await this.findScoped(user, ticketId);
    return this.prisma.attachment.findMany({ where: { ticketId, deletedAt: null }, include: { uploadedBy: true }, orderBy: { uploadedAt: "desc" } });
  }

  async upload(user: AuthUser, ticketId: string, file: Express.Multer.File, attachmentType: string, description?: string) {
    const ticket = await this.findScoped(user, ticketId);
    if (!file) throw new BadRequestException("file is required");
    if (!allowedMime.includes(file.mimetype)) throw new UnsupportedMediaTypeException("ATTACHMENT_MIME_NOT_ALLOWED");
    const attachment = await this.prisma.attachment.create({
      data: {
        ticketId,
        fileName: file.originalname,
        filePath: file.path,
        mimeType: file.mimetype,
        fileSize: file.size,
        attachmentType,
        description,
        uploadedById: user.id
      },
      include: { uploadedBy: true }
    });
    await this.audit(user.id, ticket.projectId, ticketId, "attachment.upload", "attachment", attachment.id);
    return attachment;
  }

  async download(user: AuthUser, attachmentId: string) {
    const attachment = await this.prisma.attachment.findFirst({ where: { id: attachmentId, deletedAt: null }, include: { ticket: true } });
    if (!attachment) throw new NotFoundException("Attachment not found");
    await this.findScoped(user, attachment.ticketId);
    await this.audit(user.id, attachment.ticket.projectId, attachment.ticketId, "attachment.download", "attachment", attachment.id);
    return { url: `/api/v1/attachments/${attachment.id}/raw`, expiresIn: 600 };
  }

  async rawPath(user: AuthUser, attachmentId: string) {
    const attachment = await this.prisma.attachment.findFirst({ where: { id: attachmentId, deletedAt: null }, include: { ticket: true } });
    if (!attachment) throw new NotFoundException("Attachment not found");
    await this.findScoped(user, attachment.ticketId);
    return attachment.filePath;
  }

  async deleteAttachment(user: AuthUser, attachmentId: string) {
    const attachment = await this.prisma.attachment.findFirst({ where: { id: attachmentId, deletedAt: null }, include: { ticket: true } });
    if (!attachment) throw new NotFoundException("Attachment not found");
    await this.findScoped(user, attachment.ticketId);
    await this.prisma.attachment.update({ where: { id: attachmentId }, data: { deletedAt: new Date() } });
    await this.audit(user.id, attachment.ticket.projectId, attachment.ticketId, "attachment.delete", "attachment", attachment.id);
    return { success: true };
  }

  private async findScoped(user: AuthUser, id: string) {
    const ticket = await this.prisma.ticket.findFirst({ where: { id, deletedAt: null }, include: this.includes() });
    if (!ticket) throw new NotFoundException("Ticket not found");
    const canViewAll = user.permissions.includes("*") || user.permissions.includes("ticket.view_all");
    const canViewAssigned = user.permissions.includes("ticket.view_assigned") && ticket.assignedToId === user.id;
    const canViewOwn = user.permissions.includes("ticket.view_own") && ticket.createdById === user.id;
    if (!canAccessProject(user, ticket.projectId) || (!canViewAll && !canViewAssigned && !canViewOwn)) {
      throw new ForbiddenException("Ticket out of scope");
    }
    return ticket;
  }

  private listScope(user: AuthUser, query: TicketQueryDto) {
    if (query.projectId && !canAccessProject(user, query.projectId)) throw new ForbiddenException("Project out of scope");
    const canViewAll = user.permissions.includes("*") || user.permissions.includes("ticket.view_all");
    const canViewAssigned = user.permissions.includes("ticket.view_assigned");
    return {
      deletedAt: null,
      ...(query.projectId ? { projectId: query.projectId } : user.permissions.includes("*") ? {} : { projectId: { in: user.projectIds } }),
      ...(!canViewAll && canViewAssigned ? { assignedToId: user.id } : {}),
      ...(!canViewAll && !canViewAssigned ? { createdById: user.id } : {}),
      ...(query.status ? { status: { in: query.status.split(",") } } : {}),
      ...(query.priority ? { priority: { in: query.priority.split(",") } } : {}),
      ...(query.assignedToId ? { assignedToId: query.assignedToId } : {}),
      ...(query.slaStatus ? { slaStatus: { in: query.slaStatus.split(",") } } : {}),
      ...(query.search
        ? {
            OR: [
              { ticketNo: { contains: query.search, mode: "insensitive" } },
              { description: { contains: query.search, mode: "insensitive" } },
              { locationText: { contains: query.search, mode: "insensitive" } }
            ]
          }
        : {})
    };
  }

  private async assertRequesterPolicy(user: AuthUser, projectId: string) {
    if (user.permissions.includes("*")) return;
    const policy = await this.prisma.requesterPolicy.findFirst({
      where: { projectId, roleKey: { in: user.roleKeys }, canCreateTicket: true }
    });
    if (!policy) throw new ForbiddenException("Requester policy does not allow this role to create tickets");
  }

  private async nextTicketNo(projectCode: string) {
    const year = new Date().getUTCFullYear();
    const prefix = `TICKET-${projectCode}-${year}-`;
    const count = await this.prisma.ticket.count({ where: { ticketNo: { startsWith: prefix } } });
    return `${prefix}${String(count + 1).padStart(6, "0")}`;
  }

  private async calculateSlaDue(projectId: string, category: string, priority: string) {
    const policy =
      (await this.prisma.slaPolicy.findFirst({ where: { projectId, category, priority, isActive: true } })) ??
      (await this.prisma.slaPolicy.findFirst({ where: { projectId, category: "default", priority, isActive: true } }));
    if (!policy) return null;
    return new Date(Date.now() + policy.responseMins * 60 * 1000);
  }

  private slaStatus(slaDueAt: Date | null) {
    if (!slaDueAt) return "on_track";
    const diff = slaDueAt.getTime() - Date.now();
    if (diff < 0) return "breached";
    if (diff <= 60 * 60 * 1000) return "due_soon";
    return "on_track";
  }

  private includes() {
    return {
      project: true,
      assignedTo: true,
      createdBy: true,
      attachments: { where: { deletedAt: null }, include: { uploadedBy: true } },
      comments: { include: { author: true }, orderBy: { createdAt: "desc" as const }, take: 10 }
    };
  }

  private mapTicket(ticket: any, detail = false) {
    const base = {
      id: ticket.id,
      ticketNo: ticket.ticketNo,
      project: { id: ticket.project.id, code: ticket.project.code, name: ticket.project.name },
      locationText: ticket.locationText,
      category: ticket.category,
      priority: ticket.priority,
      status: ticket.status,
      slaStatus: this.slaStatus(ticket.slaDueAt),
      slaDueAt: ticket.slaDueAt,
      assignedTo: ticket.assignedTo
        ? { id: ticket.assignedTo.id, fullName: ticket.assignedTo.fullName, email: ticket.assignedTo.email }
        : null,
      requesterName: ticket.requesterName,
      createdAt: ticket.createdAt,
      updatedAt: ticket.updatedAt
    };
    if (!detail) return base;
    return {
      ...base,
      requesterPhone: ticket.requesterPhone,
      requesterEmail: ticket.requesterEmail,
      description: ticket.description,
      preferredAccessStartAt: ticket.preferredAccessStartAt,
      preferredAccessEndAt: ticket.preferredAccessEndAt,
      createdBy: { id: ticket.createdBy.id, fullName: ticket.createdBy.fullName },
      attachments: ticket.attachments,
      latestTimeline: ticket.comments.map((item: any) => ({
        id: item.id,
        type: "comment",
        body: item.body,
        actor: item.author.fullName,
        createdAt: item.createdAt
      }))
    };
  }

  private sortField(field: string) {
    return ["createdAt", "updatedAt", "priority", "status", "ticketNo"].includes(field) ? field : "createdAt";
  }

  private commentInternal(ticketId: string, authorId: string, body: string) {
    return this.prisma.ticketComment.create({ data: { ticketId, authorId, body } });
  }

  private audit(actorId: string, projectId: string, ticketId: string, action: string, entityType: string, entityId: string, metadata: any = {}) {
    return this.prisma.auditLog.create({ data: { actorId, projectId, ticketId, action, entityType, entityId, metadata } });
  }
}
