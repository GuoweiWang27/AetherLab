import * as THREE from 'three'
import { biomeInfo, resourceMeta } from './openWorldData'
import type { HomeBuilding, ResourceNode, WorldPoi } from './openWorldData'

// --- Procedural Canvas Textures (zero external network assets, 100% offline) ---

export function createStoneTileTexture() {
  const canvas = document.createElement('canvas')
  canvas.width = 256
  canvas.height = 256
  const c = canvas.getContext('2d')!
  c.fillStyle = '#31444c'
  c.fillRect(0, 0, 256, 256)
  for (let row = 0; row < 8; row++) {
    const offset = (row % 2) * 16
    for (let col = -1; col < 8; col++) {
      const shade = 52 + ((row * 17 + col * 31) & 15)
      c.fillStyle = `rgb(${shade}, ${shade + 16}, ${shade + 22})`
      c.fillRect(col * 32 + offset + 2, row * 32 + 2, 28, 28)
      c.fillStyle = 'rgba(255,255,255,0.06)'
      c.fillRect(col * 32 + offset + 2, row * 32 + 2, 28, 4)
    }
  }
  const tex = new THREE.CanvasTexture(canvas)
  tex.wrapS = THREE.RepeatWrapping
  tex.wrapT = THREE.RepeatWrapping
  tex.repeat.set(4, 4)
  return tex
}

export function createRoofTileTexture() {
  const canvas = document.createElement('canvas')
  canvas.width = 256
  canvas.height = 256
  const c = canvas.getContext('2d')!
  c.fillStyle = '#9c5c39'
  c.fillRect(0, 0, 256, 256)
  for (let y = 0; y < 256; y += 24) {
    c.fillStyle = '#7c4427'
    c.fillRect(0, y, 256, 4)
    for (let x = (y / 24) % 2 ? 12 : 0; x < 256; x += 28) {
      c.fillStyle = 'rgba(255,215,175,0.12)'
      c.fillRect(x, y + 5, 22, 16)
    }
  }
  const tex = new THREE.CanvasTexture(canvas)
  tex.wrapS = THREE.RepeatWrapping
  tex.wrapT = THREE.RepeatWrapping
  tex.repeat.set(2, 2)
  return tex
}

export function createGroundBumpTexture() {
  const canvas = document.createElement('canvas')
  canvas.width = 256
  canvas.height = 256
  const c = canvas.getContext('2d')!
  const img = c.createImageData(256, 256)
  for (let i = 0; i < img.data.length; i += 4) {
    const v = 110 + ((Math.imul(i + 13, 0x9e3779b1) >>> 24) & 31)
    img.data[i] = v
    img.data[i + 1] = v
    img.data[i + 2] = v
    img.data[i + 3] = 255
  }
  c.putImageData(img, 0, 0)
  const tex = new THREE.CanvasTexture(canvas)
  tex.wrapS = THREE.RepeatWrapping
  tex.wrapT = THREE.RepeatWrapping
  tex.repeat.set(16, 16)
  return tex
}

export function createSkyDome() {
  const canvas = document.createElement('canvas')
  canvas.width = 64
  canvas.height = 256
  const c = canvas.getContext('2d')!
  const grad = c.createLinearGradient(0, 0, 0, 256)
  grad.addColorStop(0, '#07111e')
  grad.addColorStop(0.45, '#10253a')
  grad.addColorStop(0.75, '#1f4156')
  grad.addColorStop(1, '#315463')
  c.fillStyle = grad
  c.fillRect(0, 0, 64, 256)
  const tex = new THREE.CanvasTexture(canvas)
  const mesh = new THREE.Mesh(
    new THREE.SphereGeometry(135, 24, 16),
    new THREE.MeshBasicMaterial({ map: tex, side: THREE.BackSide, fog: false }),
  )
  return mesh
}

// --- Detailed Home Laboratory Cabin ---

export function createHomeCabin(roofTex: THREE.Texture) {
  const g = new THREE.Group()

  // Stone foundation & entry steps
  const stoneMat = new THREE.MeshStandardMaterial({ color: '#465a63', roughness: 0.9, flatShading: true })
  const base = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.5, 3.5), stoneMat)
  base.position.y = 0.25
  base.castShadow = true
  base.receiveShadow = true
  const step1 = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.22, 0.75), stoneMat)
  step1.position.set(0, 0.11, 2.0)
  g.add(base, step1)

  // Timber-framed walls
  const wallMat = new THREE.MeshStandardMaterial({ color: '#2f4754', roughness: 0.85, flatShading: true })
  const walls = new THREE.Mesh(new THREE.BoxGeometry(3.8, 2.0, 3.0), wallMat)
  walls.position.y = 1.5
  walls.castShadow = true
  walls.receiveShadow = true
  g.add(walls)

  // Corner wooden beams
  const beamMat = new THREE.MeshStandardMaterial({ color: '#6b4730', roughness: 0.85 })
  for (const sx of [-1.92, 1.92]) {
    for (const sz of [-1.52, 1.52]) {
      const beam = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.15, 0.18), beamMat)
      beam.position.set(sx, 1.52, sz)
      beam.castShadow = true
      g.add(beam)
    }
  }

  // Pitched gable roof with eaves
  const roofMat = new THREE.MeshStandardMaterial({ map: roofTex, roughness: 0.78 })
  const leftSlope = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.16, 3.65), roofMat)
  leftSlope.position.set(-1.12, 3.08, 0)
  leftSlope.rotation.z = 0.56
  leftSlope.castShadow = true
  const rightSlope = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.16, 3.65), roofMat)
  rightSlope.position.set(1.12, 3.08, 0)
  rightSlope.rotation.z = -0.56
  rightSlope.castShadow = true
  const ridgeCap = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.2, 3.7), beamMat)
  ridgeCap.position.set(0, 3.74, 0)

  // Triangular gable ends
  const gableGeo = new THREE.ConeGeometry(2.68, 1.25, 4)
  gableGeo.rotateY(Math.PI / 4)
  const gable = new THREE.Mesh(gableGeo, wallMat)
  gable.scale.set(1, 1, 0.78)
  gable.position.set(0, 3.08, 0)
  g.add(leftSlope, rightSlope, ridgeCap, gable)

  // Brick chimney
  const chimney = new THREE.Mesh(new THREE.BoxGeometry(0.55, 1.5, 0.55), stoneMat)
  chimney.position.set(1.15, 3.65, -0.75)
  chimney.castShadow = true
  const cap = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.14, 0.7), beamMat)
  cap.position.set(1.15, 4.42, -0.75)
  g.add(chimney, cap)

  // Arched front door & porch pillars
  const door = new THREE.Mesh(new THREE.BoxGeometry(0.92, 1.45, 0.12), beamMat)
  door.position.set(0, 1.22, 1.52)
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 8), new THREE.MeshStandardMaterial({ color: '#f0c878', metalness: 0.7 }))
  knob.position.set(0.3, 1.2, 1.6)
  const porchRoof = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.14, 0.9), roofMat)
  porchRoof.position.set(0, 2.25, 1.85)
  porchRoof.rotation.x = 0.25
  for (const px of [-0.72, 0.72]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.08, 1.9, 6), beamMat)
    post.position.set(px, 1.25, 2.15)
    g.add(post)
  }
  g.add(door, knob, porchRoof)

  // Warm mullioned windows (front + sides)
  const glassMat = new THREE.MeshStandardMaterial({ color: '#ffe5a8', emissive: '#ffba52', emissiveIntensity: 1.35 })
  const frameMat = new THREE.MeshStandardMaterial({ color: '#593c28' })
  for (const wx of [-1.18, 1.18]) {
    const win = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.72, 0.08), glassMat)
    win.position.set(wx, 1.55, 1.51)
    const barV = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.74, 0.11), frameMat)
    barV.position.set(wx, 1.55, 1.52)
    const barH = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.06, 0.11), frameMat)
    barH.position.set(wx, 1.55, 1.52)
    g.add(win, barV, barH)
  }

  // Porch lantern & warm point light
  const lantern = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), glassMat)
  lantern.position.set(0, 2.02, 2.15)
  const homeLight = new THREE.PointLight('#ffc875', 3.2, 18)
  homeLight.position.set(0, 2.4, 2.6)
  g.add(lantern, homeLight)

  return g
}

// --- Detailed Home Courtyard Facilities (6 unique 3D structures) ---

export function createHomeFacilityModel(b: HomeBuilding): { group: THREE.Group; spinner?: THREE.Object3D } {
  const g = new THREE.Group()
  const baseMat = new THREE.MeshStandardMaterial({ color: '#334854', flatShading: true })
  const metalMat = new THREE.MeshStandardMaterial({ color: '#8ca4b0', metalness: 0.55, roughness: 0.35 })
  const accentMat = new THREE.MeshStandardMaterial({
    color: b.color,
    emissive: b.color,
    emissiveIntensity: b.id === 'b-aether' ? 0.95 : 0.4,
    roughness: 0.35,
  })
  const glassMat = new THREE.MeshStandardMaterial({ color: '#a8eef0', transparent: true, opacity: 0.52, roughness: 0.15, metalness: 0.2 })

  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.2, 0.3, 10), baseMat)
  plinth.position.y = 0.15
  plinth.castShadow = true
  g.add(plinth)

  let spinner: THREE.Object3D | undefined

  if (b.id === 'b-distill') {
    const boiler = new THREE.Mesh(new THREE.SphereGeometry(0.5, 12, 10), glassMat)
    boiler.position.set(-0.35, 0.85, 0)
    const liquid = new THREE.Mesh(new THREE.SphereGeometry(0.38, 10, 8), accentMat)
    liquid.position.set(-0.35, 0.72, 0)
    const tube = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.06, 8, 16, Math.PI), metalMat)
    tube.position.set(0.05, 1.32, 0)
    const flask = new THREE.Mesh(new THREE.ConeGeometry(0.35, 0.65, 10), glassMat)
    flask.position.set(0.45, 0.65, 0)
    g.add(boiler, liquid, tube, flask)
  } else if (b.id === 'b-forge') {
    const kiln = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.8, 1.2, 8), baseMat)
    kiln.position.y = 0.85
    const fire = new THREE.Mesh(new THREE.SphereGeometry(0.38, 8, 8), new THREE.MeshStandardMaterial({ color: '#ff8a3d', emissive: '#ff5a1f', emissiveIntensity: 1.5 }))
    fire.position.set(0, 0.65, 0.42)
    const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 1.1, 8), metalMat)
    pipe.position.set(0, 1.85, -0.15)
    g.add(kiln, fire, pipe)
  } else if (b.id === 'b-observatory') {
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.25, 1.4, 6), metalMat)
    mast.position.y = 0.95
    const dishGroup = new THREE.Group()
    dishGroup.position.y = 1.65
    const dish = new THREE.Mesh(new THREE.SphereGeometry(0.75, 14, 8, 0, Math.PI * 2, 0, 1.1), metalMat)
    dish.rotation.x = Math.PI * 0.72
    const feed = new THREE.Mesh(new THREE.OctahedronGeometry(0.2, 0), accentMat)
    feed.position.set(0, 0.3, 0.35)
    dishGroup.add(dish, feed)
    g.add(mast, dishGroup)
    spinner = dishGroup
  } else if (b.id === 'b-power') {
    const cab = new THREE.Mesh(new THREE.BoxGeometry(1.15, 1.4, 0.7), baseMat)
    cab.position.y = 0.98
    const screen = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.42, 0.06), accentMat)
    screen.position.set(0, 1.2, 0.36)
    for (const cx of [-0.32, 0, 0.32]) {
      const coil = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.45, 8), metalMat)
      coil.position.set(cx, 1.9, 0)
      g.add(coil)
    }
    g.add(cab, screen)
  } else if (b.id === 'b-chem') {
    const dome = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.72, 1.3, 12, 1, false, 0, Math.PI), glassMat)
    dome.rotation.z = Math.PI / 2
    dome.rotation.y = Math.PI / 2
    dome.position.y = 0.45
    const sprout = new THREE.Mesh(new THREE.DodecahedronGeometry(0.4, 0), accentMat)
    sprout.position.y = 0.65
    g.add(dome, sprout)
  } else {
    // Ultimate Aether Core Tower with dual rotating gyro rings & light beam
    const gyro = new THREE.Group()
    gyro.position.y = 1.85
    const ring1 = new THREE.Mesh(new THREE.TorusGeometry(0.75, 0.06, 8, 24), accentMat)
    const ring2 = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.05, 8, 24), metalMat)
    ring2.rotation.x = Math.PI / 2
    const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.35, 0), accentMat)
    gyro.add(ring1, ring2, crystal)

    const beam = new THREE.Mesh(
      new THREE.CylinderGeometry(0.16, 0.32, 10, 12, 1, true),
      new THREE.MeshBasicMaterial({ color: '#8cfaf0', transparent: true, opacity: 0.28, side: THREE.DoubleSide }),
    )
    beam.position.y = 5.2
    const light = new THREE.PointLight('#7cf5e8', 2.4, 15)
    light.position.y = 2.1
    g.add(gyro, beam, light)
    spinner = gyro
  }

  return { group: g, spinner }
}

// --- Detailed Wild Science Stations (per biome & discipline) ---

export function createStationModel(poi: WorldPoi): {
  group: THREE.Group
  beacon: THREE.Mesh
  ring: THREE.Mesh
  halo: THREE.Mesh
  spinner?: THREE.Object3D
} {
  const g = new THREE.Group()
  const color = biomeInfo[poi.biome].color
  const stoneMat = new THREE.MeshStandardMaterial({ color: '#2b3e4a', roughness: 0.85, flatShading: true })
  const metalMat = new THREE.MeshStandardMaterial({ color: '#7b93a1', metalness: 0.55, roughness: 0.35 })
  const accentMat = new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.48, flatShading: true })
  const glassMat = new THREE.MeshStandardMaterial({ color: '#b4f0f5', transparent: true, opacity: 0.45, roughness: 0.15 })

  // Stepped octagonal foundation
  const step1 = new THREE.Mesh(new THREE.CylinderGeometry(1.85, 2.05, 0.28, 8), stoneMat)
  step1.position.y = 0.14
  step1.receiveShadow = true
  step1.castShadow = true
  const step2 = new THREE.Mesh(new THREE.CylinderGeometry(1.45, 1.6, 0.24, 8), stoneMat)
  step2.position.y = 0.4
  step2.castShadow = true
  g.add(step1, step2)

  let spinner: THREE.Object3D | undefined

  if (poi.biome === 'math') {
    // Observatory / Signal Tower with brass telescope & rotating orbital ring
    const tower = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.88, 1.85, 8), stoneMat)
    tower.position.y = 1.4
    tower.castShadow = true
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.68, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), metalMat)
    dome.position.y = 2.32
    const scope = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 1.35, 8), accentMat)
    scope.position.set(0.35, 2.65, 0)
    scope.rotation.z = -0.85
    const orbit = new THREE.Mesh(new THREE.TorusGeometry(1.05, 0.05, 8, 24), accentMat)
    orbit.position.y = 2.1
    orbit.rotation.x = 0.65
    g.add(tower, dome, scope, orbit)
    spinner = orbit
  } else if (poi.biome === 'physics') {
    // Industrial Foundry / Power Substation with glowing furnace core & cooling vanes
    const chassis = new THREE.Mesh(new THREE.BoxGeometry(1.8, 1.4, 1.4), stoneMat)
    chassis.position.y = 1.2
    chassis.castShadow = true
    const core = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.75, 1.46), accentMat)
    core.position.y = 1.18
    for (const sx of [-0.65, 0.65]) {
      const stack = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 1.25, 8), metalMat)
      stack.position.set(sx, 2.35, -0.3)
      stack.castShadow = true
      g.add(stack)
    }
    const rotor = new THREE.Group()
    rotor.position.set(0, 1.95, 0.45)
    const blade1 = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.12, 0.08), metalMat)
    const blade2 = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.9, 0.08), metalMat)
    rotor.add(blade1, blade2)
    g.add(chassis, core, rotor)
    spinner = rotor
  } else if (poi.biome === 'chemistry') {
    // Multi-vessel glass chemical reactor
    const frame = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.05, 0.25, 8), metalMat)
    frame.position.y = 0.65
    for (let i = 0; i < 3; i++) {
      const ang = (i / 3) * Math.PI * 2
      const vx = Math.cos(ang) * 0.52
      const vz = Math.sin(ang) * 0.52
      const vessel = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 1.35, 10), glassMat)
      vessel.position.set(vx, 1.42, vz)
      const fluid = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.78, 10), accentMat)
      fluid.position.set(vx, 1.15, vz)
      g.add(vessel, fluid)
    }
    const topRing = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.06, 8, 20), metalMat)
    topRing.rotation.x = Math.PI / 2
    topRing.position.y = 2.15
    g.add(frame, topRing)
  } else {
    // Ancient Ruins twin obelisk arch with floating rune orb
    for (const sx of [-0.72, 0.72]) {
      const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.44, 2.3, 0.44), stoneMat)
      pillar.position.set(sx, 1.65, 0)
      pillar.castShadow = true
      g.add(pillar)
    }
    const lintel = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.34, 0.55), stoneMat)
    lintel.position.y = 2.88
    lintel.castShadow = true
    const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.42, 0), accentMat)
    orb.position.y = 1.75
    g.add(lintel, orb)
    spinner = orb
  }

  // Top floating status beacon
  const beacon = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.32, 0),
    new THREE.MeshStandardMaterial({ color: '#f4d38c', emissive: '#f0b84d', emissiveIntensity: 1.1, flatShading: true }),
  )
  beacon.position.y = 3.6

  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(1.95, 0.06, 8, 28),
    new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.55 }),
  )
  ring.rotation.x = Math.PI / 2
  ring.position.y = 0.1

  const halo = new THREE.Mesh(
    new THREE.CylinderGeometry(0.14, 0.28, 8.5, 12, 1, true),
    new THREE.MeshBasicMaterial({ color: '#7ef2c4', transparent: true, opacity: 0.24, side: THREE.DoubleSide }),
  )
  halo.position.y = 4.6
  halo.visible = false

  g.add(beacon, ring, halo)
  return { group: g, beacon, ring, halo, spinner }
}

// --- Detailed Mineral / Resource Cluster ---

export function createResourceCluster(node: ResourceNode) {
  const g = new THREE.Group()
  const meta = resourceMeta[node.resource]
  const rockMat = new THREE.MeshStandardMaterial({ color: '#39464f', roughness: 0.92, flatShading: true })
  const mat = new THREE.MeshStandardMaterial({
    color: meta.color,
    emissive: meta.color,
    emissiveIntensity: 0.4,
    roughness: 0.3,
    metalness: node.resource === 'copper' ? 0.65 : 0.15,
    flatShading: true,
  })

  const bed = new THREE.Mesh(new THREE.DodecahedronGeometry(0.65, 0), rockMat)
  bed.scale.set(1.25, 0.42, 1.15)
  bed.position.y = 0.16
  g.add(bed)

  const configs: [number, number, number, number, number][] = [
    [0, 0.62, 0, 0.26, 0.95],
    [-0.36, 0.46, 0.2, 0.2, 0.68],
    [0.34, 0.48, -0.18, 0.22, 0.72],
    [0.14, 0.4, 0.34, 0.17, 0.55],
    [-0.22, 0.38, -0.32, 0.18, 0.58],
  ]
  for (const [cx, cy, cz, r, h] of configs) {
    const prism = new THREE.Mesh(new THREE.ConeGeometry(r, h, 5), mat)
    prism.position.set(cx, cy, cz)
    prism.rotation.set(cz * 0.8, cx * 2, -cx * 0.8)
    prism.castShadow = true
    g.add(prism)
  }
  return g
}

// --- Stylized Road Lamp Post ---

export function createRoadLamp() {
  const g = new THREE.Group()
  const postMat = new THREE.MeshStandardMaterial({ color: '#3c4e59', metalness: 0.4, roughness: 0.6 })
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.1, 2.2, 6), postMat)
  pole.position.y = 1.1
  pole.castShadow = true
  const arm = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.08, 0.08), postMat)
  arm.position.set(0.2, 2.15, 0)
  const bulb = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.16, 0),
    new THREE.MeshStandardMaterial({ color: '#ffe4a8', emissive: '#ffbe61', emissiveIntensity: 1.4 }),
  )
  bulb.position.set(0.38, 1.98, 0)
  g.add(pole, arm, bulb)
  return g
}

// --- Detailed Explorer Character ---

export function createExplorerModel() {
  const group = new THREE.Group()
  const pantsMat = new THREE.MeshStandardMaterial({ color: '#243a4d', flatShading: true })
  const coatMat = new THREE.MeshStandardMaterial({ color: '#cf7c4c', flatShading: true })
  const scarfMat = new THREE.MeshStandardMaterial({ color: '#58b8be', flatShading: true })
  const skinMat = new THREE.MeshStandardMaterial({ color: '#f2cfa0', flatShading: true })
  const hatMat = new THREE.MeshStandardMaterial({ color: '#dec287', flatShading: true })
  const leatherMat = new THREE.MeshStandardMaterial({ color: '#6b472f', flatShading: true })

  const legGeo = new THREE.BoxGeometry(0.22, 0.56, 0.24)
  const leftLeg = new THREE.Mesh(legGeo, pantsMat)
  leftLeg.position.set(-0.16, 0.28, 0)
  leftLeg.castShadow = true
  const rightLeg = new THREE.Mesh(legGeo, pantsMat)
  rightLeg.position.set(0.16, 0.28, 0)
  rightLeg.castShadow = true

  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.72, 0.4), coatMat)
  torso.position.y = 0.88
  torso.castShadow = true

  const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.09, 6, 12), scarfMat)
  scarf.rotation.x = Math.PI / 2
  scarf.position.y = 1.25

  const armGeo = new THREE.BoxGeometry(0.18, 0.58, 0.18)
  const leftArm = new THREE.Mesh(armGeo, coatMat)
  leftArm.position.set(-0.42, 0.88, 0)
  leftArm.castShadow = true
  const rightArm = new THREE.Mesh(armGeo, coatMat)
  rightArm.position.set(0.42, 0.88, 0)
  rightArm.castShadow = true

  // Detailed explorer backpack + rolled bedroll
  const pack = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.56, 0.28), leatherMat)
  pack.position.set(0, 0.9, -0.32)
  pack.castShadow = true
  const roll = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.52, 8), hatMat)
  roll.rotation.z = Math.PI / 2
  roll.position.set(0, 1.22, -0.32)

  // Head + explorer hat with brim
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.3, 10, 10), skinMat)
  head.position.y = 1.52
  head.castShadow = true
  const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.5, 0.06, 10), hatMat)
  brim.position.y = 1.72
  const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.3, 0.26, 10), hatMat)
  crown.position.y = 1.86

  // Belt lantern
  const lanternBulb = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.11, 0),
    new THREE.MeshStandardMaterial({ color: '#ffe8ad', emissive: '#ffbf5e', emissiveIntensity: 1.5 }),
  )
  lanternBulb.position.set(0.34, 0.72, 0.24)
  const lamp = new THREE.PointLight('#ffe0a8', 1.9, 14)
  lamp.position.set(0, 1.6, 0.5)

  group.add(leftLeg, rightLeg, leftArm, rightArm, torso, scarf, pack, roll, head, brim, crown, lanternBulb, lamp)
  return { group, leftLeg, rightLeg, leftArm, rightArm, lamp }
}
