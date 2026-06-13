import { Controller, Get, Param, Query } from "@nestjs/common";
import { ApiBearerAuth, ApiTags } from "@nestjs/swagger";
import { ok } from "../common/api-response";
import { CurrentUser, AuthUser } from "../common/current-user.decorator";
import { Permissions } from "../common/permissions.decorator";
import { ProjectsService } from "./projects.service";

@ApiBearerAuth()
@ApiTags("Projects")
@Controller("projects")
export class ProjectsController {
  constructor(private readonly projects: ProjectsService) {}

  @Get()
  @Permissions("project.view")
  async list(@CurrentUser() user: AuthUser, @Query("search") search?: string) {
    return ok(await this.projects.list(user, search));
  }

  @Get(":id")
  @Permissions("project.view")
  async get(@CurrentUser() user: AuthUser, @Param("id") id: string) {
    return ok(await this.projects.get(user, id));
  }
}
