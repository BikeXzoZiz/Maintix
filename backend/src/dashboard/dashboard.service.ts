import { ForbiddenException, Injectable } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { AuthUser } from "../common/current-user.decorator";
import { canAccessProject } from "../projects/projects.service";

@Injectable()
export class DashboardService {
  constructor(private readonly prisma: PrismaService) {}

  async summary(user: AuthUser, projectId?: string) {
    const where = this.scope(user, projectId);
    const [newTickets, inProgressTickets, dueSoonTickets, breachedTickets, unassignedTickets, myOpenTickets] = await Promise.all([
      this.prisma.ticket.count({ where: { ...where, status: "new" } }),
      this.prisma.ticket.count({ where: { ...where, status: { in: ["assigned", "in_progress", "waiting"] } } }),
      this.prisma.ticket.count({ where: { ...where, slaDueAt: { gt: new Date(), lte: new Date(Date.now() + 60 * 60 * 1000) } } }),
      this.prisma.ticket.count({ where: { ...where, slaDueAt: { lt: new Date() }, status: { notIn: ["closed", "cancelled"] } } }),
      this.prisma.ticket.count({ where: { ...where, assignedToId: null, status: { notIn: ["closed", "cancelled"] } } }),
      this.prisma.ticket.count({ where: { ...where, assignedToId: user.id, status: { notIn: ["closed", "cancelled"] } } })
    ]);
    return { newTickets, inProgressTickets, dueSoonTickets, breachedTickets, unassignedTickets, myOpenTickets };
  }

  async statusCounts(user: AuthUser, projectId?: string) {
    const rows = await this.prisma.ticket.groupBy({
      by: ["status"],
      where: this.scope(user, projectId),
      _count: { status: true }
    });
    return rows.map((row) => ({ status: row.status, count: row._count.status }));
  }

  async myWork(user: AuthUser, projectId?: string) {
    return this.prisma.ticket.findMany({
      where: { ...this.scope(user, projectId), assignedToId: user.id, status: { notIn: ["closed", "cancelled"] } },
      include: { project: true, assignedTo: true },
      orderBy: { createdAt: "desc" },
      take: 10
    });
  }

  async recentActivity(user: AuthUser, projectId?: string) {
    const projectWhere = this.projectScope(user, projectId);
    return this.prisma.auditLog.findMany({
      where: projectWhere,
      include: { actor: true },
      orderBy: { createdAt: "desc" },
      take: 20
    });
  }

  private scope(user: AuthUser, projectId?: string) {
    if (projectId && !canAccessProject(user, projectId)) throw new ForbiddenException("Project out of scope");
    return {
      deletedAt: null,
      ...(projectId ? { projectId } : user.permissions.includes("*") ? {} : { projectId: { in: user.projectIds } })
    };
  }

  private projectScope(user: AuthUser, projectId?: string) {
    if (projectId && !canAccessProject(user, projectId)) throw new ForbiddenException("Project out of scope");
    if (projectId) return { projectId };
    if (user.permissions.includes("*")) return {};
    return { projectId: { in: user.projectIds } };
  }
}
