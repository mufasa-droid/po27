/**
 * Checks whether a user email is permitted under the private-access allowlist.
 * When the allowlist is empty, access relies on Supabase Auth having public signups disabled.
 */
export function isEmailAllowed(
  email: string | null | undefined,
  allowlist: readonly string[],
): boolean {
  if (allowlist.length === 0) {
    return true;
  }

  if (!email) {
    return false;
  }

  const normalized = email.trim().toLowerCase();
  return allowlist.some((allowed) => allowed.trim().toLowerCase() === normalized);
}
