import { neon, Pool, type NeonQueryFunction } from "@neondatabase/serverless";

export function getDatabaseUrl(): string | null {
  return process.env.DATABASE_URL || null;
}

/**
 * Returns a Neon serverless SQL tagged-template client for single-statement
 * parameterized queries, or null when DATABASE_URL is not configured.
 */
export function getSql(): NeonQueryFunction<false, false> | null {
  const url = getDatabaseUrl();
  if (!url) return null;
  return neon(url);
}

/**
 * Returns a Neon Pool for multi-statement transactions (e.g. payment ledger + entitlement).
 */
export function getPool(): Pool | null {
  const url = getDatabaseUrl();
  if (!url) return null;
  return new Pool({ connectionString: url });
}
