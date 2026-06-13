import { Body, Controller, Get, Param, Put, Post } from "@nestjs/common";
import { ApiBearerAuth, ApiTags } from "@nestjs/swagger";
import { ok } from "../common/api-response";
import { AuthUser, CurrentUser } from "../common/current-user.decorator";
import { Permissions } from "../common/permissions.decorator";
import { SettingsService } from "./settings.service";
import { SlaPolicyDto, UpdateRequesterPoliciesDto, WorkCalendarDto } from "./dto";

@ApiBearerAuth()
@ApiTags("Settings")
@Controller()
export class SettingsController {
  constructor(private readonly settings: SettingsService) {}

  @Get("projects/:projectId/requester-policies")
  @Permissions("ticket.requester_policy.manage")
  async requesterPolicies(@CurrentUser() user: AuthUser, @Param("projectId") projectId: string) {
    return ok(await this.settings.requesterPolicies(user, projectId));
  }

  @Put("projects/:projectId/requester-policies")
  @Permissions("ticket.requester_policy.manage")
  async updateRequesterPolicies(
    @CurrentUser() user: AuthUser,
    @Param("projectId") projectId: string,
    @Body() dto: UpdateRequesterPoliciesDto
  ) {
    return ok(await this.settings.updateRequesterPolicies(user, projectId, dto));
  }

  @Get("projects/:projectId/sla-policies")
  @Permissions("sla.view")
  async sla(@CurrentUser() user: AuthUser, @Param("projectId") projectId: string) {
    return ok(await this.settings.listSla(user, projectId));
  }

  @Post("projects/:projectId/sla-policies")
  @Permissions("sla.manage")
  async upsertSla(@CurrentUser() user: AuthUser, @Param("projectId") projectId: string, @Body() dto: SlaPolicyDto) {
    return ok(await this.settings.upsertSla(user, projectId, dto));
  }

  @Get("projects/:projectId/calendar")
  @Permissions("calendar.view")
  async calendar(@CurrentUser() user: AuthUser, @Param("projectId") projectId: string) {
    return ok(await this.settings.calendar(user, projectId));
  }

  @Put("projects/:projectId/calendar")
  @Permissions("calendar.manage")
  async updateCalendar(@CurrentUser() user: AuthUser, @Param("projectId") projectId: string, @Body() dto: WorkCalendarDto) {
    return ok(await this.settings.updateCalendar(user, projectId, dto));
  }
}
