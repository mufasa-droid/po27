import { z } from "zod";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Validates any PostgreSQL-compatible 36-character hexadecimal UUID
 * (including deterministic md5-derived seed UUIDs).
 */
export function pgUuid(message = "Invalid UUID.") {
  return z.string().regex(UUID_REGEX, message);
}
