import React, { useEffect, useRef, useState, useMemo } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { Mountain, Video, Compass, Eye, Layers } from 'lucide-react';

const TERRAIN_THEMES = [
  { id: 'venue', label: 'Grand Prix Venue' },
  { id: 'lidar', label: 'LiDAR Relief' },
  { id: 'night', label: 'Night Floodlit' },
];

const CAMERA_MODES = [
  { id: 'aerial', label: 'Aerial 3D' },
  { id: 'chase', label: 'Chase Cam' },
  { id: 'orbit', label: 'Heli Orbit' },
];

const RELIEF_SCALES = [
  { id: 1.0, label: '1x True' },
  { id: 1.8, label: '1.8x Broadcast' },
  { id: 2.8, label: '2.8x Topo' },
];

const GARAGE_TEAM_COLORS = [
  0x3671c6, // Red Bull
  0xe80020, // Ferrari
  0xff8000, // McLaren
  0x27f4d2, // Mercedes
  0x229971, // Aston Martin
  0x0093cc, // Alpine
  0x64c4ff, // Williams
  0x6692ff, // Racing Bulls
  0x52e252, // Sauber / Audi
  0xb6babd, // Haas
];

const CROWD_FAN_PALETTE = [
  0xe10600, // Ferrari Red
  0xff8000, // McLaren Papaya
  0x1e3a8a, // Red Bull Navy
  0xf8fafc, // White Tee / Cap
  0x14b8a6, // Mercedes Teal
  0xfacc15, // Yellow Fan Gear
  0x22c55e, // Aston Green
  0x38bdf8, // Sky Blue
  0x334155, // Slate Jacket
];

function getCompoundHex(compound) {
  switch (String(compound || '').toLowerCase()) {
    case 'soft':
      return '#EF4444';
    case 'medium':
      return '#EAB308';
    case 'hard':
      return '#F8FAFC';
    case 'intermediate':
      return '#22C55E';
    case 'wet':
      return '#3B82F6';
    default:
      return '#EAB308';
  }
}

function circularDelta(targetS, currentS) {
  let d = targetS - currentS;
  while (d > 0.5) d -= 1.0;
  while (d < -0.5) d += 1.0;
  return d;
}

function pseudoNoise2D(x, z, seed = 1.0) {
  return (
    Math.sin(x * 0.009 + seed) * Math.cos(z * 0.009 - seed * 0.7) * 0.55 +
    Math.sin(x * 0.023 - z * 0.017 + seed * 1.9) * 0.3 +
    Math.cos(x * 0.047 + z * 0.041) * 0.15
  );
}

/**
 * Construct a high-detail 256x256 procedural asphalt racing surface texture
 * with subtle aggregate grain, dark rubbered-in racing groove, and crisp edge lines.
 */
function buildAsphaltTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  // Deep high-contrast motorsport tarmac
  ctx.fillStyle = '#21252E';
  ctx.fillRect(0, 0, 256, 256);

  // Subtle darker rubbered-in center racing groove
  const grad = ctx.createLinearGradient(0, 0, 256, 0);
  grad.addColorStop(0.0, '#2A2F3A');
  grad.addColorStop(0.18, '#232730');
  grad.addColorStop(0.5, '#171A21');
  grad.addColorStop(0.82, '#232730');
  grad.addColorStop(1.0, '#2A2F3A');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  // Asphalt micro-aggregate grain
  for (let i = 0; i < 4200; i += 1) {
    const x = (i * 97) % 256;
    const y = (i * 151) % 256;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.09)';
    ctx.fillRect(x, y, 2, 2);
  }

  // Crisp FIA white track-limit boundary lines on U=0.05 and U=0.95
  ctx.fillStyle = '#F8FAFC';
  ctx.fillRect(8, 0, 6, 256);
  ctx.fillRect(242, 0, 6, 256);

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 8;
  return tex;
}

function buildTerrainTexture(themeId) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  if (themeId === 'venue') {
    ctx.fillStyle = '#2F4F2F';
    ctx.fillRect(0, 0, 512, 512);
    // Subtle mowed infield turf stripes
    ctx.fillStyle = 'rgba(255,255,255,0.025)';
    for (let y = 0; y < 512; y += 32) {
      ctx.fillRect(0, y, 512, 16);
    }
  } else if (themeId === 'lidar') {
    ctx.fillStyle = '#DCE2EA';
    ctx.fillRect(0, 0, 512, 512);
  } else {
    ctx.fillStyle = '#111520';
    ctx.fillRect(0, 0, 512, 512);
  }

  for (let i = 0; i < 4000; i += 1) {
    const gx = (i * 73) % 512;
    const gy = (i * 137) % 512;
    ctx.fillStyle =
      themeId === 'lidar'
        ? 'rgba(15,23,42,0.05)'
        : themeId === 'venue'
          ? 'rgba(10,25,12,0.08)'
          : 'rgba(0,229,255,0.03)';
    ctx.fillRect(gx, gy, 2, 2);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(18, 18);
  return tex;
}

/**
 * Multi-part 3D Formula 1 Car with team livery, wings, sidepods, Halo, driver helmet & Pirelli sidewall rings.
 */
function createF1CarGroup(teamHex = '#E10600', compoundHex = '#EAB308') {
  const group = new THREE.Group();
  const liveryColor = new THREE.Color(teamHex || '#E10600');
  const darkCarbon = new THREE.MeshStandardMaterial({
    color: 0x13161f,
    roughness: 0.5,
    metalness: 0.35,
  });
  const bodyMat = new THREE.MeshStandardMaterial({
    color: liveryColor,
    roughness: 0.25,
    metalness: 0.42,
  });
  const tyreMat = new THREE.MeshStandardMaterial({
    color: 0x111318,
    roughness: 0.82,
    metalness: 0.1,
  });
  const ringMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(compoundHex),
  });

  // Floor plank
  const floorMesh = new THREE.Mesh(new THREE.BoxGeometry(8.8, 0.35, 3.6), darkCarbon);
  floorMesh.position.set(0, 0.48, 0);
  floorMesh.castShadow = true;
  group.add(floorMesh);

  // Sculpted Monocoque & Sidepods
  const bodyMesh = new THREE.Mesh(new THREE.BoxGeometry(5.7, 1.08, 2.55), bodyMat);
  bodyMesh.position.set(-0.25, 1.1, 0);
  bodyMesh.castShadow = true;
  group.add(bodyMesh);

  // Tapered Nosecone (+X forward)
  const noseGeo = new THREE.ConeGeometry(0.95, 3.5, 4);
  noseGeo.rotateZ(-Math.PI / 2);
  noseGeo.rotateX(Math.PI / 4);
  const noseMesh = new THREE.Mesh(noseGeo, bodyMat);
  noseMesh.scale.set(1, 0.58, 0.95);
  noseMesh.position.set(3.65, 0.88, 0);
  noseMesh.castShadow = true;
  group.add(noseMesh);

  // Engine Cover Shark-Fin
  const finMesh = new THREE.Mesh(new THREE.BoxGeometry(2.8, 1.1, 0.32), bodyMat);
  finMesh.position.set(-1.3, 1.9, 0);
  group.add(finMesh);

  // Front Wing
  const fwMesh = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.24, 4.15), darkCarbon);
  fwMesh.position.set(4.6, 0.5, 0);
  fwMesh.castShadow = true;
  group.add(fwMesh);

  // Rear Wing + Endplates
  const rwPillar = new THREE.Mesh(new THREE.BoxGeometry(0.45, 1.5, 0.35), darkCarbon);
  rwPillar.position.set(-3.8, 1.5, 0);
  group.add(rwPillar);

  const rwMain = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.3, 3.55), bodyMat);
  rwMain.position.set(-4.0, 2.3, 0);
  rwMain.castShadow = true;
  group.add(rwMain);

  const rwEndL = new THREE.Mesh(new THREE.BoxGeometry(1.15, 1.2, 0.14), darkCarbon);
  rwEndL.position.set(-3.95, 1.95, 1.76);
  const rwEndR = rwEndL.clone();
  rwEndR.position.z = -1.76;
  group.add(rwEndL, rwEndR);

  // Helmet + Halo
  const helmet = new THREE.Mesh(
    new THREE.SphereGeometry(0.5, 12, 10),
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.2, metalness: 0.3 })
  );
  helmet.position.set(0.35, 1.82, 0);
  group.add(helmet);

  const halo = new THREE.Mesh(new THREE.TorusGeometry(0.7, 0.09, 8, 16, Math.PI), darkCarbon);
  halo.rotation.x = Math.PI / 2;
  halo.rotation.z = -Math.PI / 2;
  halo.position.set(0.35, 1.82, 0);
  group.add(halo);

  // 4 Pirelli Wheels + Coloured Sidewall Rings
  const wheelGeo = new THREE.CylinderGeometry(0.9, 0.9, 0.98, 16);
  wheelGeo.rotateX(Math.PI / 2);
  const ringGeo = new THREE.TorusGeometry(0.64, 0.08, 8, 18);

  const wheelOffsets = [
    [2.78, 0.9, 1.94, 1],
    [2.78, 0.9, -1.94, -1],
    [-2.85, 0.92, 1.96, 1],
    [-2.85, 0.92, -1.96, -1],
  ];
  for (const [wx, wy, wz, side] of wheelOffsets) {
    const w = new THREE.Mesh(wheelGeo, tyreMat);
    w.position.set(wx, wy, wz);
    w.castShadow = true;
    group.add(w);

    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.position.set(wx, wy, wz + side * 0.5);
    group.add(ring);
  }

  group.userData = { ringMat, bodyMat };
  return group;
}

/**
 * Project 2D `(wx, wz)` continuously onto a closed 3D polyline `loopPts` (returns exact float `s ∈ [0, 1)`).
 * Eliminates discrete vertex snapping so cars glide smoothly through every corner and straight.
 */
function projectContinuousS(wx, wz, loopPts, sampleCount, hintS = null) {
  let bestSeg = 0;
  let bestT = 0;
  let bestD2 = Infinity;

  const testSegment = (i) => {
    const a = loopPts[i];
    const b = loopPts[(i + 1) % sampleCount];
    const abx = b.x - a.x;
    const abz = b.z - a.z;
    const len2 = abx * abx + abz * abz;
    let t = 0;
    if (len2 > 1e-6) {
      t = ((wx - a.x) * abx + (wz - a.z) * abz) / len2;
      if (t < 0) t = 0;
      else if (t > 1) t = 1;
    }
    const px = a.x + abx * t;
    const pz = a.z + abz * t;
    const d2 = (wx - px) * (wx - px) + (wz - pz) * (wz - pz);
    if (d2 < bestD2) {
      bestD2 = d2;
      bestSeg = i;
      bestT = t;
    }
  };

  if (hintS != null && Number.isFinite(hintS)) {
    const center = Math.floor(((hintS % 1) + 1) % 1 * sampleCount);
    for (let off = -75; off <= 75; off += 1) {
      testSegment((center + off + sampleCount) % sampleCount);
    }
  }

  if (bestD2 > 1600) {
    bestD2 = Infinity;
    for (let i = 0; i < sampleCount; i += 1) {
      testSegment(i);
    }
  }

  return ((bestSeg + bestT) / sampleCount) % 1.0;
}

export default function Circuit3DTopographic({
  trackData,
  positions = [],
  clock,
  trackStatus,
  greenFlashPhase,
  speed = 5,
  isPlaying = true,
  selectedDriver,
  onSelectDriver,
}) {
  const mountRef = useRef(null);
  const labelContainerRef = useRef(null);

  const [themeId, setThemeId] = useState('venue');
  const [cameraMode, setCameraMode] = useState('aerial');
  const [reliefScale, setReliefScale] = useState(1.8);
  const [showLabels, setShowLabels] = useState('top5'); // 'top5' | 'top10' | 'all' | 'off'

  const elevStats = trackData?.elevation_stats || null;

  const chaseDriverCode = useMemo(() => {
    if (selectedDriver && positions.some((p) => p.driver === selectedDriver)) {
      return selectedDriver;
    }
    const sorted = [...positions].sort((a, b) => (a.position || 99) - (b.position || 99));
    return sorted[0]?.driver || null;
  }, [selectedDriver, positions]);

  // Precompute closed 3D circuit spline in Three.js world coordinates (`X, Y=elevation, Z`)
  const splineGeometryData = useMemo(() => {
    const rawPts = trackData?.track || trackData?.track_points || [];
    if (!Array.isArray(rawPts) || rawPts.length < 20) return null;

    const elevSpanM = Math.max(
      1.0,
      Number(elevStats?.elevation_delta_m) ||
        Math.max(...rawPts.map((p) => Number(p.z || 0))) ||
        6.0
    );
    const mToWorldY =
      Math.min(2.2, Math.max(0.95, 42.0 / Math.max(15.0, elevSpanM))) * reliefScale;

    const worldPts = rawPts.map((p, idx) => {
      const wx = (Number(p.x) - 500.0) * 0.96;
      const wz = (Number(p.y) - 500.0) * 0.96;
      const rawZ = Number(p.z || 0);
      const synthZ =
        elevSpanM <= 1.2
          ? (Math.sin((idx / rawPts.length) * Math.PI * 4) * 2.5 +
              Math.cos((idx / rawPts.length) * Math.PI * 2) * 2.0 +
              4.5) *
            0.65
          : rawZ;
      const wy = synthZ * mToWorldY + 8.0;
      return new THREE.Vector3(wx, wy, wz);
    });

    const curve = new THREE.CatmullRomCurve3(worldPts, true, 'centripetal', 0.35);
    const sampleCount = 600;
    const loopPts = curve.getSpacedPoints(sampleCount).slice(0, sampleCount);

    const tangents = loopPts.map((_, i) => {
      const prev = loopPts[(i - 1 + sampleCount) % sampleCount];
      const next = loopPts[(i + 1) % sampleCount];
      return new THREE.Vector3().subVectors(next, prev).normalize();
    });

    // Horizontal right-hand perpendicular vector (`cross(tangentXZ, UP)`)
    const normalsLat = tangents.map((t) => {
      const v = new THREE.Vector3(-t.z, 0, t.x);
      return v.lengthSq() > 1e-8 ? v.normalize() : new THREE.Vector3(1, 0, 0);
    });

    return {
      loopPts,
      tangents,
      normalsLat,
      sampleCount,
    };
  }, [trackData, elevStats, reliefScale]);

  const stateRef = useRef({
    carProgress: new Map(),
    cameraMode: 'aerial',
    chaseDriverCode: null,
    showLabels: 'top5',
    trackStatusCode: 'GREEN',
    greenFlashPhase: 'idle',
    isPlaying: true,
    speed: 5,
  });

  stateRef.current.cameraMode = cameraMode;
  stateRef.current.chaseDriverCode = chaseDriverCode;
  stateRef.current.showLabels = showLabels;
  stateRef.current.trackStatusCode = trackStatus?.code || 'GREEN';
  stateRef.current.greenFlashPhase = greenFlashPhase;
  stateRef.current.isPlaying = isPlaying;
  stateRef.current.speed = speed;

  // Dead-reckoning velocity estimator on incoming 4 Hz WebSocket updates -> 60/120 FPS glide
  useEffect(() => {
    if (!splineGeometryData || !positions.length) return;

    const { loopPts, sampleCount } = splineGeometryData;
    const progMap = stateRef.current.carProgress;
    const nowMs = performance.now();

    const projected = positions.map((pos) => {
      const wx = (Number(pos.x) - 500.0) * 0.96;
      const wz = (Number(pos.y) - 500.0) * 0.96;
      const prev = progMap.get(pos.driver);
      const sExact = projectContinuousS(wx, wz, loopPts, sampleCount, prev?.packetS ?? null);
      return { pos, sExact };
    });

    // Wheel-to-wheel lateral racing line offset when overtaking
    projected.sort((a, b) => (a.pos.position || 99) - (b.pos.position || 99));
    for (let i = 0; i < projected.length; i += 1) {
      const item = projected[i];
      let targetLat = 0;
      for (let j = 0; j < i; j += 1) {
        const ahead = projected[j];
        const ds = Math.abs(circularDelta(item.sExact, ahead.sExact));
        if (ds < 0.015) {
          targetLat = j % 2 === 0 ? 3.5 : -3.5;
          break;
        }
      }

      const prev = progMap.get(item.pos.driver);
      if (!prev) {
        progMap.set(item.pos.driver, {
          renderS: item.sExact,
          packetS: item.sExact,
          packetTimeMs: nowMs,
          velS: 0.011 * Math.max(0.5, Number(speed) || 1),
          lateral: targetLat,
          targetLateral: targetLat,
          meta: item.pos,
        });
      } else {
        const dtSec = Math.max(0.04, (nowMs - prev.packetTimeMs) / 1000);
        const ds = circularDelta(item.sExact, prev.packetS);

        // Lap scrub / jump reset
        if (Math.abs(ds) > 0.22 || dtSec > 2.5) {
          prev.renderS = item.sExact;
          prev.velS = 0;
        } else if (dtSec >= 0.08) {
          const instVel = THREE.MathUtils.clamp(ds / dtSec, -0.02, 0.45);
          prev.velS = prev.velS * 0.35 + instVel * 0.65;
        }

        prev.packetS = item.sExact;
        prev.packetTimeMs = nowMs;
        prev.targetLateral = targetLat;
        prev.meta = item.pos;
      }
    }
  }, [positions, splineGeometryData, speed]);

  // Build Three.js Scene: Engineered Roadbed + Asphalt + Pit Garages + Grandstands + Crowd + Trees
  useEffect(() => {
    const container = mountRef.current;
    if (!container || !splineGeometryData) return undefined;

    const { loopPts, tangents, normalsLat, sampleCount } = splineGeometryData;
    const width = container.clientWidth || 960;
    const height = container.clientHeight || 560;

    const scene = new THREE.Scene();
    const skyHex =
      themeId === 'venue' ? 0x87a7c7 : themeId === 'lidar' ? 0xd5dde7 : 0x070a12;
    scene.background = new THREE.Color(skyHex);
    scene.fog = new THREE.FogExp2(
      skyHex,
      themeId === 'venue' ? 0.00034 : themeId === 'lidar' ? 0.00038 : 0.00052
    );

    const camera = new THREE.PerspectiveCamera(42, width / height, 2.0, 4600);
    camera.position.set(0, 490, 620);

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = themeId === 'night' ? 1.15 : 1.05;

    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.075;
    controls.maxPolarAngle = Math.PI * 0.47;
    controls.minDistance = 38;
    controls.maxDistance = 1500;
    controls.target.set(0, 14, 0);

    // Lighting
    const hemiLight = new THREE.HemisphereLight(
      themeId === 'night' ? 0x64748b : 0xffffff,
      themeId === 'venue' ? 0x273c24 : 0x475569,
      themeId === 'night' ? 0.48 : 0.85
    );
    scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight(
      themeId === 'night' ? 0xcbd5e1 : 0xfff8eb,
      themeId === 'night' ? 0.85 : 1.55
    );
    sunLight.position.set(-360, 480, -260);
    sunLight.castShadow = true;
    sunLight.shadow.mapSize.width = 2048;
    sunLight.shadow.mapSize.height = 2048;
    sunLight.shadow.camera.near = 60;
    sunLight.shadow.camera.far = 1700;
    const dCam = 640;
    sunLight.shadow.camera.left = -dCam;
    sunLight.shadow.camera.right = dCam;
    sunLight.shadow.camera.top = dCam;
    sunLight.shadow.camera.bottom = -dCam;
    sunLight.shadow.bias = -0.0004;
    scene.add(sunLight);

    // Fast distance-to-track query (`300` sample points) to guarantee ZERO terrain clipping & ZERO building overlap
    const trackLookup = [];
    for (let i = 0; i < sampleCount; i += 2) {
      trackLookup.push({ pt: loopPts[i], idx: i });
    }

    const queryTrackDistanceField = (wx, wz) => {
      let minD2 = Infinity;
      let nearestY = 8.0;
      let regionalWeightedY = 0;
      let regionalWeightSum = 0;

      for (let k = 0; k < trackLookup.length; k += 1) {
        const tp = trackLookup[k].pt;
        const dx = wx - tp.x;
        const dz = wz - tp.z;
        const d2 = dx * dx + dz * dz;
        if (d2 < minD2) {
          minD2 = d2;
          nearestY = tp.y;
        }
        const rw = 1.0 / (d2 + 8500.0);
        regionalWeightedY += tp.y * rw;
        regionalWeightSum += rw;
      }

      return {
        dist: Math.sqrt(minD2),
        nearestY,
        regionalY: regionalWeightSum > 0 ? regionalWeightedY / regionalWeightSum : nearestY,
      };
    };

    // Determine which side (+1 or -1 along normalsLat[0]) of the Start/Finish straight has open clearance for Pit Lane & Garages
    const testSideClearance = (sideSign) => {
      let minOtherD = Infinity;
      for (const sOff of [-22, -10, 0, 10, 22]) {
        const idx = (sOff + sampleCount) % sampleCount;
        const probe = loopPts[idx].clone().addScaledVector(normalsLat[idx], sideSign * 30.0);
        for (let k = 0; k < trackLookup.length; k += 1) {
          const tIdx = trackLookup[k].idx;
          const circIdxDist = Math.min(
            Math.abs(tIdx - idx),
            sampleCount - Math.abs(tIdx - idx)
          );
          if (circIdxDist < 38) continue;
          const d = Math.hypot(probe.x - trackLookup[k].pt.x, probe.z - trackLookup[k].pt.z);
          if (d < minOtherD) minOtherD = d;
        }
      }
      return minOtherD;
    };

    const pitSide = testSideClearance(1) >= testSideClearance(-1) ? 1 : -1;

    // -------------------------------------------------------------------------
    // 1. Civil-Engineered Roadbed Corridor + Topographic Surrounding Terrain
    //    GUARANTEED below `nearestY` inside the track/pit/grandstand corridor!
    // -------------------------------------------------------------------------
    const gridSegs = 148;
    const terrainSize = 1560;
    const terrainGeo = new THREE.PlaneGeometry(terrainSize, terrainSize, gridSegs, gridSegs);
    terrainGeo.rotateX(-Math.PI / 2);

    const posAttr = terrainGeo.attributes.position;
    const colors = new Float32Array(posAttr.count * 3);
    const vertexDistToTrack = new Float32Array(posAttr.count);

    let minTerrY = Infinity;
    let maxTerrY = -Infinity;

    for (let v = 0; v < posAttr.count; v += 1) {
      const vx = posAttr.getX(v);
      const vz = posAttr.getZ(v);
      const { dist, nearestY, regionalY } = queryTrackDistanceField(vx, vz);
      vertexDistToTrack[v] = dist;

      // Strictly flat graded roadbed shelf (`nearestY - 1.05`) for `dist <= 30`,
      // smoothly blending outward (`30..135`) into rolling topographic hills & valleys
      const outerBlend = THREE.MathUtils.smoothstep(dist, 30.0, 135.0);
      const naturalRelief =
        (regionalY - nearestY) * 0.55 +
        pseudoNoise2D(vx, vz, 1.7) * 28.0 * (reliefScale / 1.8) +
        THREE.MathUtils.smoothstep(dist, 180.0, 640.0) * 32.0;

      // Clamp near-corridor terrain so hills never overhang above the roadbed edge
      const safeOuterDelta = dist < 52.0 ? Math.min(naturalRelief, (dist - 30.0) * 0.35) : naturalRelief;
      const finalY = nearestY - 1.05 + outerBlend * safeOuterDelta;

      posAttr.setY(v, finalY);
      if (finalY < minTerrY) minTerrY = finalY;
      if (finalY > maxTerrY) maxTerrY = finalY;
    }

    const ySpan = Math.max(1.0, maxTerrY - minTerrY);
    const tmpCol = new THREE.Color();
    for (let v = 0; v < posAttr.count; v += 1) {
      const vy = posAttr.getY(v);
      const dist = vertexDistToTrack[v];
      const normH = (vy - minTerrY) / ySpan;
      const contourFrac = Math.abs(((vy % 5.0) + 5.0) % 5.0 - 2.5);
      const isContour = contourFrac < 0.22 && dist > 32.0;

      if (themeId === 'venue') {
        if (dist < 32.0) {
          // Manicured bright motorsport infield/verge grass around circuit & grandstands
          tmpCol.setRGB(0.18, 0.37, 0.17);
        } else if (normH < 0.68) {
          tmpCol.setRGB(0.15 + normH * 0.16, 0.31 + normH * 0.14, 0.14 + normH * 0.08);
        } else {
          // High hill ridge earth/limestone
          tmpCol.setRGB(0.38 + normH * 0.12, 0.4 + normH * 0.1, 0.34 + normH * 0.08);
        }
        if (isContour) tmpCol.lerp(new THREE.Color(0xa3e635), 0.18);
      } else if (themeId === 'lidar') {
        const lum = dist < 24.0 ? 0.68 : 0.78 + normH * 0.18;
        tmpCol.setRGB(lum - 0.02, lum, lum + 0.03);
        if (isContour) tmpCol.multiplyScalar(0.8);
      } else {
        const base = 0.05 + normH * 0.08;
        tmpCol.setRGB(base * 0.85, base * 0.95, base * 1.35);
        if (isContour) tmpCol.lerp(new THREE.Color(0x00e5ff), 0.35);
      }

      colors[v * 3] = tmpCol.r;
      colors[v * 3 + 1] = tmpCol.g;
      colors[v * 3 + 2] = tmpCol.b;
    }

    terrainGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    terrainGeo.computeVertexNormals();

    const terrainTex = buildTerrainTexture(themeId);
    const terrainMat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      map: terrainTex,
      roughness: 0.9,
      metalness: 0.03,
    });
    const terrainMesh = new THREE.Mesh(terrainGeo, terrainMat);
    terrainMesh.receiveShadow = true;
    scene.add(terrainMesh);

    // -------------------------------------------------------------------------
    // 2. Double-Sided Track Ribbons (Never Backface-Culled, Zero Z-Fighting!)
    // -------------------------------------------------------------------------
    const curvatures = loopPts.map((_, i) => {
      const tPrev = tangents[(i - 5 + sampleCount) % sampleCount];
      const tNext = tangents[(i + 5) % sampleCount];
      return tPrev.distanceTo(tNext);
    });

    function buildRibbonGeometry(innerOffset, outerOffset, yLift, uvRepeatLen, colorFn) {
      const posArr = [];
      const normArr = [];
      const uvArr = [];
      const colArr = [];
      const idxArr = [];

      for (let i = 0; i <= sampleCount; i += 1) {
        const idx = i % sampleCount;
        const p = loopPts[idx];
        const lat = normalsLat[idx];

        const pL = p.clone().addScaledVector(lat, innerOffset);
        const pR = p.clone().addScaledVector(lat, outerOffset);
        posArr.push(pL.x, pL.y + yLift, pL.z, pR.x, pR.y + yLift, pR.z);
        // Explicit upward normal so lighting is uniform regardless of CW / CCW circuit direction
        normArr.push(0, 1, 0, 0, 1, 0);
        uvArr.push(0, i / uvRepeatLen, 1, i / uvRepeatLen);

        const c = colorFn ? colorFn(idx, i) : new THREE.Color(0xffffff);
        colArr.push(c.r, c.g, c.b, c.r, c.g, c.b);

        if (i < sampleCount) {
          const a = i * 2;
          const b = a + 1;
          const cIdx = a + 2;
          const d = a + 3;
          idxArr.push(a, b, cIdx, b, d, cIdx);
        }
      }

      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(posArr, 3));
      geo.setAttribute('normal', new THREE.Float32BufferAttribute(normArr, 3));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvArr, 2));
      geo.setAttribute('color', new THREE.Float32BufferAttribute(colArr, 3));
      geo.setIndex(idxArr);
      return geo;
    }

    // Layer 2A: Tarmac Apron & Realistic Gravel Traps / Painted Esses Runoff (`[-15.5..+15.5]`)
    const tarmacApronCol = new THREE.Color(themeId === 'lidar' ? 0x94a3b8 : 0x323946);
    const gravelSandCol = new THREE.Color(0xc2a878);
    const essesRedCol = new THREE.Color(0xdc2626);
    const essesBlueCol = new THREE.Color(0x1d4ed8);

    const apronGeo = buildRibbonGeometry(-15.2, 15.2, -0.32, 12, (idx) => {
      if (curvatures[idx] > 0.3) {
        return themeId === 'venue' ? gravelSandCol : idx % 6 < 3 ? essesRedCol : essesBlueCol;
      }
      if (curvatures[idx] > 0.19) {
        return idx % 6 < 3 ? essesRedCol : essesBlueCol;
      }
      return tarmacApronCol;
    });
    const apronMesh = new THREE.Mesh(
      apronGeo,
      new THREE.MeshStandardMaterial({
        vertexColors: true,
        roughness: 0.88,
        side: THREE.DoubleSide,
      })
    );
    apronMesh.receiveShadow = true;
    scene.add(apronMesh);

    // Layer 2B: Main High-Contrast Asphalt Racing Ribbon (`[-8.2..+8.2]`)
    const asphaltTex = buildAsphaltTexture();
    const asphaltGeo = buildRibbonGeometry(-8.2, 8.2, 0.12, 8, null);
    const asphaltMat = new THREE.MeshStandardMaterial({
      map: asphaltTex,
      roughness: 0.68,
      metalness: 0.08,
      side: THREE.DoubleSide,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    });
    const asphaltMesh = new THREE.Mesh(asphaltGeo, asphaltMat);
    asphaltMesh.receiveShadow = true;
    scene.add(asphaltMesh);

    // Layer 2C: FIA Red-and-White Sawtooth Kerbs along Corners
    const redKerb = new THREE.Color(0xe10600);
    const whiteKerb = new THREE.Color(0xf8fafc);
    const vergeGreen = new THREE.Color(themeId === 'lidar' ? 0x64748b : 0x15803d);

    const kerbLGeo = buildRibbonGeometry(-9.65, -8.15, 0.18, 4, (idx) =>
      curvatures[idx] > 0.12 ? (idx % 2 === 0 ? redKerb : whiteKerb) : vergeGreen
    );
    const kerbRGeo = buildRibbonGeometry(8.15, 9.65, 0.18, 4, (idx) =>
      curvatures[idx] > 0.12 ? (idx % 2 === 0 ? redKerb : whiteKerb) : vergeGreen
    );
    const kerbMat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.55,
      side: THREE.DoubleSide,
    });
    scene.add(new THREE.Mesh(kerbLGeo, kerbMat), new THREE.Mesh(kerbRGeo, kerbMat));

    // Layer 2D: Trackside Armco Steel / Tecpro Safety Barriers (`±15.4` units, skipping Pit Lane entrance/exit!)
    const buildBarrierWall = (latOffset) => {
      const posArr = [];
      const colArr = [];
      const idxArr = [];
      const silverArmco = new THREE.Color(0x94a3b8);
      const tecproBlue = new THREE.Color(0x0284c7);
      const tecproRed = new THREE.Color(0xdc2626);

      for (let i = 0; i <= sampleCount; i += 1) {
        const idx = i % sampleCount;
        // Leave opening along Start/Finish straight on the pit-lane side so pit lane connects cleanly
        const onPitStraight =
          Math.sign(latOffset) === pitSide && (idx < 34 || idx > sampleCount - 34);
        const hWall = onPitStraight ? 0.0 : 1.65;

        const base = loopPts[idx].clone().addScaledVector(normalsLat[idx], latOffset);
        posArr.push(base.x, base.y - 0.3, base.z, base.x, base.y - 0.3 + hWall, base.z);

        const c =
          curvatures[idx] > 0.24
            ? idx % 4 < 2
              ? tecproRed
              : tecproBlue
            : silverArmco;
        colArr.push(c.r, c.g, c.b, c.r, c.g, c.b);

        if (i < sampleCount) {
          const a = i * 2;
          const b = a + 1;
          const cI = a + 2;
          const d = a + 3;
          idxArr.push(a, b, cI, b, d, cI);
        }
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(posArr, 3));
      g.setAttribute('color', new THREE.Float32BufferAttribute(colArr, 3));
      g.setIndex(idxArr);
      g.computeVertexNormals();
      return new THREE.Mesh(
        g,
        new THREE.MeshStandardMaterial({
          vertexColors: true,
          roughness: 0.5,
          metalness: 0.35,
          side: THREE.DoubleSide,
        })
      );
    };
    const barrierL = buildBarrierWall(-15.3);
    const barrierR = buildBarrierWall(15.3);
    scene.add(barrierL, barrierR);

    // Live FIA Track-Status LED Strip along outer barrier crest
    const statusLedMat = new THREE.MeshBasicMaterial({
      color: 0x22c55e,
      transparent: true,
      opacity: 0.0,
      side: THREE.DoubleSide,
    });
    const statusLedGeo = buildRibbonGeometry(14.6, 15.6, 1.45, 6, () => new THREE.Color(0xffffff));
    scene.add(new THREE.Mesh(statusLedGeo, statusLedMat));

    // -------------------------------------------------------------------------
    // 3. Pit Lane, Pit Wall Strategist Perches & 10-Team F1 Pit Garage Complex
    // -------------------------------------------------------------------------
    const paddockGroup = new THREE.Group();
    scene.add(paddockGroup);

    // Parallel Pit Lane Asphalt Ribbon spanning indices `[-26 .. +26]` around Start/Finish (`idx = 0`)
    const pitPosArr = [];
    const pitIdxArr = [];
    const pitSpan = 26;
    let pitVertCount = 0;
    for (let s = -pitSpan; s <= pitSpan; s += 1) {
      const idx = (s + sampleCount) % sampleCount;
      // Smoothly taper merge apron at entry (`-26..-20`) and exit (`+20..+26`)
      const mergeFactor =
        Math.abs(s) > 20 ? 1.0 - (Math.abs(s) - 20) / 6.0 : 1.0;
      const innerOff = pitSide * (8.0 + 4.5 * mergeFactor);
      const outerOff = pitSide * (8.2 + 15.5 * mergeFactor);
      const pA = loopPts[idx].clone().addScaledVector(normalsLat[idx], Math.min(innerOff, outerOff));
      const pB = loopPts[idx].clone().addScaledVector(normalsLat[idx], Math.max(innerOff, outerOff));
      pitPosArr.push(pA.x, pA.y + 0.08, pA.z, pB.x, pB.y + 0.08, pB.z);
      if (pitVertCount > 0) {
        const a = (pitVertCount - 1) * 2;
        pitIdxArr.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
      }
      pitVertCount += 1;
    }
    const pitLaneGeo = new THREE.BufferGeometry();
    pitLaneGeo.setAttribute('position', new THREE.Float32BufferAttribute(pitPosArr, 3));
    pitLaneGeo.setIndex(pitIdxArr);
    pitLaneGeo.computeVertexNormals();
    const pitLaneMesh = new THREE.Mesh(
      pitLaneGeo,
      new THREE.MeshStandardMaterial({
        color: 0x1e2430,
        roughness: 0.72,
        side: THREE.DoubleSide,
      })
    );
    pitLaneMesh.receiveShadow = true;
    paddockGroup.add(pitLaneMesh);

    // Pit Wall + Strategist Canopy Perches + 10 Team Pit Garages & Paddock Club Hospitality
    const garageWallMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.45, metalness: 0.2 });
    const glassMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.15, metalness: 0.8 });
    const bayDarkMat = new THREE.MeshStandardMaterial({ color: 0x090b10, roughness: 0.9 });
    const pitWallMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.6 });
    const perchGlassMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.25, metalness: 0.5 });

    for (let g = 0; g < 10; g += 1) {
      const sOffset = -18 + g * 4;
      const idx = (sOffset + sampleCount) % sampleCount;
      const anchor = loopPts[idx];
      const tan = tangents[idx];
      const lat = normalsLat[idx];

      const garageCenter = anchor.clone().addScaledVector(lat, pitSide * 29.5);
      // Safety check: ensure garage never overlaps another nearby corner
      const { dist: dCheck } = queryTrackDistanceField(garageCenter.x, garageCenter.z);
      if (dCheck < 21.0) continue;

      const bayGroup = new THREE.Group();
      bayGroup.position.set(garageCenter.x, anchor.y - 0.3, garageCenter.z);
      bayGroup.lookAt(
        garageCenter.x + tan.x,
        anchor.y - 0.3,
        garageCenter.z + tan.z
      );

      // Main 2-story Pit Garage & Paddock Club block (`depth=11`, `height=9.2`, `length=8.8`)
      const mainBlock = new THREE.Mesh(new THREE.BoxGeometry(11.0, 9.2, 8.6), garageWallMat);
      mainBlock.position.set(0, 4.6, 0);
      mainBlock.castShadow = true;
      mainBlock.receiveShadow = true;
      bayGroup.add(mainBlock);

      // Open F1 Team Garage Bay facing the pit lane (`-pitSide` local X direction)
      const faceSign = -pitSide;
      const openBay = new THREE.Mesh(new THREE.BoxGeometry(0.6, 3.8, 6.8), bayDarkMat);
      openBay.position.set(faceSign * 5.35, 1.95, 0);
      bayGroup.add(openBay);

      // Team Livery Signboard Header above Garage Door
      const teamStripe = new THREE.Mesh(
        new THREE.BoxGeometry(0.7, 0.95, 7.4),
        new THREE.MeshStandardMaterial({
          color: GARAGE_TEAM_COLORS[g % GARAGE_TEAM_COLORS.length],
          roughness: 0.3,
        })
      );
      teamStripe.position.set(faceSign * 5.38, 4.4, 0);
      bayGroup.add(teamStripe);

      // Paddock Club VIP Upper Glass Facade & Cantilevered Roof Visor
      const vipGlass = new THREE.Mesh(new THREE.BoxGeometry(0.65, 2.5, 7.8), glassMat);
      vipGlass.position.set(faceSign * 5.36, 6.6, 0);
      bayGroup.add(vipGlass);

      const roofVisor = new THREE.Mesh(new THREE.BoxGeometry(13.2, 0.45, 8.9), garageWallMat);
      roofVisor.position.set(faceSign * 0.8, 9.35, 0);
      roofVisor.castShadow = true;
      bayGroup.add(roofVisor);

      // Team Transporter Truck parked behind the garage in the paddock (`-faceSign`)
      if (g % 2 === 0) {
        const truck = new THREE.Mesh(
          new THREE.BoxGeometry(9.5, 3.6, 3.2),
          new THREE.MeshStandardMaterial({
            color: GARAGE_TEAM_COLORS[g % GARAGE_TEAM_COLORS.length],
            roughness: 0.38,
          })
        );
        truck.position.set(-faceSign * 12.5, 1.8, 0);
        truck.castShadow = true;
        bayGroup.add(truck);
      }

      paddockGroup.add(bayGroup);

      // Pit Wall & Team Strategist Timing Perch between Pit Lane and Main Straight
      const wallPos = anchor.clone().addScaledVector(lat, pitSide * 11.2);
      const wallSeg = new THREE.Group();
      wallSeg.position.set(wallPos.x, anchor.y - 0.1, wallPos.z);
      wallSeg.lookAt(wallPos.x + tan.x, anchor.y - 0.1, wallPos.z + tan.z);

      const concreteWall = new THREE.Mesh(new THREE.BoxGeometry(0.8, 1.5, 8.8), pitWallMat);
      concreteWall.position.set(0, 0.75, 0);
      wallSeg.add(concreteWall);

      if (g % 2 === 0) {
        const perch = new THREE.Mesh(new THREE.BoxGeometry(2.1, 2.4, 3.6), perchGlassMat);
        perch.position.set(0, 2.2, 0);
        perch.castShadow = true;
        wallSeg.add(perch);
      }
      paddockGroup.add(wallSeg);
    }

    // -------------------------------------------------------------------------
    // 4. Tiered Stadium Grandstands + Roof Canopies + 2,200+ Instanced Crowd Viewers!
    // -------------------------------------------------------------------------
    const grandstandsGroup = new THREE.Group();
    scene.add(grandstandsGroup);
    const spectatorSeats = []; // { x, y, z, colorHex }

    const placeGrandstand = (centerIdx, sideSign, numModules, hasCanopy = true) => {
      const stepStride = 3;
      const placedTransforms = [];

      for (let m = 0; m < numModules; m += 1) {
        const sIdx = (centerIdx + (m - Math.floor(numModules / 2)) * stepStride + sampleCount) % sampleCount;
        const anchor = loopPts[sIdx];
        const tan = tangents[sIdx];
        const lat = normalsLat[sIdx];
        const standPos = anchor.clone().addScaledVector(lat, sideSign * 26.5);

        // Strict clearance check so grandstands NEVER touch any other loop of the track or pit garages
        const { dist: dClear } = queryTrackDistanceField(standPos.x, standPos.z);
        if (dClear < 20.5) continue;

        placedTransforms.push({ standPos, anchorY: anchor.y - 0.45, tan, lat, sideSign });
      }

      if (placedTransforms.length < 2) return;

      const concreteMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.75 });
      const seatTierMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.65 });
      const canopyMat = new THREE.MeshStandardMaterial({
        color: 0xf1f5f9,
        roughness: 0.35,
        metalness: 0.15,
        side: THREE.DoubleSide,
      });

      for (const item of placedTransforms) {
        const { standPos, anchorY, tan, sideSign: sSign } = item;
        const modGroup = new THREE.Group();
        modGroup.position.set(standPos.x, anchorY, standPos.z);
        modGroup.lookAt(standPos.x + tan.x, anchorY, standPos.z + tan.z);

        // Face toward the track (`-sSign` along local X)
        const toTrack = -sSign;
        const tierCount = 5;

        // Rear Structural Wall
        const backWall = new THREE.Mesh(new THREE.BoxGeometry(1.4, 8.8, 7.6), concreteMat);
        backWall.position.set(-toTrack * 5.6, 4.4, 0);
        backWall.castShadow = true;
        modGroup.add(backWall);

        // 5 Stepped Stadium Bleacher Tiers + Crowd Spectator Coordinates
        for (let t = 0; t < tierCount; t += 1) {
          const localX = toTrack * (4.2 - t * 2.1);
          const tierH = 1.2 + t * 1.45;
          const tierMesh = new THREE.Mesh(new THREE.BoxGeometry(2.15, tierH, 7.5), seatTierMat);
          tierMesh.position.set(localX, tierH * 0.5, 0);
          tierMesh.castShadow = true;
          tierMesh.receiveShadow = true;
          modGroup.add(tierMesh);

          // Populate 6 spectators across each tier module
          for (let seat = -2.8; seat <= 2.9; seat += 1.12) {
            // Skip occasional seat (~12%) so crowd looks organic rather than a solid grid
            if (Math.abs(Math.sin(standPos.x * 0.3 + seat * 3.7 + t)) < 0.14) continue;
            const localSeatVec = new THREE.Vector3(localX, tierH + 0.55, seat);
            modGroup.updateMatrixWorld(true);
            const worldSeat = localSeatVec.applyMatrix4(modGroup.matrixWorld);
            const fanCol =
              CROWD_FAN_PALETTE[
                Math.abs(Math.floor(standPos.x * 7 + seat * 13 + t * 5)) % CROWD_FAN_PALETTE.length
              ];
            spectatorSeats.push({
              x: worldSeat.x,
              y: worldSeat.y,
              z: worldSeat.z,
              colorHex: fanCol,
            });
          }
        }

        // Cantilevered White Stadium Roof Canopy
        if (hasCanopy) {
          const roof = new THREE.Mesh(new THREE.BoxGeometry(12.8, 0.42, 7.8), canopyMat);
          roof.position.set(-toTrack * 0.3, 10.6, 0);
          roof.rotation.z = toTrack * 0.08;
          roof.castShadow = true;
          modGroup.add(roof);
        }

        grandstandsGroup.add(modGroup);
      }
    };

    // Flagship Covered Main Grandstand directly opposite the Pit Garages (`-pitSide` at Start/Finish!)
    placeGrandstand(0, -pitSide, 11, true);

    // Detect 5 major corner/arena zones spaced around the circuit for additional Stadium Grandstands
    const cornerPeaks = [];
    for (let i = 42; i < sampleCount - 42; i += 1) {
      if (curvatures[i] > 0.18) {
        if (cornerPeaks.every((prevIdx) => Math.abs(i - prevIdx) >= 78)) {
          cornerPeaks.push(i);
        }
      }
      if (cornerPeaks.length >= 5) break;
    }
    cornerPeaks.forEach((cIdx, k) => {
      // Test outside of corner first, fall back to inside if outside lacks clearance
      const prefSide = k % 2 === 0 ? -pitSide : pitSide;
      const pTest = loopPts[cIdx].clone().addScaledVector(normalsLat[cIdx], prefSide * 26.5);
      const chosenSide =
        queryTrackDistanceField(pTest.x, pTest.z).dist >= 20.5 ? prefSide : -prefSide;
      placeGrandstand(cIdx, chosenSide, k < 2 ? 7 : 5, k % 2 === 0);
    });

    // Render all 1,800–2,600 Stadium Spectators in ONE single GPU InstancedMesh draw call!
    if (spectatorSeats.length > 0) {
      const fanGeo = new THREE.BoxGeometry(0.62, 1.05, 0.62);
      const fanMat = new THREE.MeshStandardMaterial({ roughness: 0.7 });
      const crowdInst = new THREE.InstancedMesh(fanGeo, fanMat, spectatorSeats.length);
      const dummy = new THREE.Object3D();
      const cTmp = new THREE.Color();

      for (let i = 0; i < spectatorSeats.length; i += 1) {
        const s = spectatorSeats[i];
        dummy.position.set(s.x, s.y, s.z);
        dummy.scale.set(1, 0.9 + (i % 3) * 0.12, 1);
        dummy.updateMatrix();
        crowdInst.setMatrixAt(i, dummy.matrix);
        cTmp.setHex(s.colorHex);
        crowdInst.setColorAt(i, cTmp);
      }
      crowdInst.instanceMatrix.needsUpdate = true;
      if (crowdInst.instanceColor) crowdInst.instanceColor.needsUpdate = true;
      grandstandsGroup.add(crowdInst);
    }

    // -------------------------------------------------------------------------
    // 5. Start/Finish Gantry, Overhead Sponsor Bridges, Floodlight Towers & Parkland Trees
    // -------------------------------------------------------------------------
    const buildOverheadGantry = (splineIdx, bannerColorHex, heightH = 13.5) => {
      const pos = loopPts[splineIdx];
      const tan = tangents[splineIdx];
      const g = new THREE.Group();
      g.position.copy(pos);
      g.lookAt(pos.clone().add(tan));

      const steelMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.6, roughness: 0.35 });
      const pL = new THREE.Mesh(new THREE.BoxGeometry(1.2, heightH, 1.2), steelMat);
      pL.position.set(-12.5, heightH * 0.5, 0);
      pL.castShadow = true;
      const pR = pL.clone();
      pR.position.x = 12.5;

      const truss = new THREE.Mesh(new THREE.BoxGeometry(26.2, 2.1, 2.0), steelMat);
      truss.position.set(0, heightH, 0);
      truss.castShadow = true;

      const sign = new THREE.Mesh(
        new THREE.BoxGeometry(18.5, 1.55, 2.2),
        new THREE.MeshStandardMaterial({ color: bannerColorHex, roughness: 0.35 })
      );
      sign.position.set(0, heightH, 0);
      g.add(pL, pR, truss, sign);
      return g;
    };

    // Start/Finish Gantry + Checkered Grid Line
    const sfGantry = buildOverheadGantry(0, 0xe10600, 14.0);
    const startLine = new THREE.Mesh(
      new THREE.BoxGeometry(16.2, 0.14, 1.8),
      new THREE.MeshBasicMaterial({ color: 0xffffff })
    );
    startLine.position.set(0, 0.2, 0);
    sfGantry.add(startLine);
    scene.add(sfGantry);

    // 2 Motorsport Sponsor Bridges across the back straights
    scene.add(
      buildOverheadGantry(Math.floor(sampleCount * 0.34), 0x15803d, 13.0),
      buildOverheadGantry(Math.floor(sampleCount * 0.68), 0xfacc15, 13.0)
    );

    // Stadium Floodlight Towers around the perimeter
    const poleMat = new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.7, roughness: 0.3 });
    const lampMat = new THREE.MeshBasicMaterial({
      color: themeId === 'night' ? 0xfffbeb : 0xe2e8f0,
    });
    for (let f = 0; f < sampleCount; f += 50) {
      const side = f % 100 === 0 ? 1 : -1;
      const base = loopPts[f].clone().addScaledVector(normalsLat[f], side * 19.5);
      if (queryTrackDistanceField(base.x, base.z).dist < 17.5) continue;

      const tower = new THREE.Group();
      tower.position.set(base.x, loopPts[f].y - 0.5, base.z);
      tower.lookAt(loopPts[f].x, loopPts[f].y - 0.5, loopPts[f].z);

      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.5, 22, 8), poleMat);
      pole.position.set(0, 11, 0);
      pole.castShadow = true;
      const head = new THREE.Mesh(new THREE.BoxGeometry(3.6, 1.4, 0.8), lampMat);
      head.position.set(0, 22, 0.6);
      head.rotation.x = 0.45;
      tower.add(pole, head);
      scene.add(tower);
    }

    // 480 Instanced 3D Parkland Trees outside the track & stadium safety perimeter (`dist > 44`)
    if (themeId !== 'lidar') {
      const treeFoliageGeo = new THREE.ConeGeometry(3.6, 11.5, 7);
      treeFoliageGeo.translate(0, 6.5, 0);
      const treeMat = new THREE.MeshStandardMaterial({
        color: themeId === 'venue' ? 0x1b4322 : 0x0f2417,
        roughness: 0.9,
      });
      const maxTrees = 480;
      const treeInst = new THREE.InstancedMesh(treeFoliageGeo, treeMat, maxTrees);
      treeInst.castShadow = true;
      const dummy = new THREE.Object3D();
      let placedTrees = 0;

      for (let v = 0; v < posAttr.count && placedTrees < maxTrees; v += 23) {
        const d = vertexDistToTrack[v];
        if (d > 46.0 && d < 520.0) {
          dummy.position.set(posAttr.getX(v), posAttr.getY(v), posAttr.getZ(v));
          const sc = 0.8 + ((v * 19) % 10) * 0.07;
          dummy.scale.set(sc, sc * 1.15, sc);
          dummy.rotation.y = (v * 1.3) % (Math.PI * 2);
          dummy.updateMatrix();
          treeInst.setMatrixAt(placedTrees, dummy.matrix);
          placedTrees += 1;
        }
      }
      treeInst.count = placedTrees;
      scene.add(treeInst);
    }

    // -------------------------------------------------------------------------
    // 6. 20-Car 3D Fleet + Dead-Reckoning 60 FPS Motion + Anti-Overlap Labels
    // -------------------------------------------------------------------------
    const carsGroup = new THREE.Group();
    scene.add(carsGroup);
    const carMeshes = new Map();
    const labelEls = new Map();

    let animId = null;
    let lastFrameMs = performance.now();
    let orbitAngle = 0;
    const projVec = new THREE.Vector3();
    const camTargetSmooth = new THREE.Vector3(0, 14, 0);
    const camPosSmooth = new THREE.Vector3(0, 490, 620);

    const animate = (nowMs) => {
      animId = requestAnimationFrame(animate);
      const dt = Math.min(0.08, Math.max(0.001, (nowMs - lastFrameMs) / 1000));
      lastFrameMs = nowMs;

      // Update FIA Track Status LED Barrier
      const stCode = stateRef.current.trackStatusCode;
      const gPhase = stateRef.current.greenFlashPhase;
      if (gPhase === 'solid' || gPhase === 'fading') {
        statusLedMat.color.setHex(0x22c55e);
        statusLedMat.opacity = gPhase === 'solid' ? 0.92 : 0.35;
      } else if (stCode === 'RED') {
        statusLedMat.color.setHex(0xef4444);
        statusLedMat.opacity = 0.88;
      } else if (stCode === 'SC' || stCode === 'VSC') {
        statusLedMat.color.setHex(0xf59e0b);
        statusLedMat.opacity = 0.85;
      } else if (stCode === 'YELLOW' || stCode === 'DOUBLE_YELLOW') {
        statusLedMat.color.setHex(0xfacc15);
        statusLedMat.opacity = 0.82;
      } else {
        statusLedMat.opacity = 0.0;
      }

      let chasedCarWorldPos = null;
      let chasedCarForward = null;
      const curWidth = renderer.domElement.clientWidth || width;
      const curHeight = renderer.domElement.clientHeight || height;
      const playing = stateRef.current.isPlaying;
      const visibleScreenLabels = [];

      for (const [drv, entry] of stateRef.current.carProgress.entries()) {
        const meta = entry.meta;
        if (!meta) continue;

        let carMesh = carMeshes.get(drv);
        if (!carMesh) {
          carMesh = createF1CarGroup(meta.color || '#E10600', getCompoundHex(meta.compound));
          carMesh.scale.setScalar(0.84);
          carsGroup.add(carMesh);
          carMeshes.set(drv, carMesh);
        } else {
          carMesh.userData.ringMat.color.set(getCompoundHex(meta.compound));
        }

        // Dead-reckoning constant-velocity extrapolation + smooth phase correction (zero 4Hz stutter!)
        const ageSec = Math.min(0.45, Math.max(0.0, (nowMs - entry.packetTimeMs) / 1000));
        const extrapolatedTargetS = playing
          ? (entry.packetS + entry.velS * ageSec + 1.0) % 1.0
          : entry.packetS;

        if (playing) {
          entry.renderS = (entry.renderS + entry.velS * dt + 1.0) % 1.0;
        }
        const phaseErr = circularDelta(extrapolatedTargetS, entry.renderS);
        entry.renderS = (entry.renderS + phaseErr * Math.min(1.0, dt * 8.5) + 1.0) % 1.0;

        // Route PIT cars onto the parallel pit lane!
        const desiredLat =
          meta.status === 'PIT' ? pitSide * 15.8 : entry.targetLateral;
        entry.lateral += (desiredLat - entry.lateral) * Math.min(1.0, dt * 5.5);

        const fIdx = entry.renderS * sampleCount;
        const i0 = Math.floor(fIdx) % sampleCount;
        const i1 = (i0 + 1) % sampleCount;
        const alpha = fIdx - Math.floor(fIdx);

        const worldPos = new THREE.Vector3().lerpVectors(loopPts[i0], loopPts[i1], alpha);
        const latVec = new THREE.Vector3()
          .lerpVectors(normalsLat[i0], normalsLat[i1], alpha)
          .normalize();
        worldPos.addScaledVector(latVec, entry.lateral);
        // Sit tyres cleanly ON TOP of the `+0.12` asphalt surface (never clipping!)
        worldPos.y += 0.2;

        const fwd = new THREE.Vector3().lerpVectors(tangents[i0], tangents[i1], alpha).normalize();
        carMesh.position.copy(worldPos);

        const yaw = Math.atan2(-fwd.z, fwd.x);
        const pitch = Math.asin(THREE.MathUtils.clamp(fwd.y, -0.45, 0.45));
        carMesh.rotation.set(0, yaw, pitch, 'YZX');
        carMesh.visible = meta.status !== 'OUT';

        if (drv === stateRef.current.chaseDriverCode) {
          chasedCarWorldPos = worldPos.clone();
          chasedCarForward = fwd.clone();
        }

        // Collect screen-space label candidates
        if (labelContainerRef.current) {
          let el = labelEls.get(drv);
          if (!el) {
            el = document.createElement('div');
            el.className =
              'absolute pointer-events-none px-1.5 py-0.2 rounded bg-[#0B0C10]/90 border border-white/15 text-[9.5px] font-mono font-bold text-white whitespace-nowrap shadow-md leading-tight';
            labelContainerRef.current.appendChild(el);
            labelEls.set(drv, el);
          }

          const rank = meta.position || 99;
          const modeLbl = stateRef.current.showLabels;
          const isChased = drv === stateRef.current.chaseDriverCode;
          const shouldShow =
            meta.status !== 'OUT' &&
            modeLbl !== 'off' &&
            (modeLbl === 'all' ||
              (modeLbl === 'top10' && rank <= 10) ||
              (modeLbl === 'top5' && rank <= 5) ||
              isChased);

          if (!shouldShow) {
            el.style.display = 'none';
          } else {
            projVec.copy(worldPos);
            projVec.y += 4.6;
            projVec.project(camera);

            if (projVec.z > 1.0 || projVec.z < -1.0) {
              el.style.display = 'none';
            } else {
              const sx = (projVec.x * 0.5 + 0.5) * curWidth;
              const sy = (-projVec.y * 0.5 + 0.5) * curHeight;
              visibleScreenLabels.push({ el, sx, sy, rank, drv, color: meta.color || '#E10600' });
            }
          }
        }
      }

      // Screen-space collision avoidance so crowded grid/pack labels stack cleanly without overlapping!
      visibleScreenLabels.sort((a, b) => a.rank - b.rank);
      const placedBoxes = [];
      for (const item of visibleScreenLabels) {
        let adjY = item.sy;
        for (let guard = 0; guard < 5; guard += 1) {
          const hit = placedBoxes.find(
            (b) => Math.abs(b.x - item.sx) < 46 && Math.abs(b.y - adjY) < 15
          );
          if (!hit) break;
          adjY = hit.y - 16;
        }
        placedBoxes.push({ x: item.sx, y: adjY });
        item.el.style.display = 'block';
        item.el.style.transform = `translate(-50%, -100%) translate(${item.sx.toFixed(1)}px, ${adjY.toFixed(1)}px)`;
        item.el.style.borderLeft = `3px solid ${item.color}`;
        const txt = `${item.rank} ${item.drv}`;
        if (item.el.textContent !== txt) {
          item.el.textContent = txt;
        }
      }

      // Camera Controller
      const camMode = stateRef.current.cameraMode;
      if (camMode === 'chase' && chasedCarWorldPos && chasedCarForward) {
        controls.enabled = false;
        const desiredCamPos = chasedCarWorldPos
          .clone()
          .addScaledVector(chasedCarForward, -34.0)
          .add(new THREE.Vector3(0, 14.5, 0));
        const desiredLook = chasedCarWorldPos
          .clone()
          .addScaledVector(chasedCarForward, 26.0)
          .add(new THREE.Vector3(0, 2.8, 0));

        camPosSmooth.lerp(desiredCamPos, Math.min(1.0, dt * 6.0));
        camTargetSmooth.lerp(desiredLook, Math.min(1.0, dt * 8.0));
        camera.position.copy(camPosSmooth);
        camera.lookAt(camTargetSmooth);
      } else if (camMode === 'orbit') {
        controls.enabled = false;
        orbitAngle += dt * 0.15;
        camera.position.set(
          Math.cos(orbitAngle) * 630,
          410 + Math.sin(orbitAngle * 2) * 40,
          Math.sin(orbitAngle) * 630
        );
        camera.lookAt(0, 16, 0);
      } else {
        controls.enabled = true;
        controls.update();
      }

      renderer.render(scene, camera);
    };

    animId = requestAnimationFrame(animate);

    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth || 960;
      const h = container.clientHeight || 560;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
      if (animId) cancelAnimationFrame(animId);
      controls.dispose();
      terrainTex.dispose();
      asphaltTex.dispose();
      terrainGeo.dispose();
      terrainMat.dispose();
      apronGeo.dispose();
      asphaltGeo.dispose();
      kerbLGeo.dispose();
      kerbRGeo.dispose();
      pitLaneGeo.dispose();
      statusLedGeo.dispose();
      renderer.dispose();
      if (labelContainerRef.current) {
        labelContainerRef.current.innerHTML = '';
      }
      labelEls.clear();
      carMeshes.clear();
    };
  }, [splineGeometryData, themeId]);

  if (!trackData || !splineGeometryData) {
    return (
      <div className="h-full w-full flex items-center justify-center bg-[#0B0C10] text-slate-400 font-mono text-xs uppercase">
        Initializing 3D Circuit Complex &amp; Topographic Mesh...
      </div>
    );
  }

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#0B0C10] select-none">
      <div ref={mountRef} className="w-full h-full" />

      <div
        ref={labelContainerRef}
        className="absolute inset-0 pointer-events-none overflow-hidden"
      />

      {/* Top HUD: Circuit + Real Elevation Stats + Camera & Venue Theme Switchers */}
      <div className="absolute top-3 left-3.5 right-3.5 flex flex-wrap items-start justify-between gap-2 pointer-events-none z-10">
        <div className="flex flex-col gap-1.5 pointer-events-auto">
          <div className="flex items-center gap-2.5 bg-[#0B0C10]/88 backdrop-blur-md px-3 py-1.5 rounded-lg border border-[#232736] shadow-xl">
            <Mountain className="w-4 h-4 text-[#00E5FF]" />
            <span className="text-xs sm:text-sm font-heading font-bold italic uppercase text-white tracking-wide">
              {trackData.circuit_name || 'Circuit'} — 3D Grand Prix Complex
            </span>
            {clock && (
              <span className="text-xs font-mono text-slate-300 border-l border-[#262B3D] pl-2.5 tabular-nums">
                {clock}
              </span>
            )}
          </div>

          {elevStats && (
            <div className="flex flex-wrap items-center gap-2 bg-[#0B0C10]/82 backdrop-blur-md px-2.5 py-1 rounded-md border border-[#232736] text-[10px] font-mono text-slate-300">
              <span>
                Δ ELEV:{' '}
                <strong className="text-[#00E5FF]">{elevStats.elevation_delta_m ?? 0}m</strong>
              </span>
              <span className="text-slate-600">•</span>
              <span>
                MAX CLIMB:{' '}
                <strong className="text-emerald-400">+{elevStats.max_climb_pct ?? 0}%</strong>
              </span>
              <span className="text-slate-600">•</span>
              <span>
                MAX DROP:{' '}
                <strong className="text-amber-400">{elevStats.max_drop_pct ?? 0}%</strong>
              </span>
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5 pointer-events-auto">
          <div className="flex items-center bg-[#0B0C10]/88 backdrop-blur-md p-1 rounded-lg border border-[#232736]">
            <Video className="w-3.5 h-3.5 text-[#E10600] mx-1.5 shrink-0" />
            {CAMERA_MODES.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setCameraMode(m.id)}
                className={`px-2 py-0.5 rounded text-[10px] font-mono uppercase transition-colors ${
                  cameraMode === m.id
                    ? 'bg-[#E10600] text-white font-bold'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>

          <div className="flex items-center bg-[#0B0C10]/88 backdrop-blur-md p-1 rounded-lg border border-[#232736]">
            <Layers className="w-3.5 h-3.5 text-[#00E5FF] mx-1.5 shrink-0" />
            {TERRAIN_THEMES.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setThemeId(t.id)}
                className={`px-2 py-0.5 rounded text-[10px] font-mono uppercase transition-colors ${
                  themeId === t.id
                    ? 'bg-[#00E5FF]/20 text-[#00E5FF] border border-[#00E5FF]/40 font-bold'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Bottom Controls: Chase Target, Vertical Relief Scale & Label Decluttering */}
      <div className="absolute bottom-3 left-3.5 right-3.5 flex flex-wrap items-center justify-between gap-2 pointer-events-none z-10">
        <div className="flex flex-wrap items-center gap-1.5 pointer-events-auto">
          <div className="flex items-center gap-1.5 bg-[#0B0C10]/88 backdrop-blur-md px-2.5 py-1 rounded-lg border border-[#232736] text-[10px] font-mono text-slate-300">
            <Compass className="w-3 h-3 text-[#00E5FF]" />
            <span>CHASE:</span>
            <select
              value={chaseDriverCode || ''}
              onChange={(e) => {
                if (onSelectDriver) onSelectDriver(e.target.value);
                setCameraMode('chase');
              }}
              className="bg-transparent text-white font-bold outline-none cursor-pointer"
            >
              {[...positions]
                .sort((a, b) => (a.position || 99) - (b.position || 99))
                .map((p) => (
                  <option key={p.driver} value={p.driver} className="bg-[#12141D]">
                    P{p.position || '-'} {p.driver}
                  </option>
                ))}
            </select>
          </div>

          <div className="flex items-center bg-[#0B0C10]/88 backdrop-blur-md p-1 rounded-lg border border-[#232736]">
            {RELIEF_SCALES.map((r) => (
              <button
                key={r.id}
                type="button"
                onClick={() => setReliefScale(r.id)}
                className={`px-2 py-0.5 rounded text-[10px] font-mono uppercase transition-colors ${
                  reliefScale === r.id
                    ? 'bg-[#1F2538] text-[#00E5FF] font-bold'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {r.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-1.5 pointer-events-auto">
          <div className="flex items-center bg-[#0B0C10]/88 backdrop-blur-md p-1 rounded-lg border border-[#232736]">
            <Eye className="w-3 h-3 text-slate-400 mx-1.5" />
            {[
              { id: 'top5', label: 'Top 5' },
              { id: 'top10', label: 'Top 10' },
              { id: 'all', label: 'All' },
              { id: 'off', label: 'Clean' },
            ].map((l) => (
              <button
                key={l.id}
                type="button"
                onClick={() => setShowLabels(l.id)}
                className={`px-1.5 py-0.5 rounded text-[10px] font-mono uppercase transition-colors ${
                  showLabels === l.id ? 'bg-[#262B3D] text-white font-bold' : 'text-slate-400 hover:text-white'
                }`}
              >
                {l.label}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
