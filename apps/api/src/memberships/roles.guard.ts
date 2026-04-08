import { Injectable, CanActivate, ExecutionContext, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { MembershipsService } from './memberships.service';

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private reflector: Reflector, private membershipsService: MembershipsService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const roles = this.reflector.get<string[]>('roles', context.getHandler());
    if (!roles) return true;

    const request = context.switchToHttp().getRequest();
    const user = request.user;
    const orgId = request.params.orgId;

    if (!user || !orgId) return false;

    const userRole = await this.membershipsService.getUserOrgRole(user.id, orgId);
    if (!userRole) throw new ForbiddenException('Not a member of this organization');

    if (!roles.includes(userRole)) throw new ForbiddenException('Insufficient permissions');

    return true;
  }
}
