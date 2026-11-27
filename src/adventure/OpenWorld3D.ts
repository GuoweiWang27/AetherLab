import * as THREE from 'three'
import {
  biomeInfo,
  fogCellSize,
  homeBuildings,
  resourceNodes,
  worldHeight,
  worldPois,
  worldWidth,
} from './openWorldData'
import {
  createExplorerModel,
  createGroundBumpTexture,
  createHomeCabin,
  createHomeFacilityModel,
  createResourceCluster,
  createRoadLamp,
  createRoofTileTexture,
  createSkyDome,
  createStationModel,
  createStoneTileTexture,
} from './OpenWorld3DModels'
import type { OpenWorldSave } from './openWorldState'

const SCALE = 0.05 // 2400x1800 -> 120x90 world units

function toWorldX(x: number) { return (x - worldWidth / 2) * SCALE }
function toWorldZ(y: number) { return (y - worldHeight / 2) * SCALE }

export function terrainHeight(wx: number, wz: number): number {
  const x = wx / SCALE + worldWidth / 2
  const y = wz / SCALE + worldHeight / 2
  const distHome = Math.hypot(x - 1200, y - 900)
  if (distHome < 165) return 0
  const nearCrossRoad = Math.min(Math.abs(x - 1200), Math.abs(y - 900)) < 58
  if (nearCrossRoad) return 0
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
  private playerLeftArm: THREE.Mesh
  private playerRightArm: THREE.Mesh
  private playerLamp: THREE.PointLight
  private compassArrow: THREE.Group
  private particles: THREE.Points
  private chimneySmoke: THREE.Mesh[] = []
  private spinners: THREE.Object3D[] = []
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
    this.renderer.toneMappingExposure = 1.18

    this.scene = new THREE.Scene()
    this.scene.background = new THREE.Color('#0c1b29')
    this.scene.fog = new THREE.FogExp2('#0f2130', 0.0115)
    this.scene.add(createSkyDome())

    this.camera = new THREE.PerspectiveCamera(45, width / height, 0.5, 240)

    const hemi = new THREE.HemisphereLight('#9be0f5', '#2e2536', 1.0)
    this.scene.add(hemi)

    const sun = new THREE.DirectionalLight('#ffe4ba', 1.45)
    sun.position.set(34, 50, 30)
    sun.castShadow = true
    sun.shadow.mapSize.set(1024, 1024)
    sun.shadow.camera.near = 5
    sun.shadow.camera.far = 145
    sun.shadow.camera.left = -45
    sun.shadow.camera.right = 45
    sun.shadow.camera.top = 45
    sun.shadow.camera.bottom = -45
    this.scene.add(sun)

    const rim = new THREE.DirectionalLight('#5fd2e6', 0.55)
    rim.position.set(-36, 22, -28)
    this.scene.add(rim)

    const stoneTex = createStoneTileTexture()
    const roofTex = createRoofTileTexture()
    const groundBump = createGroundBumpTexture()

    this.buildTerrain(groundBump)
    this.buildRoadsAndCourtyard(stoneTex)
    this.buildScenery()
    this.buildHomeBuildings()
    this.buildPois(roofTex)
    this.buildResources()
    this.buildChimneySmoke()

    const explorer = createExplorerModel()
    this.playerGroup = explorer.group
    this.playerLeftLeg = explorer.leftLeg
    this.playerRightLeg = explorer.rightLeg
    this.playerLeftArm = explorer.leftArm
    this.playerRightArm = explorer.rightArm
    this.playerLamp = explorer.lamp
    this.scene.add(this.playerGroup)

    this.compassArrow = this.buildCompassArrow()
    this.scene.add(this.compassArrow)

    this.particles = this.buildParticles()
    this.scene.add(this.particles)
  }

  resize(width: number, height: number) {
    this.camera.aspect = width / Math.max(1, height)
    this.camera.updateProjectionMatrix()
    this.renderer.setSize(width, height, false)
  }

  private buildTerrain(bumpMap: THREE.Texture) {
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
      const jitter = ((Math.sin(wx * 1.7 + wz * 1.3) * 0.5 + 0.5) - 0.5) * 0.045

      if (x >= 900 && x <= 1500 && y >= 650 && y <= 1150) c.set('#2c4d4d')
      else if (y < 650) c.set('#1f3b56')
      else if (y > 1150) c.set('#224d41')
      else if (x > 1500) c.set('#4c312b')
      else c.set('#23344a')

      if (h > 1.2) c.lerp(new THREE.Color('#425a6c'), Math.min(0.6, (h - 1.2) * 0.25))
      c.offsetHSL(0, 0, jitter)
      colors[i * 3] = c.r
      colors[i * 3 + 1] = c.g
      colors[i * 3 + 2] = c.b
    }

    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3))
    geo.computeVertexNormals()

    const mat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      bumpMap,
      bumpScale: 0.12,
      roughness: 0.88,
      metalness: 0.04,
      flatShading: true,
    })
    const mesh = new THREE.Mesh(geo, mat)
    mesh.receiveShadow = true
    this.scene.add(mesh)

    const waterGeo = new THREE.PlaneGeometry(54, 24)
    waterGeo.rotateX(-Math.PI / 2)
    const water = new THREE.Mesh(
      waterGeo,
      new THREE.MeshStandardMaterial({ color: '#2d8696', roughness: 0.16, metalness: 0.4, transparent: true, opacity: 0.75 }),
    )
    water.position.set(0, -0.07, 25)
    this.scene.add(water)

    const lavaMat = new THREE.MeshStandardMaterial({ color: '#ff7030', emissive: '#e64c18', emissiveIntensity: 1.5, roughness: 0.35 })
    for (const [lx, lz, lw, ld] of [[28, -5, 7, 1.4], [36, 4, 8, 1.8], [32, -10, 5, 1.2]] as const) {
      const lava = new THREE.Mesh(new THREE.BoxGeometry(lw, 0.14, ld), lavaMat)
      lava.position.set(lx, 0.02, lz)
      lava.rotation.y = 0.35
      this.scene.add(lava)
    }
  }

  private buildRoadsAndCourtyard(stoneTex: THREE.Texture) {
    const roadMat = new THREE.MeshStandardMaterial({ map: stoneTex, roughness: 0.9 })
    const ns = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.09, 74), roadMat)
    ns.position.set(0, 0.02, 0)
    ns.receiveShadow = true
    const ew = new THREE.Mesh(new THREE.BoxGeometry(94, 0.09, 2.0), roadMat)
    ew.position.set(0, 0.02, 0)
    ew.receiveShadow = true
    this.scene.add(ns, ew)

    const court = new THREE.Mesh(
      new THREE.CylinderGeometry(7.0, 7.3, 0.14, 28),
      new THREE.MeshStandardMaterial({ map: stoneTex, roughness: 0.88 }),
    )
    court.position.set(0, 0.03, 0)
    court.receiveShadow = true
    this.scene.add(court)

    // Warm roadside stone lamps radiating from home courtyard
    const lampCoords: [number, number, number][] = [
      [-6.5, 2.2, 0], [6.5, -2.2, Math.PI],
      [2.2, 6.8, -Math.PI / 2], [-2.2, -6.8, Math.PI / 2],
      [2.2, -18, -Math.PI / 2], [2.2, 18, -Math.PI / 2],
      [-18, 2.2, 0], [18, 2.2, Math.PI],
    ]
    for (const [lx, lz, rot] of lampCoords) {
      const lamp = createRoadLamp()
      lamp.position.set(lx, terrainHeight(lx, lz), lz)
      lamp.rotation.y = rot
      this.scene.add(lamp)
    }
  }

  private buildScenery() {
    const trunkMat = new THREE.MeshStandardMaterial({ color: '#4d372b', flatShading: true })
    const pineMat1 = new THREE.MeshStandardMaterial({ color: '#2b6156', flatShading: true })
    const pineMat2 = new THREE.MeshStandardMaterial({ color: '#214d47', flatShading: true })
    const bushMat = new THREE.MeshStandardMaterial({ color: '#346e59', flatShading: true })
    const rockMat = new THREE.MeshStandardMaterial({ color: '#4e5b66', flatShading: true })
    const crystalMat = new THREE.MeshStandardMaterial({
      color: '#7cf2df',
      emissive: '#2da89e',
      emissiveIntensity: 0.7,
      flatShading: true,
    })

    for (let i = 0; i < 125; i++) {
      const h = Math.imul(i + 73, 0x9e3779b1) >>> 0
      const wx = ((h >>> 16) % 110) - 55
      const wz = ((h & 0xffff) % 82) - 41
      if (Math.hypot(wx, wz) < 8.8 || Math.abs(wx) < 3.4 || Math.abs(wz) < 3.4) continue
      const tooClose = worldPois.some((p) => Math.hypot(toWorldX(p.x) - wx, toWorldZ(p.y) - wz) < 4.2)
      if (tooClose) continue

      const y = terrainHeight(wx, wz)
      if (wz < -13) {
        const spire = new THREE.Mesh(new THREE.OctahedronGeometry(0.65 + (i % 3) * 0.22, 0), i % 2 === 0 ? crystalMat : rockMat)
        spire.scale.set(0.65, 2.3, 0.65)
        spire.position.set(wx, y + 0.95, wz)
        spire.rotation.y = i
        spire.castShadow = true
        this.scene.add(spire)
      } else if (wx > 16 && Math.abs(wz) <= 13) {
        const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.85 + (i % 3) * 0.28, 0), rockMat)
        rock.position.set(wx, y + 0.45, wz)
        rock.castShadow = true
        this.scene.add(rock)
      } else if (i % 5 === 0) {
        const bush = new THREE.Mesh(new THREE.DodecahedronGeometry(0.55, 0), bushMat)
        bush.scale.set(1.2, 0.75, 1.1)
        bush.position.set(wx, y + 0.32, wz)
        bush.castShadow = true
        this.scene.add(bush)
      } else {
        const tree = new THREE.Group()
        const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.24, 1.0, 6), trunkMat)
        trunk.position.y = 0.5
        const c1 = new THREE.Mesh(new THREE.ConeGeometry(1.15, 1.75, 7), i % 2 === 0 ? pineMat1 : pineMat2)
        c1.position.y = 1.55
        c1.castShadow = true
        const c2 = new THREE.Mesh(new THREE.ConeGeometry(0.85, 1.45, 7), pineMat1)
        c2.position.y = 2.45
        c2.rotation.y = 0.45
        c2.castShadow = true
        const c3 = new THREE.Mesh(new THREE.ConeGeometry(0.52, 1.05, 7), pineMat2)
        c3.position.y = 3.2
        c3.castShadow = true
        tree.add(trunk, c1, c2, c3)
        tree.position.set(wx, y, wz)
        tree.scale.setScalar(0.82 + (i % 4) * 0.14)
        this.scene.add(tree)
      }
    }
  }

  private buildHomeBuildings() {
    for (const b of homeBuildings) {
      const { group, spinner } = createHomeFacilityModel(b)
      const bx = toWorldX(1200 + b.offsetX)
      const bz = toWorldZ(900 + b.offsetY)
      group.position.set(bx, 0, bz)
      group.visible = false
      this.scene.add(group)
      this.homeFacilityMeshes.set(b.id, group)
      if (spinner) this.spinners.push(spinner)
    }
  }

  private buildPois(roofTex: THREE.Texture) {
    for (const poi of worldPois) {
      const wx = toWorldX(poi.x)
      const wz = toWorldZ(poi.y)
      const wy = terrainHeight(wx, wz)

      if (poi.kind === 'home') {
        const cabin = createHomeCabin(roofTex)
        cabin.position.set(wx, wy, wz)
        this.scene.add(cabin)
      } else if (poi.kind === 'lore') {
        const g = new THREE.Group()
        g.position.set(wx, wy, wz)
        const base = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.9, 0.25, 6), new THREE.MeshStandardMaterial({ color: '#394b55', flatShading: true }))
        base.position.y = 0.12
        const tablet = new THREE.Mesh(new THREE.BoxGeometry(0.95, 2.0, 0.34), new THREE.MeshStandardMaterial({ color: '#49606c', flatShading: true }))
        tablet.position.y = 1.15
        tablet.rotation.z = 0.06
        tablet.castShadow = true
        const glyph = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.95, 0.38), new THREE.MeshStandardMaterial({ color: '#f0cf99', emissive: '#eac69a', emissiveIntensity: 0.85 }))
        glyph.position.y = 1.2
        g.add(base, tablet, glyph)
        this.scene.add(g)
      } else {
        const built = createStationModel(poi)
        built.group.position.set(wx, wy, wz)
        this.scene.add(built.group)
        this.poiMarkers.set(poi.id, { beacon: built.beacon, ring: built.ring, halo: built.halo })
        if (built.spinner) this.spinners.push(built.spinner)
      }
    }
  }

  private buildResources() {
    for (const node of resourceNodes) {
      const cluster = createResourceCluster(node)
      const wx = toWorldX(node.x)
      const wz = toWorldZ(node.y)
      cluster.position.set(wx, terrainHeight(wx, wz), wz)
      this.scene.add(cluster)
      this.resourceMeshes.set(node.id, cluster)
    }
  }

  private buildChimneySmoke() {
    const mat = new THREE.MeshBasicMaterial({ color: '#d7e6ec', transparent: true, opacity: 0.32 })
    for (let i = 0; i < 4; i++) {
      const puff = new THREE.Mesh(new THREE.DodecahedronGeometry(0.24, 0), mat)
      puff.position.set(1.15, 4.6 + i * 0.7, -0.75)
      this.scene.add(puff)
      this.chimneySmoke.push(puff)
    }
  }

  private buildCompassArrow() {
    const g = new THREE.Group()
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.78, 4), new THREE.MeshBasicMaterial({ color: '#7cf5df' }))
    cone.rotation.x = Math.PI / 2
    cone.position.z = 1.85
    g.add(cone)
    g.visible = false
    return g
  }

  private buildParticles() {
    const count = 200
    const positions = new Float32Array(count * 3)
    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 112
      positions[i * 3 + 1] = 0.8 + Math.random() * 8
      positions[i * 3 + 2] = (Math.random() - 0.5) * 84
    }
    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3))
    return new THREE.Points(geo, new THREE.PointsMaterial({ color: '#8ef5e8', size: 0.2, transparent: true, opacity: 0.65 }))
  }

  render(dt: number, input: SceneUpdateInput) {
    this.clockTime += dt
    const wx = toWorldX(input.playerX)
    const wz = toWorldZ(input.playerY)
    const wy = terrainHeight(wx, wz)

    // Explorer walk animation (legs + opposite arms)
    this.playerGroup.position.set(wx, wy + (input.walking ? Math.abs(Math.sin(input.stepPhase * 10)) * 0.1 : 0), wz)
    this.playerGroup.rotation.y = input.facingAngle
    const swing = input.walking ? Math.sin(input.stepPhase * 10) * 0.55 : 0
    this.playerLeftLeg.rotation.x = swing
    this.playerRightLeg.rotation.x = -swing
    this.playerLeftArm.rotation.x = -swing * 0.8
    this.playerRightArm.rotation.x = swing * 0.8
    this.playerLamp.intensity = 1.8 + Math.sin(this.clockTime * 3.2) * 0.16

    // Chimney smoke rise
    this.chimneySmoke.forEach((puff, i) => {
      const phase = ((this.clockTime * 0.45 + i * 0.25) % 1)
      puff.position.set(1.15 + Math.sin(this.clockTime + i) * 0.18, 4.55 + phase * 2.8, -0.75 - phase * 0.3)
      puff.scale.setScalar(0.65 + phase * 1.1)
    })

    // Rotate dishes, gyro rings, cooling fans, and orbs
    for (const s of this.spinners) {
      s.rotation.y += dt * 0.85
    }

    if (input.trackedTarget) {
      const tx = toWorldX(input.trackedTarget.x)
      const tz = toWorldZ(input.trackedTarget.y)
      if (Math.hypot(tx - wx, tz - wz) > 2.2) {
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

    const repairedSet = new Set(input.save.repaired)
    for (const [id, marker] of this.poiMarkers) {
      const done = repairedSet.has(id)
      const near = input.nearbyId === id
      marker.beacon.rotation.y = this.clockTime * (done ? 1.8 : 1.0)
      marker.beacon.position.y = 3.55 + Math.sin(this.clockTime * 2.5 + id.length) * 0.2
      const bMat = marker.beacon.material as THREE.MeshStandardMaterial
      bMat.color.set(done ? '#7ef5c8' : near ? '#fff2b8' : '#f4d38c')
      bMat.emissive.set(done ? '#3de0a5' : '#e8a838')
      marker.halo.visible = done
      marker.ring.scale.setScalar(near ? 1.15 + Math.sin(this.clockTime * 6) * 0.05 : 1.0)
    }

    const harvestedSet = new Set(input.save.harvested)
    for (const [id, mesh] of this.resourceMeshes) {
      const taken = harvestedSet.has(id)
      mesh.scale.setScalar(taken ? 0.3 : input.nearbyId === id ? 1.16 : 1.0)
    }

    const builtSet = new Set(input.save.buildings)
    for (const [id, mesh] of this.homeFacilityMeshes) {
      mesh.visible = builtSet.has(id)
    }

    this.particles.rotation.y = this.clockTime * 0.015

    const dist = input.cameraDist
    const desiredPos = new THREE.Vector3(
      wx + Math.sin(input.cameraYaw) * dist * 0.78,
      wy + dist * 0.64,
      wz + Math.cos(input.cameraYaw) * dist * 0.78,
    )
    const desiredTarget = new THREE.Vector3(wx, wy + 1.25, wz)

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
