import { Body, Controller, Get, Param, Patch, Post } from "@nestjs/common";
import { ApiBearerAuth, ApiTags } from "@nestjs/swagger";
import { ok } from "../common/api-response";
import { Permissions } from "../common/permissions.decorator";
import { UpsertRoleDto } from "./dto";
import { RolesService } from "./roles.service";

@ApiBearerAuth()
@ApiTags("Roles")
@Controller()
export class RolesController {
  constructor(private readonly roles: RolesService) {}

  @Get("roles")
  @Permissions("role.view")
  async list() {
    return ok(await this.roles.list());
  }

  @Post("roles")
  @Permissions("role.manage")
  async create(@Body() dto: UpsertRoleDto) {
    return ok(await this.roles.create(dto));
  }

  @Get("roles/:id")
  @Permissions("role.view")
  async get(@Param("id") id: string) {
    return ok(await this.roles.get(id));
  }

  @Patch("roles/:id")
  @Permissions("role.manage")
  async update(@Param("id") id: string, @Body() dto: UpsertRoleDto) {
    return ok(await this.roles.update(id, dto));
  }

  @Get("permissions")
  @Permissions("role.view")
  async permissions() {
    return ok(await this.roles.permissions());
  }
}
