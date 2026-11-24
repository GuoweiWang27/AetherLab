export interface Preferences {
  grid: boolean
  rulers: boolean
}

export const initialPreferences: Preferences = { grid: true, rulers: true }
const key = 'aetherlab.workbench.preferences'

export function loadPreferences(): Preferences {
  try {
    const saved: Partial<Preferences> | null = JSON.parse(localStorage.getItem(key) ?? 'null')
    if (!saved) return initialPreferences

    return {
      grid: typeof saved.grid === 'boolean' ? saved.grid : initialPreferences.grid,
      rulers: typeof saved.rulers === 'boolean' ? saved.rulers : initialPreferences.rulers,
    }
  } catch {
    return initialPreferences
  }
}

export function savePreferences(settings: Preferences) {
  try {
    localStorage.setItem(key, JSON.stringify(settings))
  } catch {
    // Some browsers restrict file:// storage. The settings still work for this session.
  }
}
