import { MaterialId, materialRules, materials } from './materials'
import { combustion, reactionsByNeighbor } from './reactions'
import { solid, SolidGravity } from './solidGravity'
import { ambientTemperature, phaseCapable, phaseTransition, ThermalField } from './thermal'
import { chemicalSources, matchChemistry, minimumReactionTemperatures } from './chemistry'
import { ReactionActivity } from './reactionActivity'
import type { ReactionSnapshot } from './reactionActivity'
import { Stirring } from './stirring'
import { diffuseSalt, initialSalt, isAqueous, saltCapacity } from './solution'

export interface CellState {
  material: MaterialId
  temperature: number
  lifetime: number
  salt: number
}

export interface WorldSnapshot {
  width: number
  height: number
  seed: number
  randomState: number
  tick: number
  gravityDirty: boolean
  looseSupport: boolean
  pendingPhase: boolean
  stirringPhase: number
  cells: Uint8Array
  temperatures: Float32Array
  lives: Uint8Array
  salt: Uint16Array
  stirredUntil: Uint32Array
  activity: ReactionSnapshot
}

export const worldSize = { width: 512, height: 288 } as const
export const defaultSeed = 0xa37e2026

export interface Cell {
  x: number
  y: number
}

const liquidReach = 4
const mobile = Uint8Array.from(materials, ({ motion }) => Number(motion !== 'empty' && motion !== 'static'))
const hot = Uint8Array.from(materials, ({ code, fuel }) => Number(code === MaterialId.Fire || Boolean(fuel)))

export class World {
  private readonly cells: Uint8Array
  private readonly updated: Uint32Array
  private readonly lives: Uint8Array
  private readonly gravity: SolidGravity
  private readonly heat: ThermalField
  readonly activity: ReactionActivity
  private readonly stirring: Stirring
  private chemicalCount = 0
  private brineCount = 0
  private readonly salt: Uint16Array
  private checkedTemperature = -1
  private solidCount = 0
  private gravityDirty = false
  private looseSupport = false
  private readonly neighbors = new Int32Array(4)
  private seed: number
  private randomState: number
  private stamp = 0
  private tickValue = 0
  private revisionValue = 0
  private particleCount = 0
  private mobileCount = 0
  private timedCount = 0
  private hotCount = 0

  constructor(readonly width: number = worldSize.width, readonly height: number = worldSize.height, seed = defaultSeed) {
    if (!Number.isSafeInteger(width) || !Number.isSafeInteger(height) || width < 1 || height < 1) {
      throw new RangeError('World dimensions must be positive integers.')
    }
    this.cells = new Uint8Array(width * height)
    this.updated = new Uint32Array(this.cells.length)
    this.lives = new Uint8Array(this.cells.length)
    this.gravity = new SolidGravity(width, this.cells)
    this.heat = new ThermalField(width, this.cells.length)
    this.activity = new ReactionActivity(width, this.cells.length)
    this.stirring = new Stirring(width, this.cells.length)
    this.salt = new Uint16Array(this.cells.length)
    this.seed = seed >>> 0 || defaultSeed
    this.randomState = this.seed
  }

  get data(): Readonly<Uint8Array> { return this.cells }
  get lifetimes(): Readonly<Uint8Array> { return this.lives }
  get temperatures(): Readonly<Float32Array> { return this.heat.values }
  get saltMass(): Readonly<Uint16Array> { return this.salt }
  get thermalRevision() { return this.heat.revision }
  get hasTemperatureChanges() { return this.heat.active }
  get hasFlames() { return this.hotCount !== 0 }
  get count() { return this.particleCount }
  get tick() { return this.tickValue }
  get revision() { return this.revisionValue }

  snapshot(): WorldSnapshot {
    return {
      width: this.width, height: this.height, seed: this.seed, randomState: this.randomState,
      tick: this.tickValue, gravityDirty: this.gravityDirty, looseSupport: this.looseSupport,
      pendingPhase: this.checkedTemperature !== this.heat.revision, stirringPhase: this.stirring.phase,
      cells: this.cells.slice(), temperatures: this.heat.values.slice(), lives: this.lives.slice(),
      salt: this.salt.slice(), stirredUntil: this.stirring.until.slice(), activity: this.activity.snapshot(),
    }
  }

  restore(state: WorldSnapshot) {
    if (state.width !== this.width || state.height !== this.height) throw new Error('存档画布尺寸不匹配。')
    this.clear()
    this.seed = state.seed
    for (let index = 0; index < this.cells.length; index++) {
      const material = state.cells[index] as MaterialId
      if (material !== MaterialId.Air) this.write(index, material, true)
      this.heat.set(index, state.temperatures[index]!)
      this.setLife(index, state.lives[index]!)
    }
    this.salt.set(state.salt)
    this.stirring.restore(state.stirredUntil, state.stirringPhase)
    this.activity.restore(state.activity)
    this.tickValue = state.tick
    this.randomState = state.randomState
    this.gravityDirty = state.gravityDirty
    this.looseSupport = state.looseSupport
    this.checkedTemperature = state.pendingPhase ? -1 : this.heat.revision
    this.stamp = 0
    this.revisionValue++
  }

  cellState(x: number, y: number): CellState | null {
    if (!this.contains(x, y)) return null
    const index = y * this.width + x
    return { material: this.cells[index] as MaterialId, temperature: this.heat.values[index]!, lifetime: this.lives[index]!, salt: this.salt[index]! }
  }

  placeCell(x: number, y: number, state: CellState) {
    if (!this.contains(x, y)) return
    const index = y * this.width + x
    this.write(index, state.material, true)
    this.heat.set(index, state.temperature)
    this.setLife(index, state.lifetime)
    this.salt[index] = state.salt
    this.stirring.until[index] = 0
    this.revisionValue++
  }

  read(x: number, y: number): MaterialId | null {
    return this.contains(x, y) ? this.cells[y * this.width + x] as MaterialId : null
  }

  readSalinity(x: number, y: number): number | null {
    if (!this.contains(x, y)) return null
    const index = y * this.width + x
    return isAqueous(this.cells[index]!) ? this.salt[index]! / saltCapacity : null
  }

  readTemperature(x: number, y: number): number | null {
    return this.contains(x, y) ? this.heat.values[y * this.width + x]! : null
  }

  setTemperature(x: number, y: number, value: number) {
    if (this.contains(x, y)) this.heat.set(y * this.width + x, value)
  }

  isBurning(x: number, y: number) {
    if (!this.contains(x, y)) return false
    const index = y * this.width + x
    return Boolean(this.lives[index] && hot[this.cells[index] as MaterialId])
  }

  set(x: number, y: number, material: MaterialId) {
    if (this.contains(x, y) && this.write(y * this.width + x, material)) this.revisionValue++
  }

  stroke(from: Cell, to: Cell, radius: number, material: MaterialId) {
    const changed = this.applyStroke(from, to, radius, (index) => {
      if (material !== MaterialId.Air && this.cells[index] !== MaterialId.Air) return false
      return this.write(index, material)
    })
    if (changed) this.revisionValue++
  }

  heatStroke(from: Cell, to: Cell, radius: number, difference: number) {
    return this.applyStroke(from, to, radius, (index) => this.heat.set(index, this.heat.values[index]! + difference))
  }

  stirStroke(from: Cell, to: Cell, radius: number) {
    if (this.applyStroke(from, to, radius, this.stirring.brush(this.cells, this.tickValue, this.swap))) {
      if (this.looseSupport) this.gravityDirty = true
      this.revisionValue++
    }
  }

  private applyStroke(from: Cell, to: Cell, radius: number, apply: (index: number) => boolean) {
    const left = Math.max(0, Math.floor(Math.min(from.x, to.x) - radius))
    const right = Math.min(this.width - 1, Math.ceil(Math.max(from.x, to.x) + radius))
    const top = Math.max(0, Math.floor(Math.min(from.y, to.y) - radius))
    const bottom = Math.min(this.height - 1, Math.ceil(Math.max(from.y, to.y) + radius))
    const dx = to.x - from.x
    const dy = to.y - from.y
    const lengthSquared = dx * dx + dy * dy || 1
    const radiusSquared = radius * radius
    let changed = false

    for (let y = top; y <= bottom; y++) {
      for (let x = left; x <= right; x++) {
        const index = y * this.width + x
        const offsetX = x - from.x
        const offsetY = y - from.y
        const fraction = Math.min(1, Math.max(0, (offsetX * dx + offsetY * dy) / lengthSquared))
        const distanceX = offsetX - dx * fraction
        const distanceY = offsetY - dy * fraction
        if (distanceX * distanceX + distanceY * distanceY <= radiusSquared && apply(index)) {
          changed = true
        }
      }
    }

    return changed
  }

  clear() {
    this.heat.clear()
    this.activity.clear()
    this.stirring.clear()
    if (this.particleCount) {
      this.cells.fill(MaterialId.Air)
      this.salt.fill(0)
      this.lives.fill(0)
      this.particleCount = 0
      this.mobileCount = 0
      this.timedCount = 0
      this.hotCount = 0
      this.solidCount = 0
      this.chemicalCount = 0
      this.brineCount = 0
      this.gravityDirty = false
      this.looseSupport = false
      this.revisionValue++
    }
    this.tickValue = 0
    this.randomState = this.seed
  }

  step() {
    this.tickValue++
    if (this.mobileCount === 0 && this.timedCount === 0 && !this.gravityDirty && !this.heat.active) return

    this.stamp = ((this.stamp + 1) >>> 0) || 1
    if (this.stamp === 1) this.updated.fill(0)
    let changed = this.timedCount > 0 && this.ageCells()
    if (this.chemicalCount > 0) {
      const reacted = this.reactChemistry()
      changed ||= reacted
    }
    if (this.gravityDirty) {
      const result = this.gravity.step(this.swap)
      this.gravityDirty = result.moved
      this.looseSupport = result.looseSupport
      changed ||= result.moved
    }
    let mobileMoved = false

    for (let y = this.mobileCount ? this.height - 1 : -1; y >= 0; y--) {
      const scan = this.direction()
      const start = scan === 1 ? 0 : this.width - 1
      const end = scan === 1 ? this.width : -1
      for (let x = start; x !== end; x += scan) {
        const index = y * this.width + x
        const material = this.cells[index] as MaterialId
        if (!mobile[material] || this.updated[index] === this.stamp) continue

        const target = this.destination(x, y, index, material)
        if (target < 0) continue

        this.swap(index, target)
        mobileMoved = true
      }
    }

    if (this.looseSupport && mobileMoved) this.gravityDirty = true
    if (!(this.tickValue & 1)) this.heat.diffuse(this.cells)
    if (this.heat.active && this.checkedTemperature !== this.heat.revision) {
      this.checkedTemperature = this.heat.revision
      const phaseChanged = this.changePhases()
      changed ||= phaseChanged
    }
    if (this.brineCount > 0 && !(this.tickValue & 1)) {
      const diffused = diffuseSalt(this.cells, this.salt, this.stirring.until, this.width, this.tickValue, this.markBrine)
      changed ||= diffused
    }
    if (changed || mobileMoved) this.revisionValue++
  }

  private readonly markBrine = (index: number) => { this.write(index, MaterialId.Saltwater, true) }

  private changePhases() {
    let changed = false
    const switchesPhase = phaseCapable
    const ambient = ambientTemperature
    const temperatures = this.heat.values
    for (let index = 0; index < this.cells.length; index++) {
      const material = this.cells[index] as MaterialId
      const temperature = temperatures[index]!
      if (!switchesPhase[material] || temperature === ambient) continue
      const transition = phaseTransition(material, temperature)
      if (transition && this.write(index, transition.product, true)) {
        this.activity.record(transition.id, this.tickValue, index, temperature)
        changed = true
      }
    }
    return changed
  }

  private reactChemistry() {
    let changed = false
    const conditions = {
      width: this.width,
      cells: this.cells,
      temperatures: this.heat.values,
      updated: this.updated,
      stamp: this.stamp,
      tick: this.tickValue,
      stirredUntil: this.stirring.until,
      salt: this.salt,
      random: () => this.random(),
    }
    const sources = chemicalSources
    const minimums = minimumReactionTemperatures
    const temperatures = this.heat.values
    for (let index = 0; index < this.cells.length; index++) {
      const material = this.cells[index]!
      if (!sources[material] || temperatures[index]! < minimums[material]!) continue
      const result = matchChemistry(index, conditions)
      if (!result) continue
      const { recipe, target, temperature, catalyzed, stirred } = result
      const sourceSalt = this.salt[index]!
      if (recipe.transfersSalt) {
        const mixedBefore = this.salt[target]!
        const dissolved = Math.min(sourceSalt, saltCapacity - mixedBefore)
        if (dissolved === sourceSalt) this.write(index, recipe.products[0], true)
        this.write(target, recipe.products[1], true)
        this.salt[index] = sourceSalt - dissolved
        this.salt[target] = mixedBefore + dissolved
      } else {
        this.write(index, recipe.products[0], true)
        this.write(target, recipe.products[1], true)
        this.salt[index] = sourceSalt
      }
      this.heat.set(target, temperature)
      this.updated[index] = this.stamp
      this.updated[target] = this.stamp
      const site = recipe.aboveOnly ? index : target
      this.activity.record(recipe.id, this.tickValue, site, temperature, catalyzed, stirred)
      changed = true
    }
    return changed
  }

  private readonly swap = (source: number, target: number) => {
    const displaced = this.cells[target] as MaterialId
    this.cells[target] = this.cells[source] as MaterialId
    this.cells[source] = displaced
    const displacedLife = this.lives[target] ?? 0
    this.lives[target] = this.lives[source] ?? 0
    this.lives[source] = displacedLife
    this.heat.swap(source, target)
    const displacedSalt = this.salt[target]!
    const sourceSalt = this.salt[source]!
    if (displacedSalt !== sourceSalt) {
      this.salt[target] = sourceSalt
      this.salt[source] = displacedSalt
    }
    this.updated[target] = this.stamp
    if (displaced !== MaterialId.Air) this.updated[source] = this.stamp
  }

  private contains(x: number, y: number) {
    return Number.isInteger(x) && Number.isInteger(y) && x >= 0 && x < this.width && y >= 0 && y < this.height
  }

  private write(index: number, material: MaterialId, preserveTemperature = false) {
    const old = this.cells[index] as MaterialId
    if (old === material) return false
    this.setLife(index, 0)
    this.cells[index] = material
    this.salt[index] = initialSalt(material)
    this.brineCount += Number(material === MaterialId.Saltwater) - Number(old === MaterialId.Saltwater)
    if (!preserveTemperature) this.heat.reset(index, material)
    const transient = materialRules[material].transient
    if (transient) {
      const variation = ((Math.imul(index + 1, 0x9e3779b1) ^ this.tickValue) >>> 0) % (transient.jitter + 1)
      this.setLife(index, transient.ticks + variation)
    }
    this.particleCount += Number(material !== MaterialId.Air) - Number(old !== MaterialId.Air)
    this.mobileCount += (mobile[material] ?? 0) - (mobile[old] ?? 0)
    this.solidCount += (solid[material] ?? 0) - (solid[old] ?? 0)
    this.chemicalCount += (chemicalSources[material] ?? 0) - (chemicalSources[old] ?? 0)
    if (solid[material] || solid[old] || this.looseSupport) this.gravityDirty = this.solidCount > 0
    return true
  }

  private setLife(index: number, lifetime: number) {
    const delta = Number(lifetime > 0) - Number((this.lives[index] ?? 0) > 0)
    this.lives[index] = lifetime
    this.timedCount += delta
    if (hot[this.cells[index] as MaterialId]) this.hotCount += delta
  }

  private ageCells() {
    let changed = false
    for (let index = 0; index < this.cells.length; index++) {
      const life = this.lives[index] ?? 0
      if (!life || this.updated[index] === this.stamp) continue

      const material = this.cells[index] as MaterialId
      if (hot[material]) {
        const result = this.reactHotCell(index, material)
        if (result === 'quenched') {
          changed = true
          continue
        }
        if (result === 'changed') changed = true
        const target = material === MaterialId.Fire ? 410 : 315
        const previous = this.heat.values[index]!
        if (previous < target) this.heat.set(index, previous + (target - previous) * 0.14)
      }
      if (life > 1) this.lives[index] = life - 1
      else {
        const rule = materialRules[material]
        this.writeDuringStep(index, rule.fuel?.product ?? rule.transient?.product ?? MaterialId.Air)
        changed = true
      }
    }
    return changed
  }

  private writeDuringStep(index: number, material: MaterialId) {
    const preserveTemperature = this.cells[index] !== MaterialId.Air
    if (this.write(index, material, preserveTemperature)) this.updated[index] = this.stamp
  }

  private reactHotCell(index: number, material: MaterialId) {
    const x = index % this.width
    const above = index >= this.width ? index - this.width : -1
    this.neighbors[0] = above
    this.neighbors[1] = x > 0 ? index - 1 : -1
    this.neighbors[2] = x + 1 < this.width ? index + 1 : -1
    this.neighbors[3] = index + this.width < this.cells.length ? index + this.width : -1

    let oxygen = false
    for (const neighbor of this.neighbors) {
      if (neighbor < 0) continue
      const action = reactionsByNeighbor[this.cells[neighbor] as MaterialId]?.action
      if (action === 'extinguish') {
        this.activity.record('water-douses-fire', this.tickValue, index, this.heat.values[index]!)
        if (material === MaterialId.Fire) this.writeDuringStep(index, MaterialId.Smoke)
        else {
          this.setLife(index, 0)
          this.updated[index] = this.stamp
        }
        return 'quenched'
      }
      if (action === 'oxidize') oxygen = true
    }

    let changed = false
    for (const neighbor of this.neighbors) {
      if (neighbor < 0) continue
      const target = this.cells[neighbor] as MaterialId
      const rule = reactionsByNeighbor[target]
      if (!rule || rule.action === 'extinguish') continue
      if (rule.action === 'ignite') {
        const fuel = materialRules[target].fuel
        const chance = rule.chance * (oxygen ? combustion.oxygenMultiplier : 1)
        if (fuel && !this.lives[neighbor] && this.updated[neighbor] !== this.stamp && this.random() < chance) {
          this.setLife(neighbor, fuel.ticks)
          this.updated[neighbor] = this.stamp
          this.activity.record(rule.id, this.tickValue, neighbor, this.heat.values[neighbor]!)
          changed = true
        }
      } else if (this.random() < rule.chance) {
        this.activity.record(rule.id, this.tickValue, neighbor, this.heat.values[neighbor]!)
        this.writeDuringStep(neighbor, MaterialId.Air)
        changed = true
      }
    }

    if (above >= 0 && this.cells[above] === MaterialId.Air) {
      const chance = this.random()
      const burningFuel = materialRules[material].fuel
      if (burningFuel && chance < combustion.flameFromFuel) {
        this.writeDuringStep(above, MaterialId.Fire)
        changed = true
      } else if (chance < (burningFuel ? combustion.flameFromFuel + combustion.smokeFromFuel : combustion.smokeFromFlame)) {
        this.writeDuringStep(above, MaterialId.Smoke)
        changed = true
      }
    }
    return changed ? 'changed' : 'stable'
  }

  private randomBits() {
    let value = this.randomState
    value ^= value << 13
    value ^= value >>> 17
    value ^= value << 5
    this.randomState = value
    return value
  }

  private random() {
    return (this.randomBits() >>> 0) / 4294967296
  }

  private direction() {
    return this.randomBits() & 1 ? 1 : -1
  }

  private destination(x: number, y: number, index: number, material: MaterialId) {
    if (material === MaterialId.Lava && ((index + this.tickValue) & 1)) return -1
    if (materialRules[material].motion === 'gas') return this.gasDestination(x, y, index, material)
    const down = y + 1 < this.height ? index + this.width : -1
    if (down >= 0 && this.canFallInto(material, down)) return down

    const preferred = this.direction()
    if (down >= 0) {
      const solidBelow = materialRules[this.cells[down] as MaterialId].motion === 'static'
      for (let attempt = 0; attempt < 2; attempt++) {
        const direction = attempt === 0 ? preferred : -preferred
        const next = x + direction
        if (next < 0 || next >= this.width) continue
        const solidBeside = materialRules[this.cells[index + direction] as MaterialId].motion === 'static'
        if (!(solidBelow && solidBeside) && this.canFallInto(material, down + direction)) return down + direction
      }
    }

    return materialRules[material].motion === 'liquid' ? this.liquidDestination(x, index, down, preferred) : -1
  }

  private canFallInto(material: MaterialId, index: number) {
    const target = this.cells[index] as MaterialId
    if (target === MaterialId.Air) return true
    if (this.updated[index] === this.stamp) return false
    const rule = materialRules[target]
    return rule.motion === 'gas' || (rule.motion === 'liquid' && materialRules[material].density > rule.density)
  }

  private gasDestination(x: number, y: number, index: number, material: MaterialId) {
    const { rise } = materialRules[material]
    const direction = this.direction()
    const chance = this.random()
    if (rise === undefined && chance < 0.5) {
      const nextY = y + direction
      const next = index + direction * this.width
      return nextY >= 0 && nextY < this.height && this.canGasEnter(material, next) ? next : -1
    }
    if (rise !== undefined && y > 0 && chance < rise) {
      const above = index - this.width
      if (this.canGasEnter(material, above)) return above
      const outside = x + direction < 0 || x + direction >= this.width
      if (!outside && this.canGasEnter(material, above + direction)) {
        const aboveIsSolid = materialRules[this.cells[above] as MaterialId].motion === 'static'
        const sideIsSolid = materialRules[this.cells[index + direction] as MaterialId].motion === 'static'
        if (!(aboveIsSolid && sideIsSolid)) return above + direction
      }
    }
    if (x + direction >= 0 && x + direction < this.width && this.canGasEnter(material, index + direction)) return index + direction
    if (x - direction >= 0 && x - direction < this.width && this.canGasEnter(material, index - direction)) return index - direction
    return -1
  }

  private canGasEnter(material: MaterialId, index: number) {
    const target = this.cells[index] as MaterialId
    return target === MaterialId.Air || (
      this.updated[index] !== this.stamp
      && materialRules[target].motion === 'gas'
      && materialRules[material].density < materialRules[target].density
    )
  }

  private liquidDestination(x: number, index: number, down: number, preferred: number) {
    const first = this.flowDistance(x, index, down, preferred)
    const second = this.flowDistance(x, index, down, -preferred)
    // Positive distances lead to a drop. Negative distances only spread on the same level.
    if (first > 0 && (second <= 0 || first <= second)) return index + first * preferred
    if (second > 0) return index - second * preferred
    if (first !== 0 || second !== 0) {
      const direction = first !== 0 ? preferred : -preferred
      return index + direction
    }
    return -1
  }

  private flowDistance(x: number, index: number, down: number, direction: number) {
    let distance = 1
    for (; distance <= liquidReach; distance++) {
      const offset = distance * direction
      const next = x + offset
      if (next < 0 || next >= this.width || this.cells[index + offset] !== MaterialId.Air) break
      if (down >= 0 && this.cells[down + offset] === MaterialId.Air) return distance
    }
    return 1 - distance
  }
}
