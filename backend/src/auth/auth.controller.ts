import { Body, Controller, Get, Post } from "@nestjs/common";
import { ApiBearerAuth, ApiTags } from "@nestjs/swagger";
import { CurrentUser, AuthUser } from "../common/current-user.decorator";
import { ok } from "../common/api-response";
import { AuthService } from "./auth.service";
import { LoginDto, RefreshDto } from "./dto";
import { Public } from "./public.decorator";

@ApiTags("Auth")
@Controller()
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Public()
  @Post("auth/login")
  async login(@Body() dto: LoginDto) {
    return ok(await this.auth.login(dto.emailOrUsername, dto.password));
  }

  @Public()
  @Post("auth/refresh")
  async refresh(@Body() dto: RefreshDto) {
    return ok(await this.auth.refresh(dto.refreshToken));
  }

  @Post("auth/logout")
  async logout(@Body() dto: Partial<RefreshDto>) {
    return ok(await this.auth.logout(dto.refreshToken));
  }

  @ApiBearerAuth()
  @Get("me")
  async me(@CurrentUser() user: AuthUser) {
    return ok(await this.auth.me(user.id));
  }
}
