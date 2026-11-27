import * as THREE from 'three'
import {
  biomeInfo,
  fogCellSize,
  homeBuildings,
  resourceMeta,
  resourceNodes,
  worldHeight,
  worldPois,
  worldWidth,
} from './openWorldData'
import type { OpenWorldSave } from './openWorldState'

const SCALE = 0.05 // 2400x1800 -> 120x90 world units

function toWorldX(x: number) { return (x - worldWidth / 2) * SCALE }
function toWorldZ(y: number) { return (y - worldHeight / 2) * SCALE }

export function terrainHeight(wx: number, wz: number): number {
  const x = wx / SCALE + worldWidth / 2
  const y = wz / SCALE + worldHeight / 2
  // Keep central courtyard & main cross-roads flat
  const distHome = Math.hypot(x - 1200, y - 900)
  if (distHome < 160) return 0
  const nearCrossRoad = Math.min(Math.abs(x - 1200), Math.abs(y - 900)) < 55
  if (nearCrossRoad) return 0
  // Gentle stylized hills near borders
  const border = Math.max(0, Math.min(1, (Math.max(Math.abs(wx) / 56, Math.abs(wz) / 41) - 0.85) * 4))
  const wave = Math.sin(wx * 0.13) * Math.cos(wz * 0.13) * 0.35 + Math.sin(wx * 0.27 + wz * 0.21) * 0.18
  return Math.max(-0.2, wave * 0.45 + border * 3.8)
}

export interface SceneUpdateInput {
  playerX: number
  playerY: number
  facingAngle: number
  walking: boolean
  stepPhase: number
  cameraYaw: number
  cameraDist: number
  save: OpenWorldSave
  nearbyId: string | null
  trackedTarget: { x: number; y: number; color: string } | null
}

export class OpenWorld3DScene {
  private renderer: THREE.WebGLRenderer
  private scene: THREE.Scene
  private camera: THREE.PerspectiveCamera
  private playerGroup: THREE.Group
  private playerLeftLeg: THREE.Mesh
  private playerRightLeg: THREE.Mesh
  private playerLamp: THREE.PointLight
  private compassArrow: THREE.Group
  private particles: THREE.Points
  private poiMarkers = new Map<string, { beacon: THREE.Mesh; ring: THREE.Mesh; halo: THREE.Mesh }>()
  private resourceMeshes = new Map<string, THREE.Group>()
  private homeFacilityMeshes = new Map<string, THREE.Group>()
  private clockTime = 0
  private camTarget = new THREE.Vector3()
  private camPos = new THREE.Vector3()

  constructor(canvas: HTMLCanvasElement, width: number, height: number) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'high-performance' })
    this.renderer.setSize(width, height, false)
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
    this.renderer.shadowMap.enabled = true
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping
    this.renderer.toneMappingExposure = 1.12

    this.scene = new THREE.Scene()
    this.scene.background = new THREE.Color('#0c1b29')
    this.scene.fog = new THREE.FogExp2('#0e1f2e', 0.014)

    this.camera = new THREE.PerspectiveCamera(46, width / height, 0.5, 220)

    // Lighting
    const hemi = new THREE.HemisphereLight('#8fd7ef', '#2d2433', 0.95)
    this.scene.add(hemi)

    const sun = new THREE.DirectionalLight('#ffdfb0', 1.35)
    sun.position.set(32, 48, 28)
    sun.castShadow = true
    sun.shadow.mapSize.set(1024, 1024)
    sun.shadow.camera.near = 5
    sun.shadow.camera.far = 140
    sun.shadow.camera.left = -45
    sun.shadow.camera.right = 45
    sun.shadow.camera.top = 45
    sun.shadow.camera.bottom = -45
    this.scene.add(sun)

    const rim = new THREE.DirectionalLight('#54c4d8', 0.45)
    rim.position.set(-36, 20, -28)
    this.scene.add(rim)

    this.buildTerrain()
    this.buildRoadsAndCourtyard()
    this.buildScenery()
    this.buildHomeBuildings()
    this.buildPois()
    this.buildResources()

    // Player 3D Character
    const { group, leftLeg, rightLeg, lamp } = this.buildPlayer()
    this.playerGroup = group
    this.playerLeftLeg = leftLeg
    this.playerRightLeg = rightLeg
    this.playerLamp = lamp
    this.scene.add(this.playerGroup)

    // Tracked quest 3D compass arrow around player's feet
    this.compassArrow = this.buildCompassArrow()
    this.scene.add(this.compassArrow)

    // Floating ambient Aether dust particles
    this.particles = this.buildParticles()
    this.scene.add(this.particles)
  }

  resize(width: number, height: number) {
    this.camera.aspect = width / Math.max(1, height)
    this.camera.updateProjectionMatrix()
    this.renderer.setSize(width, height, false)
  }

  private buildTerrain() {
    const geo = new THREE.PlaneGeometry(144, 112, 72, 56)
    geo.rotateX(-Math.PI / 2)
    const pos = geo.attributes.position!
    const colors = new Float32Array(pos.count * 3)
    const c = new THREE.Color()

    for (let i = 0; i < pos.count; i++) {
      const wx = pos.getX(i)
      const wz = pos.getZ(i)
      const h = terrainHeight(wx, wz)
      pos.setY(i, h)

      const x = wx / SCALE + worldWidth / 2
      const y = wz / SCALE + worldHeight / 2
      const jitter = ((Math.sin(wx * 1.7 + wz * 1.3) * 0.5 + 0.5) - 0.5) * 0.05

      if (x >= 900 && x <= 1500 && y >= 650 && y <= 1150) {
        c.set('#2b4a4b')
      } else if (y < 650) {
        c.set('#1f3852') // North Math Highlands
      } else if (y > 1150) {
        c.set('#22493f') // South Chemistry Wetland
      } else if (x > 1500) {
        c.set('#472e29') // East Physics & Geothermal
      } else {
        c.set('#223246') // West Ancient Ruins
      }
      if (h > 1.2) c.lerp(new THREE.Color('#3c5364'), Math.min(0.6, (h - 1.2) * 0.25))
      c.offsetHSL(0, 0, jitter)
      colors[i * 3] = c.r
      colors[i * 3 + 1] = c.g
      colors[i * 3 + 2] = c.b
    }

    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3))
    geo.computeVertexNormals()

    const mat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.9,
      metalness: 0.05,
      flatShading: true,
    })
    const mesh = new THREE.Mesh(geo, mat)
    mesh.receiveShadow = true
    this.scene.add(mesh)

    // Stylized reflective wetland water plane (South)
    const waterGeo = new THREE.PlaneGeometry(54, 24)
    waterGeo.rotateX(-Math.PI / 2)
    const waterMat = new THREE.MeshStandardMaterial({
      color: '#2c7e8c',
      roughness: 0.2,
      metalness: 0.35,
      transparent: true,
      opacity: 0.72,
    })
    const water = new THREE.Mesh(waterGeo, waterMat)
    water.position.set(0, -0.08, 25)
    this.scene.add(water)

    // Glowing geothermal lava fissures (East)
    const lavaMat = new THREE.MeshStandardMaterial({
      color: '#ff6e30',
      emissive: '#e64d19',
      emissiveIntensity: 1.4,
      roughness: 0.4,
    })
    for (const [lx, lz, lw, ld] of [[28, -5, 7, 1.4], [36, 4, 8, 1.8], [32, -10, 5, 1.2]] as const) {
      const lava = new THREE.Mesh(new THREE.BoxGeometry(lw, 0.14, ld), lavaMat)
      lava.position.set(lx, 0.02, lz)
      lava.rotation.y = 0.35
      this.scene.add(lava)
    }
  }

  private buildRoadsAndCourtyard() {
    const roadMat = new THREE.MeshStandardMaterial({ color: '#475c63', roughness: 0.95 })
    const ns = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.08, 72), roadMat)
    ns.position.set(0, 0.02, 0)
    ns.receiveShadow = true
    this.scene.add(ns)

    const ew = new THREE.Mesh(new THREE.BoxGeometry(92, 0.08, 1.8), roadMat)
    ew.position.set(0, 0.02, 0)
    ew.receiveShadow = true
    this.scene.add(ew)

    const court = new THREE.Mesh(
      new THREE.CylinderGeometry(6.6, 6.9, 0.12, 24),
      new THREE.MeshStandardMaterial({ color: '#395257', roughness: 0.92 }),
    )
    court.position.set(0, 0.03, 0)
    court.receiveShadow = true
    this.scene.add(court)
  }

  private buildScenery() {
    const trunkMat = new THREE.MeshStandardMaterial({ color: '#4d372b', flatShading: true })
    const pineMat1 = new THREE.MeshStandardMaterial({ color: '#2b5e54', flatShading: true })
    const pineMat2 = new THREE.MeshStandardMaterial({ color: '#224c48', flatShading: true })
    const rockMat = new THREE.MeshStandardMaterial({ color: '#4c5863', flatShading: true })
    const crystalMat = new THREE.MeshStandardMaterial({
      color: '#78f0dc',
      emissive: '#2ca89e',
      emissiveIntensity: 0.65,
      flatShading: true,
    })

    for (let i = 0; i < 110; i++) {
      const h = Math.imul(i + 73, 0x9e3779b1) >>> 0
      const wx = ((h >>> 16) % 110) - 55
      const wz = ((h & 0xffff) % 82) - 41
      // Keep clear of home, roads, and POIs
      if (Math.hypot(wx, wz) < 8.5 || Math.abs(wx) < 3.2 || Math.abs(wz) < 3.2) continue
      const tooClose = worldPois.some((p) => Math.hypot(toWorldX(p.x) - wx, toWorldZ(p.y) - wz) < 3.8)
      if (tooClose) continue

      const y = terrainHeight(wx, wz)
      if (wz < -13) {
        // North: glowing star crystals & stone pillars
        const spire = new THREE.Mesh(new THREE.OctahedronGeometry(0.65 + (i % 3) * 0.25, 0), i % 2 === 0 ? crystalMat : rockMat)
        spire.scale.set(0.7, 2.2, 0.7)
        spire.position.set(wx, y + 0.9, wz)
        spire.castShadow = true
        this.scene.add(spire)
      } else if (wx > 16 && Math.abs(wz) <= 13) {
        // East: volcanic boulders
        const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.85 + (i % 3) * 0.3, 0), rockMat)
        rock.position.set(wx, y + 0.45, wz)
        rock.castShadow = true
        this.scene.add(rock)
      } else {
        // Stylized low-poly pine tree
        const tree = new THREE.Group()
        const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.22, 0.9, 6), trunkMat)
        trunk.position.y = 0.45
        const c1 = new THREE.Mesh(new THREE.ConeGeometry(1.05, 1.8, 6), i % 2 === 0 ? pineMat1 : pineMat2)
        c1.position.y = 1.55
        c1.castShadow = true
        const c2 = new THREE.Mesh(new THREE.ConeGeometry(0.75, 1.4, 6), pineMat1)
        c2.position.y = 2.45
        c2.castShadow = true
        tree.add(trunk, c1, c2)
        tree.position.set(wx, y, wz)
        tree.scale.setScalar(0.8 + (i % 4) * 0.14)
        this.scene.add(tree)
      }
    }
  }

  private buildHomeBuildings() {
    for (const b of homeBuildings) {
      const g = new THREE.Group()
      const bx = toWorldX(1200 + b.offsetX)
      const bz = toWorldZ(900 + b.offsetY)

      const base = new THREE.Mesh(
        new THREE.CylinderGeometry(0.85, 0.95, 0.35, 8),
        new THREE.MeshStandardMaterial({ color: '#2b3f4a', flatShading: true }),
      )
      base.position.y = 0.2
      base.castShadow = true

      const accent = new THREE.MeshStandardMaterial({
        color: b.color,
        emissive: b.color,
        emissiveIntensity: b.id === 'b-aether' ? 0.95 : 0.35,
        flatShading: true,
      })

      const body = b.id === 'b-aether'
        ? new THREE.Mesh(new THREE.OctahedronGeometry(0.68, 0), accent)
        : new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.1, 1.1), accent)
      body.position.y = b.id === 'b-aether' ? 1.6 : 0.9
      body.castShadow = true
      g.add(base, body)

      if (b.id === 'b-aether') {
        const beam = new THREE.Mesh(
          new THREE.CylinderGeometry(0.18, 0.35, 9, 12, 1, true),
          new THREE.MeshBasicMaterial({ color: '#8cfaf0', transparent: true, opacity: 0.32, side: THREE.DoubleSide }),
        )
        beam.position.y = 4.6
        g.add(beam)
      }

      g.position.set(bx, 0, bz)
      g.visible = false
      this.scene.add(g)
      this.homeFacilityMeshes.set(b.id, g)
    }
  }

  private buildPois() {
    for (const poi of worldPois) {
      const wx = toWorldX(poi.x)
      const wz = toWorldZ(poi.y)
      const wy = terrainHeight(wx, wz)
      const g = new THREE.Group()
      g.position.set(wx, wy, wz)

      const color = biomeInfo[poi.biome].color
      if (poi.kind === 'home') {
        // Warm cozy Home Laboratory cabin
        const walls = new THREE.Mesh(
          new THREE.BoxGeometry(3.4, 2.1, 2.8),
          new THREE.MeshStandardMaterial({ color: '#39525e', roughness: 0.85, flatShading: true }),
        )
        walls.position.y = 1.05
        walls.castShadow = true
        walls.receiveShadow = true

        const roof = new THREE.Mesh(
          new THREE.ConeGeometry(2.85, 1.6, 4),
          new THREE.MeshStandardMaterial({ color: '#b8764b', roughness: 0.8, flatShading: true }),
        )
        roof.position.y = 2.85
        roof.rotation.y = Math.PI / 4
        roof.castShadow = true

        const winMat = new THREE.MeshStandardMaterial({ color: '#ffdfa0', emissive: '#ffbe63', emissiveIntensity: 1.2 })
        const win1 = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.65, 0.1), winMat)
        win1.position.set(-0.8, 1.15, 1.42)
        const win2 = win1.clone()
        win2.position.x = 0.8

        const homeLight = new THREE.PointLight('#ffca7a', 2.4, 14)
        homeLight.position.set(0, 2.4, 2.2)

        g.add(walls, roof, win1, win2, homeLight)
      } else if (poi.kind === 'lore') {
        const tablet = new THREE.Mesh(
          new THREE.BoxGeometry(0.9, 1.9, 0.35),
          new THREE.MeshStandardMaterial({ color: '#455b66', flatShading: true }),
        )
        tablet.position.y = 0.95
        tablet.rotation.z = 0.08
        tablet.castShadow = true

        const glyph = new THREE.Mesh(
          new THREE.BoxGeometry(0.5, 0.9, 0.4),
          new THREE.MeshStandardMaterial({ color: '#eac69a', emissive: '#eac69a', emissiveIntensity: 0.7 }),
        )
        glyph.position.y = 1.05
        g.add(tablet, glyph)
      } else {
        // Stylized 3D science station per biome
        const plinth = new THREE.Mesh(
          new THREE.CylinderGeometry(1.5, 1.75, 0.45, 8),
          new THREE.MeshStandardMaterial({ color: '#273a46', flatShading: true }),
        )
        plinth.position.y = 0.22
        plinth.castShadow = true
        plinth.receiveShadow = true

        const coreMat = new THREE.MeshStandardMaterial({
          color,
          emissive: color,
          emissiveIntensity: 0.45,
          flatShading: true,
        })
        const structure = poi.biome === 'math'
          ? new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.85, 2.4, 6), coreMat)
          : poi.biome === 'physics'
            ? new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.6, 1.5), coreMat)
            : poi.biome === 'chemistry'
              ? new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.7, 1.9, 10), coreMat)
              : new THREE.Mesh(new THREE.ConeGeometry(0.95, 2.3, 4), coreMat)
        structure.position.y = 1.35
        structure.castShadow = true

        const beacon = new THREE.Mesh(
          new THREE.OctahedronGeometry(0.36, 0),
          new THREE.MeshStandardMaterial({ color: '#f4d38c', emissive: '#f0b84d', emissiveIntensity: 1.0, flatShading: true }),
        )
        beacon.position.y = 3.1

        const ring = new THREE.Mesh(
          new THREE.TorusGeometry(1.65, 0.07, 8, 24),
          new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.55 }),
        )
        ring.rotation.x = Math.PI / 2
        ring.position.y = 0.12

        const halo = new THREE.Mesh(
          new THREE.CylinderGeometry(0.14, 0.28, 7.5, 10, 1, true),
          new THREE.MeshBasicMaterial({ color: '#7ef2c4', transparent: true, opacity: 0.28, side: THREE.DoubleSide }),
        )
        halo.position.y = 4.2
        halo.visible = false

        g.add(plinth, structure, beacon, ring, halo)
        this.poiMarkers.set(poi.id, { beacon, ring, halo })
      }

      this.scene.add(g)
    }
  }

  private buildResources() {
    for (const node of resourceNodes) {
      const g = new THREE.Group()
      const wx = toWorldX(node.x)
      const wz = toWorldZ(node.y)
      g.position.set(wx, terrainHeight(wx, wz), wz)

      const meta = resourceMeta[node.resource]
      const mat = new THREE.MeshStandardMaterial({
        color: meta.color,
        emissive: meta.color,
        emissiveIntensity: 0.35,
        flatShading: true,
      })

      for (let i = 0; i < 3; i++) {
        const shard = new THREE.Mesh(new THREE.DodecahedronGeometry(0.42 - i * 0.08, 0), mat)
        shard.position.set((i - 1) * 0.38, 0.32 + (i === 1 ? 0.16 : 0), (i % 2) * 0.22)
        shard.scale.set(0.85, 1.35, 0.85)
        shard.castShadow = true
        g.add(shard)
      }

      this.scene.add(g)
      this.resourceMeshes.set(node.id, g)
    }
  }

  private buildPlayer() {
    const group = new THREE.Group()
    const bodyMat = new THREE.MeshStandardMaterial({ color: '#2b475c', flatShading: true })
    const coatMat = new THREE.MeshStandardMaterial({ color: '#cf8250', flatShading: true })
    const headMat = new THREE.MeshStandardMaterial({ color: '#f2cfa0', flatShading: true })
    const hatMat = new THREE.MeshStandardMaterial({ color: '#e6ca8d', flatShading: true })

    const legGeo = new THREE.BoxGeometry(0.24, 0.52, 0.24)
    const leftLeg = new THREE.Mesh(legGeo, bodyMat)
    leftLeg.position.set(-0.18, 0.26, 0)
    const rightLeg = new THREE.Mesh(legGeo, bodyMat)
    rightLeg.position.set(0.18, 0.26, 0)

    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.72, 0.44), coatMat)
    torso.position.y = 0.85
    torso.castShadow = true

    const pack = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.56, 0.28), hatMat)
    pack.position.set(0, 0.88, -0.3)
    pack.castShadow = true

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.32, 8, 8), headMat)
    head.position.y = 1.48
    head.castShadow = true

    const hat = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.46, 0.22, 8), hatMat)
    hat.position.y = 1.72

    const lamp = new THREE.PointLight('#ffe0a8', 1.6, 12)
    lamp.position.set(0, 1.6, 0.4)

    group.add(leftLeg, rightLeg, torso, pack, head, hat, lamp)
    return { group, leftLeg, rightLeg, lamp }
  }

  private buildCompassArrow() {
    const g = new THREE.Group()
    const cone = new THREE.Mesh(
      new THREE.ConeGeometry(0.26, 0.75, 4),
      new THREE.MeshBasicMaterial({ color: '#7cf5df' }),
    )
    cone.rotation.x = Math.PI / 2
    cone.position.z = 1.75
    g.add(cone)
    g.visible = false
    return g
  }

  private buildParticles() {
    const count = 180
    const positions = new Float32Array(count * 3)
    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 110
      positions[i * 3 + 1] = 0.8 + Math.random() * 7.5
      positions[i * 3 + 2] = (Math.random() - 0.5) * 82
    }
    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3))
    const mat = new THREE.PointsMaterial({ color: '#8ef5e8', size: 0.22, transparent: true, opacity: 0.65 })
    return new THREE.Points(geo, mat)
  }

  render(dt: number, input: SceneUpdateInput) {
    this.clockTime += dt
    const wx = toWorldX(input.playerX)
    const wz = toWorldZ(input.playerY)
    const wy = terrainHeight(wx, wz)

    // Update player transform & walk animation
    this.playerGroup.position.set(wx, wy + (input.walking ? Math.abs(Math.sin(input.stepPhase * 10)) * 0.1 : 0), wz)
    this.playerGroup.rotation.y = input.facingAngle
    const swing = input.walking ? Math.sin(input.stepPhase * 10) * 0.55 : 0
    this.playerLeftLeg.rotation.x = swing
    this.playerRightLeg.rotation.x = -swing
    this.playerLamp.intensity = 1.5 + Math.sin(this.clockTime * 3) * 0.15

    // Update tracked quest compass arrow
    if (input.trackedTarget) {
      const tx = toWorldX(input.trackedTarget.x)
      const tz = toWorldZ(input.trackedTarget.y)
      const dist = Math.hypot(tx - wx, tz - wz)
      if (dist > 2.2) {
        this.compassArrow.visible = true
        this.compassArrow.position.set(wx, wy + 0.25, wz)
        this.compassArrow.rotation.y = Math.atan2(tx - wx, tz - wz)
        const cone = this.compassArrow.children[0] as THREE.Mesh
        ;(cone.material as THREE.MeshBasicMaterial).color.set(input.trackedTarget.color)
      } else {
        this.compassArrow.visible = false
      }
    } else {
      this.compassArrow.visible = false
    }

    // Update POIs (repaired beacons & nearby highlight)
    const repairedSet = new Set(input.save.repaired)
    for (const [id, marker] of this.poiMarkers) {
      const done = repairedSet.has(id)
      const near = input.nearbyId === id
      marker.beacon.rotation.y = this.clockTime * (done ? 1.8 : 1.0)
      marker.beacon.position.y = 3.05 + Math.sin(this.clockTime * 2.5 + id.length) * 0.2
      const bMat = marker.beacon.material as THREE.MeshStandardMaterial
      bMat.color.set(done ? '#7ef5c8' : near ? '#fff2b8' : '#f4d38c')
      bMat.emissive.set(done ? '#3de0a5' : '#e8a838')
      marker.halo.visible = done
      marker.ring.scale.setScalar(near ? 1.18 + Math.sin(this.clockTime * 6) * 0.05 : 1.0)
    }

    // Update resources
    const harvestedSet = new Set(input.save.harvested)
    for (const [id, mesh] of this.resourceMeshes) {
      const taken = harvestedSet.has(id)
      mesh.scale.setScalar(taken ? 0.28 : input.nearbyId === id ? 1.18 : 1.0)
      mesh.rotation.y = taken ? 0 : this.clockTime * 0.5
    }

    // Update built home facilities
    const builtSet = new Set(input.save.buildings)
    for (const [id, mesh] of this.homeFacilityMeshes) {
      mesh.visible = builtSet.has(id)
      if (id === 'b-aether' && mesh.visible) mesh.children[1]!.rotation.y = this.clockTime * 1.4
    }

    // Gently drift Aether particles
    this.particles.rotation.y = this.clockTime * 0.015

    // Smooth 3D follow camera with user orbit yaw & zoom distance
    const dist = input.cameraDist
    const desiredPos = new THREE.Vector3(
      wx + Math.sin(input.cameraYaw) * dist * 0.78,
      wy + dist * 0.68,
      wz + Math.cos(input.cameraYaw) * dist * 0.78,
    )
    const desiredTarget = new THREE.Vector3(wx, wy + 1.1, wz)

    if (this.camPos.lengthSq() === 0) {
      this.camPos.copy(desiredPos)
      this.camTarget.copy(desiredTarget)
    } else {
      const lerp = 1 - Math.exp(-8 * dt)
      this.camPos.lerp(desiredPos, lerp)
      this.camTarget.lerp(desiredTarget, lerp)
    }
    this.camera.position.copy(this.camPos)
    this.camera.lookAt(this.camTarget)

    this.renderer.render(this.scene, this.camera)
  }

  dispose() {
    this.renderer.dispose()
  }
}

export function paintMinimapOverlay(
  c: CanvasRenderingContext2D,
  width: number,
  height: number,
  playerX: number,
  playerY: number,
  save: OpenWorldSave,
  trackedTarget: { x: number; y: number; color: string } | null,
) {
  const sx = width / worldWidth
  const sy = height / worldHeight
  c.clearRect(0, 0, width, height)
  c.fillStyle = '#09131de0'
  c.fillRect(0, 0, width, height)

  const exploredSet = new Set(save.explored)
  for (const key of save.explored) {
    const [colStr, rowStr] = key.split(',')
    const col = Number(colStr)
    const row = Number(rowStr)
    const cx = (col + 0.5) * fogCellSize
    const cy = (row + 0.5) * fogCellSize
    c.fillStyle = cy < 650 ? '#274a66' : cy > 1150 ? '#27594b' : cx > 1500 ? '#593730' : cx < 900 ? '#2c3d57' : '#355c5e'
    c.fillRect(col * fogCellSize * sx, row * fogCellSize * sy, fogCellSize * sx + 0.7, fogCellSize * sy + 0.7)
  }

  const repairedSet = new Set(save.repaired)
  for (const poi of worldPois) {
    const col = Math.floor(poi.x / fogCellSize)
    const row = Math.floor(poi.y / fogCellSize)
    if (!exploredSet.has(`${col},${row}`) && poi.kind !== 'home') continue
    c.fillStyle = poi.kind === 'home' ? '#f6d699' : repairedSet.has(poi.id) ? '#7cf0c0' : biomeInfo[poi.biome].color
    c.fillRect(poi.x * sx - 2, poi.y * sy - 2, 4, 4)
  }

  if (trackedTarget) {
    c.strokeStyle = trackedTarget.color
    c.lineWidth = 1.5
    c.beginPath()
    c.arc(trackedTarget.x * sx, trackedTarget.y * sy, 5, 0, Math.PI * 2)
    c.stroke()
  }

  c.fillStyle = '#ffffff'
  c.beginPath()
  c.arc(playerX * sx, playerY * sy, 3.2, 0, Math.PI * 2)
  c.fill()
}
