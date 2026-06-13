import { Body, Controller, Get, Param, Patch, Post, Query } from "@nestjs/common";
import { ApiBearerAuth, ApiTags } from "@nestjs/swagger";
import { ok } from "../common/api-response";
import { AuthUser, CurrentUser } from "../common/current-user.decorator";
import { PaginationDto } from "../common/pagination.dto";
import { Permissions } from "../common/permissions.decorator";
import { CreateUserDto, ResetPasswordDto, UpdateUserDto } from "./dto";
import { UsersService } from "./users.service";

@ApiBearerAuth()
@ApiTags("Users")
@Controller("users")
export class UsersController {
  constructor(private readonly users: UsersService) {}

  @Get()
  @Permissions("user.view")
  list(@CurrentUser() user: AuthUser, @Query() query: PaginationDto & { projectId?: string }) {
    return this.users.list(user, query);
  }

  @Post()
  @Permissions("user.create")
  async create(@CurrentUser() user: AuthUser, @Body() dto: CreateUserDto) {
    return ok(await this.users.create(user, dto));
  }

  @Get(":id")
  @Permissions("user.view")
  async get(@CurrentUser() user: AuthUser, @Param("id") id: string) {
    return ok(await this.users.get(user, id));
  }

  @Patch(":id")
  @Permissions("user.update")
  async update(@CurrentUser() user: AuthUser, @Param("id") id: string, @Body() dto: UpdateUserDto) {
    return ok(await this.users.update(user, id, dto));
  }

  @Post(":id/deactivate")
  @Permissions("user.deactivate")
  async deactivate(@CurrentUser() user: AuthUser, @Param("id") id: string) {
    return ok(await this.users.deactivate(user, id));
  }

  @Post(":id/reset-password")
  @Permissions("user.reset_password")
  async resetPassword(@CurrentUser() user: AuthUser, @Param("id") id: string, @Body() dto: ResetPasswordDto) {
    return ok(await this.users.resetPassword(user, id, dto));
  }
}
