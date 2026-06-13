import { BadRequestException, ForbiddenException, Injectable } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { AuthUser } from "../common/current-user.decorator";
import { canAccessProject } from "../projects/projects.service";
import { SlaPolicyDto, UpdateRequesterPoliciesDto, WorkCalendarDto } from "./dto";

@Injectable()
export class SettingsService {
  constructor(private readonly prisma: PrismaService) {}

  requesterPolicies(user: AuthUser, projectId: string) {
    this.assertProject(user, projectId);
    return this.prisma.requesterPolicy.findMany({ where: { projectId }, orderBy: { roleKey: "asc" } });
  }

  async updateRequesterPolicies(user: AuthUser, projectId: string, dto: UpdateRequesterPoliciesDto) {
    this.assertProject(user, projectId);
    await this.prisma.$transaction(
      dto.policies.map((policy) =>
        this.prisma.requesterPolicy.upsert({
          where: { projectId_roleKey: { projectId, roleKey: policy.roleKey } },
          create: { projectId, roleKey: policy.roleKey, canCreateTicket: policy.canCreateTicket },
          update: { canCreateTicket: policy.canCreateTicket }
        })
      )
    );
    await this.audit(user.id, projectId, "requester_policy.update", "requester_policy", projectId);
    return this.requesterPolicies(user, projectId);
  }

  listSla(user: AuthUser, projectId: string) {
    this.assertProject(user, projectId);
    return this.prisma.slaPolicy.findMany({ where: { projectId, isActive: true }, orderBy: [{ category: "asc" }, { priority: "asc" }] });
  }

  async upsertSla(user: AuthUser, projectId: string, dto: SlaPolicyDto) {
    this.assertProject(user, projectId);
    const policy = await this.prisma.slaPolicy.upsert({
      where: { projectId_category_priority: { projectId, category: dto.category, priority: dto.priority } },
      create: { projectId, ...dto, dueSoonMins: dto.dueSoonMins ?? 60 },
      update: { responseMins: dto.responseMins, calendarMode: dto.calendarMode, dueSoonMins: dto.dueSoonMins ?? 60, isActive: true }
    });
    await this.audit(user.id, projectId, "sla_policy.upsert", "sla_policy", policy.id);
    return policy;
  }

  async calendar(user: AuthUser, projectId: string) {
    this.assertProject(user, projectId);
    return this.prisma.workCalendar.upsert({
      where: { projectId },
      create: { projectId },
      update: {}
    });
  }

  async updateCalendar(user: AuthUser, projectId: string, dto: WorkCalendarDto) {
    this.assertProject(user, projectId);
    if (dto.endTime <= dto.startTime) throw new BadRequestException("endTime must be after startTime");
    const calendar = await this.prisma.workCalendar.upsert({
      where: { projectId },
      create: { projectId, ...dto, holidays: dto.holidays ?? [] },
      update: { ...dto, holidays: dto.holidays ?? [] }
    });
    await this.audit(user.id, projectId, "work_calendar.update", "work_calendar", calendar.id);
    return calendar;
  }

  private assertProject(user: AuthUser, projectId: string) {
    if (!canAccessProject(user, projectId)) throw new ForbiddenException("Project out of scope");
  }

  private audit(actorId: string, projectId: string, action: string, entityType: string, entityId: string) {
    return this.prisma.auditLog.create({ data: { actorId, projectId, action, entityType, entityId } });
  }
}
