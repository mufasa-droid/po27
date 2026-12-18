import { z } from "zod";

function isValidTimeZone(tz: string): boolean {
  try {
    Intl.DateTimeFormat(undefined, { timeZone: tz });
    return true;
  } catch {
    return false;
  }
}

export const updateSettingsSchema = z.object({
  displayName: z.string().trim().max(80).default(""),
  timezone: z
    .string()
    .trim()
    .refine(isValidTimeZone, { message: "Enter a valid IANA timezone (e.g. Africa/Lagos)." }),
  weekStartsOn: z.enum(["monday", "sunday", "saturday"]).default("monday"),
  planningDayStart: z.string().regex(/^\d{2}:\d{2}$/, "Use HH:MM format."),
  planningDayEnd: z.string().regex(/^\d{2}:\d{2}$/, "Use HH:MM format."),
  quietHoursStart: z.string().regex(/^\d{2}:\d{2}$/, "Use HH:MM format."),
  quietHoursEnd: z.string().regex(/^\d{2}:\d{2}$/, "Use HH:MM format."),
  aiEnabled: z.boolean().default(false),
});
