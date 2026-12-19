import { verifyToken } from '@clerk/backend';

export interface ClerkVerifyConfig {
  secretKey: string;
  issuer: string;
}

export interface VerifiedClerkIdentity {
  clerkUserId: string;
  clerkOrgId: string | undefined;
  sessionId: string | undefined;
}

export class AuthenticationError extends Error {
  public readonly code = 'UNAUTHENTICATED' as const;

  constructor(message: string) {
    super(message);
    this.name = 'AuthenticationError';
  }
}

/**
 * Verifies a Clerk session JWT server-side. Never logs the raw token.
 */
export async function verifyClerkSessionToken(
  token: string,
  config: ClerkVerifyConfig,
): Promise<VerifiedClerkIdentity> {
  const trimmed = token.trim();
  if (!trimmed) {
    throw new AuthenticationError('Missing authentication token.');
  }

  try {
    const payload = await verifyToken(trimmed, {
      secretKey: config.secretKey,
    });

    if (payload.iss !== config.issuer) {
      throw new AuthenticationError('Token issuer mismatch.');
    }

    if (typeof payload.sub !== 'string' || payload.sub.length === 0) {
      throw new AuthenticationError('Token is missing subject claim.');
    }

    return {
      clerkUserId: payload.sub,
      clerkOrgId: typeof payload.org_id === 'string' ? payload.org_id : undefined,
      sessionId: typeof payload.sid === 'string' ? payload.sid : undefined,
    };
  } catch (err: unknown) {
    if (err instanceof AuthenticationError) {
      throw err;
    }
    throw new AuthenticationError('Invalid or expired authentication token.');
  }
}
