import React, { useEffect, useRef, useState, useMemo } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { Mountain, Video, Compass, Eye, Layers } from 'lucide-react';

const TERRAIN_THEMES = [
  { id: 'lidar', label: 'LiDAR Relief' },
  { id: 'valley', label: 'Valley Topo' },
  { id: 'night', label: 'Pit Wall Dark' },
];

const CAMERA_MODES = [
  { id: 'aerial', label: 'Aerial 3D' },
  { id: 'chase', label: 'Chase Cam' },
  { id: 'orbit', label: 'Heli Orbit' },
];

const RELIEF_SCALES = [
  { id: 1.0, label: '1x True' },
  { id: 2.2, label: '2.2x Relief' },
  { id: 3.5, label: '3.5x Topo' },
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

function pseudoNoise2D(x, z, seed = 1.0) {
  return (
    Math.sin(x * 0.011 + seed) * Math.cos(z * 0.011 - seed * 0.7) * 0.55 +
    Math.sin(x * 0.027 - z * 0.019 + seed * 1.9) * 0.3 +
    Math.cos(x * 0.053 + z * 0.047) * 0.15
  );
}

/**
 * Construct a multi-part 3D Formula 1 car mesh with team livery, front/rear wings,
 * sidepods, shark-fin engine cover, Halo hoop, driver helmet, and compound-ringed Pirelli wheels.
 */
function createF1CarGroup(teamHex = '#E10600', compoundHex = '#EAB308') {
  const group = new THREE.Group();
  const liveryColor = new THREE.Color(teamHex || '#E10600');
  const darkCarbon = new THREE.MeshStandardMaterial({
    color: 0x151821,
    roughness: 0.55,
    metalness: 0.35,
  });
  const bodyMat = new THREE.MeshStandardMaterial({
    color: liveryColor,
    roughness: 0.28,
    metalness: 0.45,
  });
  const tyreMat = new THREE.MeshStandardMaterial({
    color: 0x111318,
    roughness: 0.82,
    metalness: 0.1,
  });
  const ringMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(compoundHex),
  });

  // Floor plank / diffuser
  const floorMesh = new THREE.Mesh(new THREE.BoxGeometry(8.6, 0.35, 3.6), darkCarbon);
  floorMesh.position.set(0, 0.45, 0);
  floorMesh.castShadow = true;
  group.add(floorMesh);

  // Main monocoque + sidepods
  const bodyMesh = new THREE.Mesh(new THREE.BoxGeometry(5.6, 1.05, 2.5), bodyMat);
  bodyMesh.position.set(-0.3, 1.05, 0);
  bodyMesh.castShadow = true;
  group.add(bodyMesh);

  // Tapered nosecone (+X is forward)
  const noseGeo = new THREE.ConeGeometry(0.95, 3.4, 4);
  noseGeo.rotateZ(-Math.PI / 2);
  noseGeo.rotateX(Math.PI / 4);
  const noseMesh = new THREE.Mesh(noseGeo, bodyMat);
  noseMesh.scale.set(1, 0.58, 0.95);
  noseMesh.position.set(3.6, 0.85, 0);
  noseMesh.castShadow = true;
  group.add(noseMesh);

  // Shark-fin airbox / engine cover
  const finMesh = new THREE.Mesh(new THREE.BoxGeometry(2.8, 1.05, 0.32), bodyMat);
  finMesh.position.set(-1.3, 1.85, 0);
  group.add(finMesh);

  // Front Wing + Endplates
  const fwMesh = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.22, 4.1), darkCarbon);
  fwMesh.position.set(4.55, 0.48, 0);
  fwMesh.castShadow = true;
  group.add(fwMesh);

  // Rear Wing + Team Top Element
  const rwPillar = new THREE.Mesh(new THREE.BoxGeometry(0.45, 1.45, 0.35), darkCarbon);
  rwPillar.position.set(-3.8, 1.45, 0);
  group.add(rwPillar);

  const rwMain = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.28, 3.5), bodyMat);
  rwMain.position.set(-4.0, 2.25, 0);
  rwMain.castShadow = true;
  group.add(rwMain);

  const rwEndL = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.15, 0.14), darkCarbon);
  rwEndL.position.set(-3.95, 1.9, 1.75);
  const rwEndR = rwEndL.clone();
  rwEndR.position.z = -1.75;
  group.add(rwEndL, rwEndR);

  // Driver Helmet + Halo
  const helmet = new THREE.Mesh(
    new THREE.SphereGeometry(0.48, 12, 10),
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.2, metalness: 0.3 })
  );
  helmet.position.set(0.35, 1.78, 0);
  group.add(helmet);

  const halo = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.09, 8, 16, Math.PI), darkCarbon);
  halo.rotation.x = Math.PI / 2;
  halo.rotation.z = -Math.PI / 2;
  halo.position.set(0.35, 1.78, 0);
  group.add(halo);

  // 4 Wide Pirelli Wheels + Sidewall Compound Rings
  const wheelGeo = new THREE.CylinderGeometry(0.88, 0.88, 0.95, 16);
  wheelGeo.rotateX(Math.PI / 2);
  const ringGeo = new THREE.TorusGeometry(0.62, 0.075, 8, 18);

  const wheelOffsets = [
    [2.75, 0.88, 1.92, 1],
    [2.75, 0.88, -1.92, -1],
    [-2.85, 0.92, 1.95, 1],
    [-2.85, 0.92, -1.95, -1],
  ];
  const ringMeshes = [];
  for (const [wx, wy, wz, side] of wheelOffsets) {
    const w = new THREE.Mesh(wheelGeo, tyreMat);
    w.position.set(wx, wy, wz);
    w.castShadow = true;
    group.add(w);

    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.position.set(wx, wy, wz + side * 0.49);
    group.add(ring);
    ringMeshes.push(ring);
  }

  group.userData = { ringMat, bodyMat, ringMeshes };
  return group;
}

/**
 * Paint a procedural contour + micro-grain texture for crisp LiDAR / Topographic relief shading.
 */
function buildContourDetailTexture(themeId) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = themeId === 'lidar' ? '#E4E8EE' : themeId === 'valley' ? '#3B5338' : '#131722';
  ctx.fillRect(0, 0, 512, 512);

  // Subtle surface grain
  for (let i = 0; i < 3600; i += 1) {
    const gx = (i * 73) % 512;
    const gy = (i * 137) % 512;
    ctx.fillStyle =
      themeId === 'lidar'
        ? 'rgba(30,41,59,0.045)'
        : themeId === 'valley'
          ? 'rgba(15,23,15,0.08)'
          : 'rgba(0,229,255,0.03)';
    ctx.fillRect(gx, gy, 2, 2);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(14, 14);
  return tex;
}

export default function Circuit3DTopographic({
  trackData,
  positions = [],
  clock,
  trackStatus,
  greenFlashPhase,
  speed = 5,
  selectedDriver,
  onSelectDriver,
}) {
  const mountRef = useRef(null);
  const labelContainerRef = useRef(null);

  const [themeId, setThemeId] = useState('lidar');
  const [cameraMode, setCameraMode] = useState('aerial');
  const [reliefScale, setReliefScale] = useState(2.2);
  const [showLabels, setShowLabels] = useState('top10'); // 'top10' | 'all' | 'off'

  const elevStats = trackData?.elevation_stats || null;

  // Resolve active chase target (user-clicked driver, or current P1 leader)
  const chaseDriverCode = useMemo(() => {
    if (selectedDriver && positions.some((p) => p.driver === selectedDriver)) {
      return selectedDriver;
    }
    const sorted = [...positions].sort((a, b) => (a.position || 99) - (b.position || 99));
    return sorted[0]?.driver || null;
  }, [selectedDriver, positions]);

  // Precompute closed 3D circuit spline in Three.js world space:
  // Map 2D `[0..1000]` -> centered `[-430..+430]` on `(X, Z)` plane, and `Y` = elevation height!
  const splineGeometryData = useMemo(() => {
    const rawPts = trackData?.track || trackData?.track_points || [];
    if (!Array.isArray(rawPts) || rawPts.length < 20) return null;

    const elevSpanM = Math.max(
      1.0,
      Number(elevStats?.elevation_delta_m) ||
        Math.max(...rawPts.map((p) => Number(p.z || 0))) ||
        8.0
    );
    // Normalize vertical scale so flat tracks (6m) still show gentle 3D relief while Spa (102m) towers dramatically
    const mToWorldY = Math.min(2.6, Math.max(1.05, 52.0 / Math.max(16.0, elevSpanM))) * reliefScale;

    const worldPts = rawPts.map((p, idx) => {
      const wx = (Number(p.x) - 500.0) * 0.92;
      const wz = (Number(p.y) - 500.0) * 0.92;
      // Add subtle gentle undulating camber if archive session had 0m flat Z
      const rawZ = Number(p.z || 0);
      const synthZ =
        elevSpanM <= 1.2
          ? (Math.sin((idx / rawPts.length) * Math.PI * 4) * 3.2 +
              Math.cos((idx / rawPts.length) * Math.PI * 2) * 2.4 +
              5.6) *
            0.7
          : rawZ;
      const wy = synthZ * mToWorldY + 6.0;
      return new THREE.Vector3(wx, wy, wz);
    });

    const curve = new THREE.CatmullRomCurve3(worldPts, true, 'centripetal', 0.35);
    const sampleCount = 600;
    const sampled = curve.getSpacedPoints(sampleCount);
    // Remove duplicate closing point from getSpacedPoints so index 0..sampleCount-1 is strictly periodic
    const loopPts = sampled.slice(0, sampleCount);

    const tangents = loopPts.map((_, i) => {
      const prev = loopPts[(i - 1 + sampleCount) % sampleCount];
      const next = loopPts[(i + 1) % sampleCount];
      return new THREE.Vector3().subVectors(next, prev).normalize();
    });

    const normalsLat = tangents.map((t) => new THREE.Vector3(-t.z, 0, t.x).normalize());

    return {
      curve,
      loopPts,
      tangents,
      normalsLat,
      sampleCount,
      mToWorldY,
      rawPts,
    };
  }, [trackData, elevStats, reliefScale]);

  // Mutable refs shared with 60 FPS WebGL render loop
  const stateRef = useRef({
    positions: [],
    carProgress: new Map(), // driver -> { currentS, targetS, lateral, targetLateral, posMeta }
    cameraMode: 'aerial',
    chaseDriverCode: null,
    showLabels: 'top10',
    trackStatusCode: 'GREEN',
    greenFlashPhase: 'idle',
    speed: 5,
  });

  stateRef.current.cameraMode = cameraMode;
  stateRef.current.chaseDriverCode = chaseDriverCode;
  stateRef.current.showLabels = showLabels;
  stateRef.current.trackStatusCode = trackStatus?.code || 'GREEN';
  stateRef.current.greenFlashPhase = greenFlashPhase;
  stateRef.current.speed = speed;

  // Project incoming WebSocket 2D `(x, y)` car coordinates onto continuous 3D spline `s ∈ [0, 1)`
  useEffect(() => {
    stateRef.current.positions = positions;
    if (!splineGeometryData || !positions.length) return;

    const { loopPts, sampleCount } = splineGeometryData;
    const progMap = stateRef.current.carProgress;

    // Project each car onto nearest spline sample (using neighborhood search when already tracked)
    const projected = [];
    for (const pos of positions) {
      const wx = (Number(pos.x) - 500.0) * 0.92;
      const wz = (Number(pos.y) - 500.0) * 0.92;
      const existing = progMap.get(pos.driver);

      let bestIdx = 0;
      let bestDist2 = Infinity;

      if (existing != null) {
        const centerIdx = Math.floor(existing.targetS * sampleCount) % sampleCount;
        // Search local window first (±85 samples); fall back to full scan on lap seek/jump
        for (let off = -85; off <= 85; off += 1) {
          const idx = (centerIdx + off + sampleCount) % sampleCount;
          const pt = loopPts[idx];
          const d2 = (pt.x - wx) ** 2 + (pt.z - wz) ** 2;
          if (d2 < bestDist2) {
            bestDist2 = d2;
            bestIdx = idx;
          }
        }
      }

      if (bestDist2 > 2200) {
        bestDist2 = Infinity;
        for (let idx = 0; idx < sampleCount; idx += 2) {
          const pt = loopPts[idx];
          const d2 = (pt.x - wx) ** 2 + (pt.z - wz) ** 2;
          if (d2 < bestDist2) {
            bestDist2 = d2;
            bestIdx = idx;
          }
        }
      }

      const sVal = bestIdx / sampleCount;
      projected.push({ pos, sVal });
    }

    // Compute realistic wheel-to-wheel lateral overtake offsets when cars are within 1.4% of lap arc
    projected.sort((a, b) => (a.pos.position || 99) - (b.pos.position || 99));
    for (let i = 0; i < projected.length; i += 1) {
      const item = projected[i];
      let targetLat = 0;
      for (let j = 0; j < i; j += 1) {
        const ahead = projected[j];
        let ds = Math.abs(item.sVal - ahead.sVal);
        ds = Math.min(ds, 1.0 - ds);
        if (ds < 0.015) {
          targetLat = j % 2 === 0 ? 3.4 : -3.4;
          break;
        }
      }
      if (item.pos.status === 'PIT') {
        targetLat = -6.5;
      }

      const prev = progMap.get(item.pos.driver);
      if (!prev) {
        progMap.set(item.pos.driver, {
          currentS: item.sVal,
          targetS: item.sVal,
          lateral: targetLat,
          targetLateral: targetLat,
          meta: item.pos,
        });
      } else {
        // Handle large scrub jumps instantaneously
        let delta = item.sVal - prev.currentS;
        if (delta > 0.5) delta -= 1.0;
        if (delta < -0.5) delta += 1.0;
        if (Math.abs(delta) > 0.22) {
          prev.currentS = item.sVal;
        }
        prev.targetS = item.sVal;
        prev.targetLateral = targetLat;
        prev.meta = item.pos;
      }
    }
  }, [positions, splineGeometryData]);

  // Build & run Three.js WebGL Topographic Circuit Scene
  useEffect(() => {
    const container = mountRef.current;
    if (!container || !splineGeometryData) return undefined;

    const { loopPts, tangents, normalsLat, sampleCount } = splineGeometryData;
    const width = container.clientWidth || 960;
    const height = container.clientHeight || 560;

    const scene = new THREE.Scene();
    const skyColor =
      themeId === 'lidar' ? 0xd9e0e8 : themeId === 'valley' ? 0x162219 : 0x080a10;
    scene.background = new THREE.Color(skyColor);
    scene.fog = new THREE.FogExp2(
      skyColor,
      themeId === 'lidar' ? 0.00042 : themeId === 'valley' ? 0.00048 : 0.00055
    );

    const camera = new THREE.PerspectiveCamera(42, width / height, 1.5, 4200);
    camera.position.set(0, 540, 650);

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = themeId === 'lidar' ? 1.08 : 1.0;

    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.07;
    controls.maxPolarAngle = Math.PI * 0.475;
    controls.minDistance = 45;
    controls.maxDistance = 1450;
    controls.target.set(0, 18, 0);

    // Lighting — crisp low-angle directional sun for dramatic topographic relief shadows (like Image 1)
    const hemiLight = new THREE.HemisphereLight(
      themeId === 'lidar' ? 0xffffff : 0xdbeafe,
      themeId === 'lidar' ? 0x94a3b8 : 0x1e293b,
      themeId === 'lidar' ? 0.85 : 0.72
    );
    scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight(
      themeId === 'lidar' ? 0xfffaf0 : 0xfffbeb,
      themeId === 'lidar' ? 1.55 : 1.35
    );
    sunLight.position.set(-380, 460, -290);
    sunLight.castShadow = true;
    sunLight.shadow.mapSize.width = 2048;
    sunLight.shadow.mapSize.height = 2048;
    sunLight.shadow.camera.near = 60;
    sunLight.shadow.camera.far = 1600;
    const dCam = 620;
    sunLight.shadow.camera.left = -dCam;
    sunLight.shadow.camera.right = dCam;
    sunLight.shadow.camera.top = dCam;
    sunLight.shadow.camera.bottom = -dCam;
    sunLight.shadow.bias = -0.0005;
    scene.add(sunLight);

    // -------------------------------------------------------------------------
    // 1. 3D Sculpted Topographic Relief Heightfield Mesh (136 x 136 grid)
    // -------------------------------------------------------------------------
    const gridSegs = 132;
    const terrainSize = 1420;
    const terrainGeo = new THREE.PlaneGeometry(terrainSize, terrainSize, gridSegs, gridSegs);
    terrainGeo.rotateX(-Math.PI / 2);

    const posAttr = terrainGeo.attributes.position;
    const colors = new Float32Array(posAttr.count * 3);

    // Coarse subsample of spline for fast terrain heightfield IDW blending
    const coarsePts = [];
    for (let i = 0; i < sampleCount; i += 4) {
      coarsePts.push(loopPts[i]);
    }

    let minTerrY = Infinity;
    let maxTerrY = -Infinity;
    const vertexNearestDist = new Float32Array(posAttr.count);

    for (let v = 0; v < posAttr.count; v += 1) {
      const vx = posAttr.getX(v);
      const vz = posAttr.getZ(v);

      let minD2 = Infinity;
      let weightedY = 0;
      let weightSum = 0;

      for (let k = 0; k < coarsePts.length; k += 1) {
        const cp = coarsePts[k];
        const dx = vx - cp.x;
        const dz = vz - cp.z;
        const d2 = dx * dx + dz * dz;
        if (d2 < minD2) minD2 = d2;
        const w = 1.0 / (d2 + 950.0);
        weightedY += cp.y * w;
        weightSum += w;
      }

      const nearestD = Math.sqrt(minD2);
      vertexNearestDist[v] = nearestD;
      const baseTrackY = weightSum > 0 ? weightedY / weightSum : 6.0;

      // Blend flush roadbed near track (`nearestD <= 22`) into sculpted topographic hills/valleys outside
      const hillBlend = THREE.MathUtils.smoothstep(nearestD, 20.0, 145.0);
      const outerRidge =
        pseudoNoise2D(vx, vz, 1.7) * 34.0 * (reliefScale / 2.0) +
        THREE.MathUtils.smoothstep(nearestD, 160.0, 560.0) * 26.0;

      const finalY = baseTrackY - 1.35 + hillBlend * outerRidge;
      posAttr.setY(v, finalY);
      if (finalY < minTerrY) minTerrY = finalY;
      if (finalY > maxTerrY) maxTerrY = finalY;
    }

    // Bake topographic elevation contour bands & relief shading into vertex colors
    const ySpan = Math.max(1.0, maxTerrY - minTerrY);
    const tmpCol = new THREE.Color();
    for (let v = 0; v < posAttr.count; v += 1) {
      const vy = posAttr.getY(v);
      const normH = (vy - minTerrY) / ySpan;
      // Sharp topographic contour line every 5.5 vertical units
      const contourFrac = Math.abs(((vy % 5.5) + 5.5) % 5.5 - 2.75);
      const isContour = contourFrac < 0.26 && vertexNearestDist[v] > 18.0;

      if (themeId === 'lidar') {
        const lum = 0.76 + normH * 0.2;
        tmpCol.setRGB(lum - 0.02, lum, lum + 0.03);
        if (isContour) tmpCol.multiplyScalar(0.84);
      } else if (themeId === 'valley') {
        // Ardennes / Spa deep green valley -> olive ridge -> high rocky crest (matches Image 2)
        if (normH < 0.35) {
          tmpCol.setRGB(0.11 + normH * 0.2, 0.24 + normH * 0.32, 0.11 + normH * 0.14);
        } else if (normH < 0.75) {
          tmpCol.setRGB(0.2 + normH * 0.18, 0.36 + normH * 0.16, 0.17 + normH * 0.1);
        } else {
          tmpCol.setRGB(0.45, 0.49, 0.42);
        }
        if (isContour) tmpCol.lerp(new THREE.Color(0xd9f99d), 0.32);
      } else {
        const base = 0.06 + normH * 0.09;
        tmpCol.setRGB(base * 0.85, base * 0.95, base * 1.35);
        if (isContour) tmpCol.lerp(new THREE.Color(0x00e5ff), 0.38);
      }

      colors[v * 3] = tmpCol.r;
      colors[v * 3 + 1] = tmpCol.g;
      colors[v * 3 + 2] = tmpCol.b;
    }

    terrainGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    terrainGeo.computeVertexNormals();

    const detailTex = buildContourDetailTexture(themeId);
    const terrainMat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      map: detailTex,
      roughness: themeId === 'lidar' ? 0.86 : 0.92,
      metalness: 0.04,
    });
    const terrainMesh = new THREE.Mesh(terrainGeo, terrainMat);
    terrainMesh.receiveShadow = true;
    scene.add(terrainMesh);

    // -------------------------------------------------------------------------
    // 2. Runoff Apron, Painted Esses Strips, Asphalt Track Ribbon & Sawtooth Kerbs
    // -------------------------------------------------------------------------
    function buildRibbonGeometry(halfWidthInner, halfWidthOuter, yOffset, colorFn) {
      const positionsArr = [];
      const uvsArr = [];
      const colsArr = [];
      const indices = [];

      for (let i = 0; i <= sampleCount; i += 1) {
        const idx = i % sampleCount;
        const p = loopPts[idx];
        const lat = normalsLat[idx];

        const pL = new THREE.Vector3().copy(p).addScaledVector(lat, halfWidthInner);
        const pR = new THREE.Vector3().copy(p).addScaledVector(lat, halfWidthOuter);
        positionsArr.push(pL.x, pL.y + yOffset, pL.z, pR.x, pR.y + yOffset, pR.z);
        uvsArr.push(0, i / 20, 1, i / 20);

        const c = colorFn(idx, i);
        colsArr.push(c.r, c.g, c.b, c.r, c.g, c.b);

        if (i < sampleCount) {
          const a = i * 2;
          const b = a + 1;
          const cIdx = a + 2;
          const d = a + 3;
          indices.push(a, cIdx, b, b, cIdx, d);
        }
      }

      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(positionsArr, 3));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvsArr, 2));
      geo.setAttribute('color', new THREE.Float32BufferAttribute(colsArr, 3));
      geo.setIndex(indices);
      geo.computeVertexNormals();
      return geo;
    }

    // Curvature array to place painted runoff & FIA red/white kerbs realistically on corners
    const curvatures = loopPts.map((_, i) => {
      const tPrev = tangents[(i - 5 + sampleCount) % sampleCount];
      const tNext = tangents[(i + 5) % sampleCount];
      return tPrev.distanceTo(tNext);
    });

    // Wide tarmac/painted runoff skirt (with COTA-style red/white/blue painted high-speed Esses runoff!)
    const runoffBaseCol = new THREE.Color(themeId === 'lidar' ? 0xcbd5e1 : 0x28303d);
    const runoffRedCol = new THREE.Color(0xdc2626);
    const runoffBlueCol = new THREE.Color(0x2563eb);
    const runoffGeo = buildRibbonGeometry(-16.5, 16.5, -0.35, (idx) => {
      if (curvatures[idx] > 0.24) {
        return idx % 6 < 3 ? runoffRedCol : runoffBlueCol;
      }
      return runoffBaseCol;
    });
    const runoffMesh = new THREE.Mesh(
      runoffGeo,
      new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85 })
    );
    runoffMesh.receiveShadow = true;
    scene.add(runoffMesh);

    // Main 3D Asphalt Racing Surface
    const asphaltColA = new THREE.Color(0x262b36);
    const asphaltColB = new THREE.Color(0x222731);
    const asphaltGeo = buildRibbonGeometry(-8.4, 8.4, 0.08, (idx) =>
      idx % 2 === 0 ? asphaltColA : asphaltColB
    );
    const asphaltMesh = new THREE.Mesh(
      asphaltGeo,
      new THREE.MeshStandardMaterial({
        vertexColors: true,
        roughness: 0.72,
        metalness: 0.08,
      })
    );
    asphaltMesh.receiveShadow = true;
    scene.add(asphaltMesh);

    // Left & Right FIA Red/White Sawtooth Kerbs + White Track-Edge Lines
    const whiteCol = new THREE.Color(0xf8fafc);
    const redKerbCol = new THREE.Color(0xe10600);
    const subtleEdgeCol = new THREE.Color(0x94a3b8);

    const leftKerbGeo = buildRibbonGeometry(-9.65, -8.3, 0.14, (idx) => {
      if (curvatures[idx] > 0.14) {
        return idx % 2 === 0 ? redKerbCol : whiteCol;
      }
      return subtleEdgeCol;
    });
    const rightKerbGeo = buildRibbonGeometry(8.3, 9.65, 0.14, (idx) => {
      if (curvatures[idx] > 0.14) {
        return idx % 2 === 0 ? redKerbCol : whiteCol;
      }
      return subtleEdgeCol;
    });
    const kerbMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6 });
    scene.add(new THREE.Mesh(leftKerbGeo, kerbMat), new THREE.Mesh(rightKerbGeo, kerbMat));

    // Live FIA Track-Status LED Barrier Strip (glows Yellow / SC Amber / Red Flag / Green Flash)
    const statusLedMat = new THREE.MeshBasicMaterial({
      color: 0x22c55e,
      transparent: true,
      opacity: 0.0,
    });
    const statusLedGeo = buildRibbonGeometry(10.4, 11.4, 0.45, () => new THREE.Color(0xffffff));
    const statusLedMesh = new THREE.Mesh(statusLedGeo, statusLedMat);
    scene.add(statusLedMesh);

    // Start/Finish Checkered Line & Overhead Pit Wall Gantry Truss
    const sfPos = loopPts[0];
    const sfTan = tangents[0];
    const sfLat = normalsLat[0];
    const sfGroup = new THREE.Group();
    sfGroup.position.copy(sfPos);
    sfGroup.lookAt(sfPos.clone().add(sfTan));

    const pillarMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.6, roughness: 0.35 });
    const pLeft = new THREE.Mesh(new THREE.BoxGeometry(1.1, 14, 1.1), pillarMat);
    pLeft.position.set(-10.5, 7, 0);
    pLeft.castShadow = true;
    const pRight = pLeft.clone();
    pRight.position.x = 10.5;
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(22.5, 2.1, 1.8), pillarMat);
    bridge.position.set(0, 13.8, 0);
    bridge.castShadow = true;
    const banner = new THREE.Mesh(
      new THREE.BoxGeometry(16, 1.4, 2.0),
      new THREE.MeshStandardMaterial({ color: 0xe10600, roughness: 0.35 })
    );
    banner.position.set(0, 13.8, 0);
    const startLine = new THREE.Mesh(
      new THREE.BoxGeometry(16.6, 0.12, 1.6),
      new THREE.MeshBasicMaterial({ color: 0xffffff })
    );
    startLine.position.set(0, 0.16, 0);
    sfGroup.add(pLeft, pRight, bridge, banner, startLine);
    scene.add(sfGroup);

    // Valley Topo Theme (Image 2): Gold Circuit Perimeter Boundary Line & Instanced 3D Forest Groves
    if (themeId === 'valley') {
      const perimPts = [];
      for (let i = 0; i <= sampleCount; i += 6) {
        const idx = i % sampleCount;
        const p = loopPts[idx].clone().addScaledVector(normalsLat[idx], 46.0);
        p.y += 1.5;
        perimPts.push(p);
      }
      const perimGeo = new THREE.BufferGeometry().setFromPoints(perimPts);
      const perimLine = new THREE.Line(
        perimGeo,
        new THREE.LineBasicMaterial({ color: 0xfacc15, linewidth: 2 })
      );
      scene.add(perimLine);

      // 320 Instanced low-poly conifers outside safety buffer (1 GPU draw call)
      const treeGeo = new THREE.ConeGeometry(3.4, 11.5, 6);
      treeGeo.translate(0, 5.75, 0);
      const treeMat = new THREE.MeshStandardMaterial({ color: 0x14331a, roughness: 0.9 });
      const treeInst = new THREE.InstancedMesh(treeGeo, treeMat, 320);
      treeInst.castShadow = true;
      const dummy = new THREE.Object3D();
      let placed = 0;
      for (let v = 0; v < posAttr.count && placed < 320; v += 29) {
        const d = vertexNearestDist[v];
        if (d > 48 && d < 420) {
          dummy.position.set(posAttr.getX(v), posAttr.getY(v), posAttr.getZ(v));
          const sc = 0.75 + ((v * 17) % 10) * 0.06;
          dummy.scale.set(sc, sc * 1.15, sc);
          dummy.updateMatrix();
          treeInst.setMatrixAt(placed, dummy.matrix);
          placed += 1;
        }
      }
      treeInst.count = placed;
      scene.add(treeInst);
    }

    // -------------------------------------------------------------------------
    // 3. Dynamic 20-Car 3D Fleet + Floating Broadcast Labels + 60 FPS Loop
    // -------------------------------------------------------------------------
    const carsGroup = new THREE.Group();
    scene.add(carsGroup);
    const carMeshes = new Map(); // driver -> THREE.Group
    const labelEls = new Map(); // driver -> HTMLDivElement

    let animId = null;
    let lastTime = performance.now();
    let orbitAngle = 0;
    const projVec = new THREE.Vector3();
    const camTargetSmooth = new THREE.Vector3(0, 15, 0);
    const camPosSmooth = new THREE.Vector3(0, 520, 640);

    const animate = (now) => {
      animId = requestAnimationFrame(animate);
      const dt = Math.min(0.1, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      // Update live FIA Track Status LED barrier color
      const stCode = stateRef.current.trackStatusCode;
      const gPhase = stateRef.current.greenFlashPhase;
      if (gPhase === 'solid' || gPhase === 'fading') {
        statusLedMat.color.setHex(0x22c55e);
        statusLedMat.opacity = gPhase === 'solid' ? 0.9 : 0.35;
      } else if (stCode === 'RED') {
        statusLedMat.color.setHex(0xef4444);
        statusLedMat.opacity = 0.85;
      } else if (stCode === 'SC' || stCode === 'VSC') {
        statusLedMat.color.setHex(0xf59e0b);
        statusLedMat.opacity = 0.82;
      } else if (stCode === 'YELLOW' || stCode === 'DOUBLE_YELLOW') {
        statusLedMat.color.setHex(0xfacc15);
        statusLedMat.opacity = 0.78;
      } else {
        statusLedMat.opacity = 0.0;
      }

      // Interpolate all 20 3D F1 cars along the 3D circuit spline
      let chasedCarWorldPos = null;
      let chasedCarForward = null;
      const curWidth = renderer.domElement.clientWidth || width;
      const curHeight = renderer.domElement.clientHeight || height;

      for (const [drv, entry] of stateRef.current.carProgress.entries()) {
        const meta = entry.meta;
        if (!meta) continue;

        let carMesh = carMeshes.get(drv);
        if (!carMesh) {
          carMesh = createF1CarGroup(meta.color || '#E10600', getCompoundHex(meta.compound));
          // Scale car cleanly to 16.8-unit wide circuit ribbon
          carMesh.scale.setScalar(0.88);
          carsGroup.add(carMesh);
          carMeshes.set(drv, carMesh);
        } else {
          carMesh.userData.ringMat.color.set(getCompoundHex(meta.compound));
        }

        // Smooth circular interpolation toward targetS
        let ds = entry.targetS - entry.currentS;
        if (ds > 0.5) ds -= 1.0;
        if (ds < -0.5) ds += 1.0;
        const followRate = Math.min(1.0, dt * 7.5);
        entry.currentS = (entry.currentS + ds * followRate + 1.0) % 1.0;
        entry.lateral += (entry.targetLateral - entry.lateral) * Math.min(1.0, dt * 5.0);

        const fIdx = entry.currentS * sampleCount;
        const i0 = Math.floor(fIdx) % sampleCount;
        const i1 = (i0 + 1) % sampleCount;
        const alpha = fIdx - Math.floor(fIdx);

        const p0 = loopPts[i0];
        const p1 = loopPts[i1];
        const worldPos = new THREE.Vector3().lerpVectors(p0, p1, alpha);
        const latVec = normalsLat[i0];
        worldPos.addScaledVector(latVec, entry.lateral);
        worldPos.y += 0.16;

        const fwd = new THREE.Vector3().lerpVectors(tangents[i0], tangents[i1], alpha).normalize();

        carMesh.position.copy(worldPos);
        // Orient +X axis of car group along 3D tangent `fwd` (including natural uphill/downhill pitch!)
        const yaw = Math.atan2(-fwd.z, fwd.x);
        const pitch = Math.asin(THREE.MathUtils.clamp(fwd.y, -0.45, 0.45));
        carMesh.rotation.set(0, yaw, pitch, 'YZX');
        carMesh.visible = meta.status !== 'OUT';

        if (drv === stateRef.current.chaseDriverCode) {
          chasedCarWorldPos = worldPos.clone();
          chasedCarForward = fwd.clone();
        }

        // Project 2D HUD driver tag
        if (labelContainerRef.current) {
          let el = labelEls.get(drv);
          if (!el) {
            el = document.createElement('div');
            el.className =
              'absolute pointer-events-none -translate-x-1/2 -translate-y-full px-1.5 py-0.5 rounded bg-[#0B0C10]/88 border border-white/15 text-[10px] font-mono font-bold text-white whitespace-nowrap shadow-md flex items-center gap-1';
            labelContainerRef.current.appendChild(el);
            labelEls.set(drv, el);
          }

          const rank = meta.position || 99;
          const modeLbl = stateRef.current.showLabels;
          const shouldShow =
            meta.status !== 'OUT' &&
            modeLbl !== 'off' &&
            (modeLbl === 'all' || rank <= 10 || drv === stateRef.current.chaseDriverCode);

          if (!shouldShow) {
            el.style.display = 'none';
          } else {
            projVec.copy(worldPos);
            projVec.y += 5.2;
            projVec.project(camera);

            if (projVec.z > 1.0 || projVec.z < -1.0) {
              el.style.display = 'none';
            } else {
              const sx = (projVec.x * 0.5 + 0.5) * curWidth;
              const sy = (-projVec.y * 0.5 + 0.5) * curHeight;
              el.style.display = 'flex';
              el.style.transform = `translate(-50%, -100%) translate(${sx.toFixed(1)}px, ${sy.toFixed(1)}px)`;
              el.style.borderLeft = `3px solid ${meta.color || '#E10600'}`;
              const nextTxt = `P${rank} ${drv}`;
              if (el.textContent !== nextTxt) {
                el.textContent = nextTxt;
              }
            }
          }
        }
      }

      // Camera Mode Controller
      const camMode = stateRef.current.cameraMode;
      if (camMode === 'chase' && chasedCarWorldPos && chasedCarForward) {
        controls.enabled = false;
        const desiredCamPos = chasedCarWorldPos
          .clone()
          .addScaledVector(chasedCarForward, -38.0)
          .add(new THREE.Vector3(0, 16.5, 0));
        const desiredLook = chasedCarWorldPos
          .clone()
          .addScaledVector(chasedCarForward, 28.0)
          .add(new THREE.Vector3(0, 3.5, 0));

        camPosSmooth.lerp(desiredCamPos, Math.min(1.0, dt * 5.5));
        camTargetSmooth.lerp(desiredLook, Math.min(1.0, dt * 7.0));
        camera.position.copy(camPosSmooth);
        camera.lookAt(camTargetSmooth);
      } else if (camMode === 'orbit') {
        controls.enabled = false;
        orbitAngle += dt * 0.16;
        camera.position.set(
          Math.cos(orbitAngle) * 660,
          430 + Math.sin(orbitAngle * 2) * 45,
          Math.sin(orbitAngle) * 660
        );
        camera.lookAt(0, 20, 0);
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
      detailTex.dispose();
      terrainGeo.dispose();
      terrainMat.dispose();
      runoffGeo.dispose();
      asphaltGeo.dispose();
      leftKerbGeo.dispose();
      rightKerbGeo.dispose();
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
        Initializing 3D Topographic Elevation Mesh...
      </div>
    );
  }

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#0B0C10] select-none">
      {/* WebGL Canvas Mount */}
      <div ref={mountRef} className="w-full h-full" />

      {/* Projected 3D Driver Callout Pills */}
      <div
        ref={labelContainerRef}
        className="absolute inset-0 pointer-events-none overflow-hidden"
      />

      {/* Top Left Broadcast HUD: Circuit + Clock + Real Elevation Telemetry */}
      <div className="absolute top-3 left-3.5 right-3.5 flex flex-wrap items-start justify-between gap-2 pointer-events-none z-10">
        <div className="flex flex-col gap-1.5 pointer-events-auto">
          <div className="flex items-center gap-2.5 bg-[#0B0C10]/88 backdrop-blur-md px-3 py-1.5 rounded-lg border border-[#232736] shadow-xl">
            <Mountain className="w-4 h-4 text-[#00E5FF]" />
            <span className="text-xs sm:text-sm font-heading font-bold italic uppercase text-white tracking-wide">
              {trackData.circuit_name || 'Circuit'} — 3D Topographic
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

        {/* Top Right: Camera Mode & Terrain Relief Controls */}
        <div className="flex flex-wrap items-center gap-1.5 pointer-events-auto">
          {/* Camera Selector */}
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

          {/* Terrain Style Selector (LiDAR Relief vs Valley Topo vs Dark) */}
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

      {/* Bottom Floating 3D Controls Bar: Chase Driver Picker, Relief Exaggeration & Labels */}
      <div className="absolute bottom-3 left-3.5 right-3.5 flex flex-wrap items-center justify-between gap-2 pointer-events-none z-10">
        <div className="flex flex-wrap items-center gap-1.5 pointer-events-auto">
          {/* Chase Driver Selector */}
          <div className="flex items-center gap-1.5 bg-[#0B0C10]/88 backdrop-blur-md px-2.5 py-1 rounded-lg border border-[#232736] text-[10px] font-mono text-slate-300">
            <Compass className="w-3 h-3 text-[#00E5FF]" />
            <span>TARGET:</span>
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

          {/* Vertical Relief Multiplier */}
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
              { id: 'top10', label: 'Top 10' },
              { id: 'all', label: 'All Cars' },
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
