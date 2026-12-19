import { ROLE_DEFAULT_PERMISSIONS } from '@meero/authorization';
import type { MeeroFastifyApp } from '../app.js';
import { authenticateRequest } from '../plugins/auth.js';
import type { AppDependencies } from '../types.js';

export function registerAuthRoutes(app: MeeroFastifyApp, deps: AppDependencies): void {
  app.get(
    '/api/v1/auth/me',
    {
      schema: {
        tags: ['public', 'auth'],
        summary: 'Return current authenticated actor and effective permissions (UX hints only)',
      },
    },
    async (req) => {
      const actor = await authenticateRequest(req, deps);
      return {
        principalId: actor.principalId,
        organizationId: actor.organizationId,
        role: actor.role,
        scope: actor.scope,
        isDemoOrg: actor.isDemoOrg,
        permissions: ROLE_DEFAULT_PERMISSIONS[actor.role],
      };
    },
  );
}
