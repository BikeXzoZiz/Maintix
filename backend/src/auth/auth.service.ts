import { Injectable, UnauthorizedException } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { JwtService } from "@nestjs/jwt";
import * as bcrypt from "bcryptjs";
import { randomUUID } from "crypto";
import { PrismaService } from "../prisma/prisma.service";

const REFRESH_DAYS = 30;

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
    private readonly config: ConfigService
  ) {}

  async login(emailOrUsername: string, password: string) {
    const user = await this.prisma.user.findFirst({
      where: {
        isActive: true,
        deletedAt: null,
        OR: [{ email: emailOrUsername }, { username: emailOrUsername }]
      }
    });
    if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
      throw new UnauthorizedException("Invalid credentials");
    }

    await this.prisma.user.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } });
    return this.issueTokens(user.id);
  }

  async refresh(refreshToken: string) {
    const sessions = await this.prisma.refreshSession.findMany({
      where: { revokedAt: null, expiresAt: { gt: new Date() } },
      include: { user: true }
    });
    let session: (typeof sessions)[number] | null = null;
    for (const item of sessions) {
      if (await bcrypt.compare(refreshToken, item.tokenHash)) {
        session = item;
        break;
      }
    }
    if (!session || !session.user.isActive) throw new UnauthorizedException("Invalid refresh token");

    await this.prisma.refreshSession.update({ where: { id: session.id }, data: { lastUsedAt: new Date() } });
    return this.issueTokens(session.userId);
  }

  async logout(refreshToken?: string) {
    if (!refreshToken) return { success: true };
    const sessions = await this.prisma.refreshSession.findMany({ where: { revokedAt: null } });
    for (const session of sessions) {
      if (await bcrypt.compare(refreshToken, session.tokenHash)) {
        await this.prisma.refreshSession.update({ where: { id: session.id }, data: { revokedAt: new Date() } });
        break;
      }
    }
    return { success: true };
  }

  async me(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: {
        roles: { include: { role: { include: { permissions: { include: { permission: true } } } } } },
        memberships: { include: { project: true } }
      }
    });
    if (!user) throw new UnauthorizedException();
    return this.userPayload(user);
  }

  private async issueTokens(userId: string) {
    const refreshToken = randomUUID() + randomUUID();
    await this.prisma.refreshSession.create({
      data: {
        userId,
        tokenHash: await bcrypt.hash(refreshToken, 10),
        expiresAt: new Date(Date.now() + REFRESH_DAYS * 24 * 60 * 60 * 1000)
      }
    });
    const accessToken = await this.jwt.signAsync({ sub: userId });
    const user = await this.me(userId);
    return {
      accessToken,
      refreshToken,
      expiresIn: 900,
      user: user.user,
      projects: user.projects,
      permissions: user.permissions
    };
  }

  private userPayload(user: any) {
    const permissions = new Set<string>();
    const roles = user.roles.map((item: any) => {
      item.role.permissions.forEach((rp: any) => permissions.add(rp.permission.key));
      return { id: item.role.id, key: item.role.key, name: item.role.name };
    });
    if (roles.some((role: any) => role.key === "super_admin")) permissions.add("*");
    return {
      user: {
        id: user.id,
        fullName: user.fullName,
        email: user.email,
        username: user.username,
        phone: user.phone,
        isActive: user.isActive,
        roles
      },
      projects: user.memberships.map((item: any) => ({
        id: item.project.id,
        code: item.project.code,
        name: item.project.name,
        isActive: item.project.isActive
      })),
      permissions: [...permissions]
    };
  }
}
