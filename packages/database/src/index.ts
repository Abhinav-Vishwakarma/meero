export {
  createDatabaseClient,
  type DatabaseConfig,
  type MeeroDatabase,
} from './client.js';

export * from './schema/index.js';

export {
  requireOrganizationId,
  findOrganizationById,
  findActiveMembership,
  listActivePoliciesForOrg,
} from './repositories/tenant-scope.js';

export { and, asc, desc, eq, inArray, isNull, sql } from 'drizzle-orm';
