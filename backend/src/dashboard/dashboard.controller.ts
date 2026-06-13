import { Controller, Get, Query } from "@nestjs/common";
import { ApiBearerAuth, ApiTags } from "@nestjs/swagger";
import { ok } from "../common/api-response";
import { AuthUser, CurrentUser } from "../common/current-user.decorator";
import { Permissions } from "../common/permissions.decorator";
import { DashboardService } from "./dashboard.service";

@ApiBearerAuth()
@ApiTags("Dashboard")
@Controller("dashboard")
export class DashboardController {
  constructor(private readonly dashboard: DashboardService) {}

  @Get("summary")
  @Permissions("dashboard.view")
  async summary(@CurrentUser() user: AuthUser, @Query("projectId") projectId?: string) {
    return ok(await this.dashboard.summary(user, projectId));
  }

  @Get("tickets-by-status")
  @Permissions("dashboard.view")
  async status(@CurrentUser() user: AuthUser, @Query("projectId") projectId?: string) {
    return ok(await this.dashboard.statusCounts(user, projectId));
  }

  @Get("my-work")
  @Permissions("dashboard.view")
  async myWork(@CurrentUser() user: AuthUser, @Query("projectId") projectId?: string) {
    return ok(await this.dashboard.myWork(user, projectId));
  }

  @Get("recent-activity")
  @Permissions("dashboard.view")
  async recent(@CurrentUser() user: AuthUser, @Query("projectId") projectId?: string) {
    return ok(await this.dashboard.recentActivity(user, projectId));
  }
}
