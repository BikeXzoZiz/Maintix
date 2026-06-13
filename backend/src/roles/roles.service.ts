import { ConflictException, Injectable, NotFoundException } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { UpsertRoleDto } from "./dto";

@Injectable()
export class RolesService {
  constructor(private readonly prisma: PrismaService) {}

  list() {
    return this.prisma.role.findMany({
      include: { permissions: { include: { permission: true } } },
      orderBy: { key: "asc" }
    });
  }

  permissions() {
    return this.prisma.permission.findMany({ orderBy: [{ module: "asc" }, { action: "asc" }] });
  }

  async create(dto: UpsertRoleDto) {
    const role = await this.prisma.role.create({
      data: { key: dto.key, name: dto.name, description: dto.description, isSystem: false }
    });
    await this.replacePermissions(role.id, dto.permissionKeys);
    return this.get(role.id);
  }

  async update(id: string, dto: UpsertRoleDto) {
    const existing = await this.prisma.role.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException("Role not found");
    if (existing.isSystem && dto.key !== existing.key) throw new ConflictException("Cannot change system role key");
    await this.prisma.role.update({ where: { id }, data: { name: dto.name, description: dto.description, key: existing.key } });
    await this.replacePermissions(id, dto.permissionKeys);
    return this.get(id);
  }

  async get(id: string) {
    const role = await this.prisma.role.findUnique({
      where: { id },
      include: { permissions: { include: { permission: true } } }
    });
    if (!role) throw new NotFoundException("Role not found");
    return role;
  }

  private async replacePermissions(roleId: string, keys: string[]) {
    const permissions = await this.prisma.permission.findMany({ where: { key: { in: keys } } });
    await this.prisma.$transaction([
      this.prisma.rolePermission.deleteMany({ where: { roleId } }),
      this.prisma.rolePermission.createMany({
        data: permissions.map((permission) => ({ roleId, permissionId: permission.id })),
        skipDuplicates: true
      })
    ]);
  }
}
