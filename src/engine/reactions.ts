import { MaterialId as M } from './materials'
import type { MaterialId } from './materials'
import type { ReactionId } from './reactionCatalog'

export type ContactReaction =
  | { id: ReactionId; neighbor: MaterialId; action: 'extinguish' }
  | { id: ReactionId; neighbor: MaterialId; action: 'ignite' | 'oxidize'; chance: number }

export const reactions: readonly ContactReaction[] = [
  { id: 'water-douses-fire', neighbor: M.Water, action: 'extinguish' },
  { id: 'water-douses-fire', neighbor: M.Saltwater, action: 'extinguish' },
  { id: 'wood-ignites', neighbor: M.Wood, action: 'ignite', chance: 0.28 },
  { id: 'oil-ignites', neighbor: M.Oil, action: 'ignite', chance: 0.36 },
  { id: 'oxygen-feeds-fire', neighbor: M.Oxygen, action: 'oxidize', chance: 0.05 },
]

export const reactionsByNeighbor: Readonly<Partial<Record<MaterialId, ContactReaction>>> =
  Object.fromEntries(reactions.map((reaction) => [reaction.neighbor, reaction]))

export const combustion = {
  oxygenMultiplier: 2.4,
  flameFromFuel: 0.13,
  smokeFromFuel: 0.21,
  smokeFromFlame: 0.06,
} as const
