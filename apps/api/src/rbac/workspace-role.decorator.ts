import { SetMetadata } from '@nestjs/common';
import type { Role } from '@prisma/client';

export const WORKSPACE_ROLES_KEY = 'workspace_roles';

export function RequireWorkspaceRole(...roles: Role[]) {
  return SetMetadata(WORKSPACE_ROLES_KEY, roles);
}

