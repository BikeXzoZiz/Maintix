import { ForbiddenException, Injectable, NotFoundException } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { AuthUser } from "../common/current-user.decorator";

export function canAccessProject(user: AuthUser, projectId: string) {
  return user.permissions.includes("*") || user.projectIds.includes(projectId);
}

@Injectable()
export class ProjectsService {
  constructor(private readonly prisma: PrismaService) {}

  async list(user: AuthUser, search?: string) {
    return this.prisma.project.findMany({
      where: {
        isActive: true,
        ...(user.permissions.includes("*") ? {} : { id: { in: user.projectIds } }),
        ...(search ? { OR: [{ code: { contains: search, mode: "insensitive" } }, { name: { contains: search, mode: "insensitive" } }] } : {})
      },
      orderBy: { code: "asc" }
    });
  }

  async get(user: AuthUser, id: string) {
    if (!canAccessProject(user, id)) throw new ForbiddenException("Project out of scope");
    const project = await this.prisma.project.findFirst({ where: { id, isActive: true } });
    if (!project) throw new NotFoundException("Project not found");
    return project;
  }
}
