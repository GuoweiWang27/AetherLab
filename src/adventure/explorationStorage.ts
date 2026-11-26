export const explorationKeys = {
  valley: 'aetherlab.valley.v1',
  cave: 'aetherlab.cave.v1',
  ruins: 'aetherlab.ruins.v1',
  core: 'aetherlab.core.v1',
} as const

export function resetExplorationOnReload() {
  if ((performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined)?.type !== 'reload') return
  try {
    for (const key of Object.values(explorationKeys)) localStorage.removeItem(key)
  } catch { /* The new page already starts with fresh in-memory state. */ }
}
