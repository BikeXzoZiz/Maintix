import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { PERMISSIONS_KEY } from "./permissions.decorator";

@Injectable()
export class PermissionGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const required = this.reflector.getAllAndOverride<string[]>(PERMISSIONS_KEY, [
      context.getHandler(),
      context.getClass()
    ]);
    if (!required?.length) return true;

    const user = context.switchToHttp().getRequest().user;
    if (user?.permissions?.includes("*")) return true;
    const ok = required.some((permission) => user?.permissions?.includes(permission));
    if (!ok) throw new ForbiddenException("Missing permission");
    return true;
  }
}
