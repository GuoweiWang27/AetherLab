export const explorationKeys = {
  valley: 'aetherlab.valley.v1',
  cave: 'aetherlab.cave.v1',
  ruins: 'aetherlab.ruins.v1',
  core: 'aetherlab.core.v1',
  math: 'aetherlab.math.v1',
  chem: 'aetherlab.chem.v1',
  foundry: 'aetherlab.foundry.v1',
  tech: 'aetherlab.tech.v1',
  region: 'aetherlab.region.v1',
  openWorld: 'aetherlab.openworld.v1',
} as const

export function clearAllExplorationProgress() {
  try {
    for (const key of Object.values(explorationKeys)) localStorage.removeItem(key)
  } catch { /* In-memory state will still reset. */ }
}

export function resetExplorationOnReload() {
  // Long-form multi-branch exploration preserves progress across reloads.
  // Players can explicitly reset progress from the World Map.
}
