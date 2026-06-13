import { BadRequestException, ConflictException, ForbiddenException, Injectable, NotFoundException } from "@nestjs/common";
import * as bcrypt from "bcryptjs";
import { PrismaService } from "../prisma/prisma.service";
import { AuthUser } from "../common/current-user.decorator";
import { PaginationDto } from "../common/pagination.dto";
import { page } from "../common/api-response";
import { canAccessProject } from "../projects/projects.service";
import { CreateUserDto, ResetPasswordDto, UpdateUserDto } from "./dto";

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  async list(user: AuthUser, query: PaginationDto & { projectId?: string }) {
    if (query.projectId && !canAccessProject(user, query.projectId)) throw new ForbiddenException("Project out of scope");
    const projectIds = query.projectId ? [query.projectId] : user.permissions.includes("*") ? undefined : user.projectIds;
    const where: any = {
      deletedAt: null,
      ...(query.search
        ? {
            OR: [
              { fullName: { contains: query.search, mode: "insensitive" } },
              { email: { contains: query.search, mode: "insensitive" } },
              { username: { contains: query.search, mode: "insensitive" } }
            ]
          }
        : {}),
      ...(projectIds ? { memberships: { some: { projectId: { in: projectIds } } } } : {})
    };
    const [data, total] = await Promise.all([
      this.prisma.user.findMany({
        where,
        skip: (query.page - 1) * query.limit,
        take: query.limit,
        orderBy: { fullName: "asc" },
        include: { roles: { include: { role: true } }, memberships: { include: { project: true } } }
      }),
      this.prisma.user.count({ where })
    ]);
    return page(data.map(this.mapUser), query.page, query.limit, total);
  }

  async create(actor: AuthUser, dto: CreateUserDto) {
    if (!dto.email && !dto.username) throw new BadRequestException("email or username is required");
    this.assertProjects(actor, dto.projectIds);
    const duplicateChecks = [dto.email ? { email: dto.email } : null, dto.username ? { username: dto.username } : null].filter(Boolean) as any[];
    const exists = await this.prisma.user.findFirst({ where: { OR: duplicateChecks } });
    if (exists) throw new ConflictException("Duplicate email or username");

    const created = await this.prisma.user.create({
      data: {
        fullName: dto.fullName,
        email: dto.email,
        username: dto.username,
        phone: dto.phone,
        isActive: dto.isActive,
        passwordHash: await bcrypt.hash(dto.password, 10),
        memberships: { createMany: { data: dto.projectIds.map((projectId) => ({ projectId })) } },
        roles: { createMany: { data: dto.projectIds.map((projectId) => ({ roleId: dto.roleId, projectId })) } }
      }
    });
    await this.audit(actor.id, "user.create", "user", created.id);
    return this.get(actor, created.id);
  }

  async get(actor: AuthUser, id: string) {
    const user = await this.prisma.user.findFirst({
      where: { id, deletedAt: null },
      include: { roles: { include: { role: true } }, memberships: { include: { project: true } } }
    });
    if (!user) throw new NotFoundException("User not found");
    if (!actor.permissions.includes("*") && !user.memberships.some((item) => actor.projectIds.includes(item.projectId))) {
      throw new ForbiddenException("User out of scope");
    }
    return this.mapUser(user);
  }

  async update(actor: AuthUser, id: string, dto: UpdateUserDto) {
    const target = await this.get(actor, id);
    const projectIds = dto.projectIds ?? target.projects.map((project: any) => project.id);
    this.assertProjects(actor, projectIds);

    await this.prisma.$transaction([
      this.prisma.user.update({
        where: { id },
        data: { fullName: dto.fullName, phone: dto.phone, isActive: dto.isActive }
      }),
      ...(dto.projectIds
        ? [
            this.prisma.userProject.deleteMany({ where: { userId: id } }),
            this.prisma.userProject.createMany({ data: projectIds.map((projectId) => ({ userId: id, projectId })), skipDuplicates: true })
          ]
        : []),
      ...(dto.roleId
        ? [
            this.prisma.userRole.deleteMany({ where: { userId: id } }),
            this.prisma.userRole.createMany({ data: projectIds.map((projectId) => ({ userId: id, roleId: dto.roleId!, projectId })), skipDuplicates: true })
          ]
        : [])
    ]);
    await this.audit(actor.id, "user.update", "user", id);
    return this.get(actor, id);
  }

  async deactivate(actor: AuthUser, id: string) {
    await this.get(actor, id);
    await this.prisma.user.update({ where: { id }, data: { isActive: false } });
    await this.audit(actor.id, "user.deactivate", "user", id);
    return { success: true };
  }

  async resetPassword(actor: AuthUser, id: string, dto: ResetPasswordDto) {
    await this.get(actor, id);
    await this.prisma.user.update({ where: { id }, data: { passwordHash: await bcrypt.hash(dto.password, 10) } });
    await this.audit(actor.id, "user.reset_password", "user", id);
    return { success: true };
  }

  private assertProjects(user: AuthUser, projectIds: string[]) {
    if (user.permissions.includes("*")) return;
    if (projectIds.some((projectId) => !user.projectIds.includes(projectId))) {
      throw new ForbiddenException("Project out of scope");
    }
  }

  private mapUser(user: any) {
    return {
      id: user.id,
      fullName: user.fullName,
      email: user.email,
      username: user.username,
      phone: user.phone,
      isActive: user.isActive,
      roles: user.roles.map((item: any) => ({ id: item.role.id, key: item.role.key, name: item.role.name })),
      projects: user.memberships.map((item: any) => ({ id: item.project.id, code: item.project.code, name: item.project.name }))
    };
  }

  private audit(actorId: string, action: string, entityType: string, entityId: string) {
    return this.prisma.auditLog.create({ data: { actorId, action, entityType, entityId } });
  }
}
