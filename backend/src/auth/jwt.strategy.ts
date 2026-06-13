import { Injectable, UnauthorizedException } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { PassportStrategy } from "@nestjs/passport";
import { ExtractJwt, Strategy } from "passport-jwt";
import { PrismaService } from "../prisma/prisma.service";

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(
    config: ConfigService,
    private readonly prisma: PrismaService
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: config.get<string>("JWT_ACCESS_SECRET") ?? "change_me_access_secret"
    });
  }

  async validate(payload: { sub: string }) {
    const user = await this.prisma.user.findFirst({
      where: { id: payload.sub, isActive: true, deletedAt: null },
      include: {
        roles: { include: { role: { include: { permissions: { include: { permission: true } } } } } },
        memberships: true
      }
    });
    if (!user) throw new UnauthorizedException("Invalid token");

    const roleKeys = user.roles.map((item) => item.role.key);
    const permissions = new Set<string>();
    user.roles.forEach((item) => item.role.permissions.forEach((rp) => permissions.add(rp.permission.key)));
    if (roleKeys.includes("super_admin")) permissions.add("*");

    return {
      id: user.id,
      roleKeys,
      permissions: [...permissions],
      projectIds: user.memberships.map((item) => item.projectId)
    };
  }
}
