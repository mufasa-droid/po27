const SENSITIVE_KEY_PATTERN =
  /(password|secret|token|key|authorization|cookie|content|journal|notes|endpoint|email)/i;

export type LogLevel = "info" | "warn" | "error";

export function redactLogMetadata(
  metadata: Record<string, unknown>,
): Record<string, unknown> {
  const sanitized: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(metadata)) {
    if (SENSITIVE_KEY_PATTERN.test(key)) {
      sanitized[key] = "[REDACTED]";
    } else if (value && typeof value === "object" && !Array.isArray(value)) {
      sanitized[key] = redactLogMetadata(value as Record<string, unknown>);
    } else {
      sanitized[key] = value;
    }
  }
  return sanitized;
}

export function formatStructuredLog(
  level: LogLevel,
  message: string,
  options: {
    correlationId?: string;
    metadata?: Record<string, unknown>;
  } = {},
): string {
  return JSON.stringify({
    timestamp: new Date().toISOString(),
    level,
    message,
    correlationId: options.correlationId ?? crypto.randomUUID(),
    metadata: options.metadata ? redactLogMetadata(options.metadata) : {},
  });
}

export function logEvent(
  level: LogLevel,
  message: string,
  options?: {
    correlationId?: string;
    metadata?: Record<string, unknown>;
  },
): void {
  const line = formatStructuredLog(level, message, options);
  if (level === "error") {
    console.error(line);
  } else if (level === "warn") {
    console.warn(line);
  } else {
    console.info(line);
  }
}
