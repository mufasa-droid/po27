/**
 * Returns a safe same-origin relative path for post-auth redirects.
 * Rejects protocol-relative URLs, backslash tricks (e.g. "/\\evil.com"),
 * and any URL whose resolved origin differs from the request origin.
 */
export function getSafeNextPath(
  nextParam: string | null,
  origin: string,
): string {
  if (!nextParam || !nextParam.startsWith("/") || nextParam.startsWith("//")) {
    return "/";
  }

  if (nextParam.startsWith("/\\") || nextParam.includes("\\")) {
    return "/";
  }

  try {
    const resolved = new URL(nextParam, origin);
    if (resolved.origin !== new URL(origin).origin) {
      return "/";
    }
    return `${resolved.pathname}${resolved.search}${resolved.hash}`;
  } catch {
    return "/";
  }
}
