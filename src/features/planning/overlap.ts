export interface TimeBlockInterval {
  id: string;
  title: string;
  scheduledStartAt: string;
  scheduledEndAt: string;
}

/**
 * Checks whether a candidate [start, end) interval overlaps any existing time block.
 * Adjacent blocks (end === otherStart) do not overlap.
 */
export function findOverlappingTimeBlock(
  candidateStartIso: string,
  candidateEndIso: string,
  existingBlocks: readonly TimeBlockInterval[],
  ignoreTaskId?: string,
): TimeBlockInterval | null {
  const candidateStart = new Date(candidateStartIso).getTime();
  const candidateEnd = new Date(candidateEndIso).getTime();

  for (const block of existingBlocks) {
    if (ignoreTaskId && block.id === ignoreTaskId) continue;
    const start = new Date(block.scheduledStartAt).getTime();
    const end = new Date(block.scheduledEndAt).getTime();
    if (candidateStart < end && candidateEnd > start) {
      return block;
    }
  }

  return null;
}

/**
 * Computes planned minutes and available capacity minutes for a day.
 */
export function calculateDailyCapacity(
  blocks: readonly Pick<TimeBlockInterval, "scheduledStartAt" | "scheduledEndAt">[],
  planningDayStartHHMM: string,
  planningDayEndHHMM: string,
): {
  plannedMinutes: number;
  availableMinutes: number;
  utilizationPercent: number;
} {
  const plannedMinutes = blocks.reduce((sum, block) => {
    const ms =
      new Date(block.scheduledEndAt).getTime() -
      new Date(block.scheduledStartAt).getTime();
    return sum + Math.max(0, Math.round(ms / 60_000));
  }, 0);

  const toMinutes = (hhmm: string) => {
    const [h, m] = hhmm.split(":").map(Number);
    return (h ?? 0) * 60 + (m ?? 0);
  };

  const startMins = toMinutes(planningDayStartHHMM);
  const endMins = toMinutes(planningDayEndHHMM);
  const availableMinutes = Math.max(60, endMins - startMins);
  const utilizationPercent = Math.min(
    100,
    Math.round((plannedMinutes / availableMinutes) * 100),
  );

  return { plannedMinutes, availableMinutes, utilizationPercent };
}
