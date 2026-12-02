import type { ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { UserRole } from '@prisma/client';
import { RolesGuard } from './roles.guard';

function contextFor(user?: { id: string; role: UserRole }): ExecutionContext {
  return {
    getHandler: () => () => undefined,
    getClass: () => class {},
    switchToHttp: () => ({ getRequest: () => ({ user }) }),
  } as unknown as ExecutionContext;
}

describe('RolesGuard', () => {
  const reflector = new Reflector();
  const guard = new RolesGuard(reflector);

  afterEach(() => jest.restoreAllMocks());

  it('allows any signed-in user when no roles are required', () => {
    jest.spyOn(reflector, 'getAllAndOverride').mockReturnValue(undefined);
    expect(guard.canActivate(contextFor({ id: 'u', role: 'user' }))).toBe(true);
  });

  it('allows a matching role', () => {
    jest.spyOn(reflector, 'getAllAndOverride').mockReturnValue(['editor', 'admin']);
    expect(guard.canActivate(contextFor({ id: 'u', role: 'editor' }))).toBe(true);
  });

  it('rejects a plain user on an admin route with 403', () => {
    jest.spyOn(reflector, 'getAllAndOverride').mockReturnValue(['admin']);
    expect(() => guard.canActivate(contextFor({ id: 'u', role: 'user' }))).toThrow(
      expect.objectContaining({ status: 403 }),
    );
  });

  it('rejects a guest with 401', () => {
    jest.spyOn(reflector, 'getAllAndOverride').mockReturnValue(['admin']);
    expect(() => guard.canActivate(contextFor(undefined))).toThrow(
      expect.objectContaining({ status: 401 }),
    );
  });
});
