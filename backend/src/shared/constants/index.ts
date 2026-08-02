import { ROLES, ROLE_PERMISSIONS } from '@shared/constants/roles';
import type { Role } from '@shared/enums';

export function isRole(value: unknown): value is Role {
  return typeof value === 'string' && Object.values(ROLES).includes(value as Role);
}

export function hasPermission(role: Role, permission: string): boolean {
  if (permission === '*') return true;
  const perms = ROLE_PERMISSIONS[role];
  return perms.includes('*') || perms.includes(permission);
}

export function isAdmin(role: string): boolean {
  return role === ROLES.ADMIN;
}
