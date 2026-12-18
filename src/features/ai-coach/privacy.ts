/**
 * Pure filter ensuring private journal entries (aiContextAllowed !== true)
 * are never included in AI context.
 */
export function filterPermittedReflections<
  T extends { aiContextAllowed: boolean },
>(reflections: readonly T[]): { permitted: T[]; excludedCount: number } {
  const permitted: T[] = [];
  let excludedCount = 0;

  for (const item of reflections) {
    if (item.aiContextAllowed === true) {
      permitted.push(item);
    } else {
      excludedCount += 1;
    }
  }

  return { permitted, excludedCount };
}
