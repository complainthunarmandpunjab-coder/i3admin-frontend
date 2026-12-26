import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';

const JOINTS = 3;
const SEG_LEN = 0.82;
const CARD_W = 1.58;
const CARD_H = 2.12;
const HOLE = 0.09;
const ROPE_ITERS = 22;
const GRAVITY = -38;
const DT = 1 / 60;
const STRAP_SEGS = 40;
const STRAP_RADIAL = 10;
const STRAP_HALF_W = 0.07;
const STRAP_HALF_T = 0.02;
const STRAP_TEX_W = 256;
const STRAP_TEX_H = 1024;
const STRAP_REPEAT = 3;
const CAM_X = 0;
const CAM_Y = -0.65;
const CAM_Z = 6.8;
const CAM_LOOK_Y = -1.0;
const IDLE_SPRING = 14;
const SWING_STRENGTH = 1.65;

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

function particle(x: number, y: number, z: number, pinned = false) {
  return { x, y, z, ox: x, oy: y, oz: z, pinned };
}

function integrateParticle(p: any, dt: number, grav: number, damp: number) {
  if (p.pinned) {
    p.ox = p.x;
    p.oy = p.y;
    p.oz = p.z;
    return;
  }
  const vx = (p.x - p.ox) * damp;
  const vy = (p.y - p.oy) * damp;
  const vz = (p.z - p.oz) * damp;
  p.ox = p.x;
  p.oy = p.y;
  p.oz = p.z;
  p.x += vx;
  p.y += vy + grav * dt * dt;
  p.z += vz;
}

function applyMaxDist(a: any, b: any, maxDist: number) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const dz = b.z - a.z;
  const dist = Math.hypot(dx, dy, dz);
  if (dist <= maxDist || dist < 1e-8) return;
  const frac = (dist - maxDist) / dist;
  const ox = dx * frac;
  const oy = dy * frac;
  const oz = dz * frac;
  if (a.pinned && b.pinned) return;
  if (a.pinned) {
    b.x -= ox;
    b.y -= oy;
    b.z -= oz;
    return;
  }
  if (b.pinned) {
    a.x += ox;
    a.y += oy;
    a.z += oz;
    return;
  }
  a.x += ox * 0.5;
  a.y += oy * 0.5;
  a.z += oz * 0.5;
  b.x -= ox * 0.5;
  b.y -= oy * 0.5;
  b.z -= oz * 0.5;
}

function applyMinDist(a: any, b: any, minDist: number) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const dz = b.z - a.z;
  const dist = Math.hypot(dx, dy, dz);
  if (dist >= minDist || dist < 1e-8) return;
  const frac = (minDist - dist) / dist;
  const ox = dx * frac;
  const oy = dy * frac;
  const oz = dz * frac;
  if (a.pinned && b.pinned) return;
  if (a.pinned) {
    b.x += ox;
    b.y += oy;
    b.z += oz;
    return;
  }
  if (b.pinned) {
    a.x -= ox;
    a.y -= oy;
    a.z -= oz;
    return;
  }
  a.x -= ox * 0.5;
  a.y -= oy * 0.5;
  a.z -= oz * 0.5;
  b.x += ox * 0.5;
  b.y += oy * 0.5;
  b.z += oz * 0.5;
}

function makeTubeGeometry(three: typeof THREE, pathSegs: number, radialSegs: number) {
  const geometry = new three.BufferGeometry();
  const rings = pathSegs + 1;
  const cols = radialSegs + 1;
  const positions = new Float32Array(rings * cols * 3);
  const normals = new Float32Array(rings * cols * 3);
  const uvs = new Float32Array(rings * cols * 2);
  const index: number[] = [];
  for (let i = 0; i <= pathSegs; i++) {
    for (let j = 0; j <= radialSegs; j++) {
      const u = i * cols + j;
      uvs[u * 2] = j / radialSegs;
      uvs[u * 2 + 1] = i / pathSegs;
    }
  }
  for (let i = 0; i < pathSegs; i++) {
    for (let j = 0; j < radialSegs; j++) {
      const a = i * cols + j;
      const b = (i + 1) * cols + j;
      const c = (i + 1) * cols + j + 1;
      const d = i * cols + j + 1;
      index.push(a, b, d, b, c, d);
    }
  }
  geometry.setAttribute('position', new three.BufferAttribute(positions, 3));
  geometry.setAttribute('normal', new three.BufferAttribute(normals, 3));
  geometry.setAttribute('uv', new three.BufferAttribute(uvs, 2));
  geometry.setIndex(index);
  return { geometry, positions, normals, pathSegs, radialSegs };
}

function updateWebbing(
  three: typeof THREE,
  points: THREE.Vector3[],
  camera: THREE.Camera,
  clipSideWorld: THREE.Vector3,
  halfW: number,
  halfT: number,
  strap: any
) {
  if (points.length < 2) return;
  const curve = new three.CatmullRomCurve3(points, false, 'catmullrom', 0.45);
  const cols = strap.radialSegs + 1;
  const tan = new three.Vector3();
  const view = new three.Vector3();
  const sideCam = new three.Vector3();
  const sideClip = new three.Vector3();
  const side = new three.Vector3();
  const bin = new three.Vector3();
  const n = new three.Vector3();
  for (let i = 0; i <= strap.pathSegs; i++) {
    const t = i / strap.pathSegs;
    const p = curve.getPoint(t);
    tan.copy(curve.getTangent(t));
    if (tan.lengthSq() < 1e-8) tan.set(0, -1, 0);
    else tan.normalize();
    view.subVectors(camera.position, p);
    if (view.lengthSq() < 1e-8) view.set(0, 0, 1);
    else view.normalize();
    sideCam.crossVectors(tan, view);
    if (sideCam.lengthSq() < 1e-8) {
      sideCam.set(1, 0, 0);
      sideCam.cross(tan);
    }
    if (sideCam.lengthSq() < 1e-8) sideCam.set(1, 0, 0);
    else sideCam.normalize();
    sideClip.copy(clipSideWorld);
    sideClip.addScaledVector(tan, -sideClip.dot(tan));
    if (sideClip.lengthSq() < 1e-8) sideClip.copy(sideCam);
    else sideClip.normalize();
    if (sideClip.dot(sideCam) < 0) sideClip.negate();
    const twist = t < 0.55 ? 0 : (t - 0.55) / 0.45;
    const k = twist * twist * (3 - 2 * twist);
    side.lerpVectors(sideCam, sideClip, k);
    if (side.lengthSq() < 1e-8) side.copy(sideCam);
    else side.normalize();
    bin.crossVectors(tan, side).normalize();
    for (let j = 0; j <= strap.radialSegs; j++) {
      const v = (j / strap.radialSegs) * Math.PI * 2;
      const cx = Math.cos(v);
      const sy = Math.sin(v);
      n.set(
        (cx / halfW) * side.x + (sy / halfT) * bin.x,
        (cx / halfW) * side.y + (sy / halfT) * bin.y,
        (cx / halfW) * side.z + (sy / halfT) * bin.z
      );
      if (n.lengthSq() < 1e-8) n.copy(side);
      else n.normalize();
      const o = (i * cols + j) * 3;
      strap.positions[o] = p.x + cx * side.x * halfW + sy * bin.x * halfT;
      strap.positions[o + 1] = p.y + cx * side.y * halfW + sy * bin.y * halfT;
      strap.positions[o + 2] = p.z + cx * side.z * halfW + sy * bin.z * halfT;
      strap.normals[o] = n.x;
      strap.normals[o + 1] = n.y;
      strap.normals[o + 2] = n.z;
    }
  }
  const pos = strap.geometry.getAttribute('position');
  const nor = strap.geometry.getAttribute('normal');
  pos.needsUpdate = true;
  nor.needsUpdate = true;
  strap.geometry.computeBoundingSphere();
}

function drawStrapTexture(canvas: HTMLCanvasElement, strapText: string) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const w = canvas.width;
  const h = canvas.height;
  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = '#131417';
  ctx.fillRect(0, 0, w, h);

  const lightHatch = 'rgba(255,255,255,0.09)';
  const darkHatch = 'rgba(0,0,0,0.34)';
  ctx.lineWidth = 1.2;
  for (let i = -h; i < w + h; i += 5) {
    ctx.strokeStyle = i % 10 === 0 ? lightHatch : darkHatch;
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + h, h);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(i + h, 0);
    ctx.lineTo(i, h);
    ctx.stroke();
  }

  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  for (const u of [0, 0.5]) {
    ctx.fillRect(Math.round(w * u) - 3, 0, 6, h);
  }

  if (!strapText) return;
  const print = `${strapText.toUpperCase()}   ·   `;
  ctx.fillStyle = 'rgba(242, 241, 236, 0.88)';
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  (ctx as any).letterSpacing = '0.18em';
  ctx.font = '600 46px "IBM Plex Sans", "Helvetica Neue", Helvetica, Arial, sans-serif';
  const runW = Math.max(1, ctx.measureText(print).width);
  const runs = Math.max(1, Math.round(h / runW));
  const stretch = h / (runs * runW);
  for (const u of [0.25, 0.75]) {
    ctx.save();
    ctx.translate(w * u, 0);
    ctx.rotate(Math.PI / 2);
    ctx.scale(stretch, -1);
    for (let i = 0; i < runs; i++) {
      ctx.fillText(print, i * runW, 0);
    }
    ctx.restore();
  }
  (ctx as any).letterSpacing = '0px';
}

export interface KernLanyardPassProps {
  children?: React.ReactNode;
  strapText?: string;
}

export const KernLanyardPass: React.FC<KernLanyardPassProps> = ({
  children,
  strapText = 'i3 GLOBAL EDUCATION',
}) => {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const cardDomRef = useRef<HTMLDivElement | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const stageEl = stageRef.current;
    if (!stageEl) return;

    let cancelled = false;
    const clipY = 2.25;
    const cardHalfH = CARD_H / 2;
    const hangY = () => cardHalfH;
    const drop = () => hangY() - HOLE;

    const clip = particle(0, clipY, 0, true);
    const joints: any[] = [];
    // Start settled straight at rest — no automatic waving unless the user drags the card!
    for (let i = 0; i < JOINTS; i++) {
      joints.push(particle(0, clipY - SEG_LEN * (i + 1), 0));
    }

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 80);
    camera.position.set(CAM_X, CAM_Y, CAM_Z);
    camera.up.set(0, 1, 0);
    camera.lookAt(0, CAM_LOOK_Y, 0);
    camera.updateMatrixWorld(true);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setClearColor(0, 0);
    if ('SRGBColorSpace' in THREE) {
      renderer.outputColorSpace = THREE.SRGBColorSpace;
    }
    renderer.domElement.style.position = 'absolute';
    renderer.domElement.style.inset = '0';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.pointerEvents = 'none';
    renderer.domElement.style.zIndex = '20';
    stageEl.appendChild(renderer.domElement);

    const hemi = new THREE.HemisphereLight(0xffffff, 0x334155, 0.9);
    scene.add(hemi);
    const key = new THREE.DirectionalLight(0xffffff, 1.6);
    key.position.set(2.2, 6.2, 4.5);
    scene.add(key);
    const rim = new THREE.DirectionalLight(0x93c5fd, 1.2);
    rim.position.set(-3.2, 2.2, -2.6);
    scene.add(rim);

    // Invisible 3D proxy card for accurate transforms & metal clip attachment
    const cardGeo = new THREE.BoxGeometry(CARD_W, CARD_H, 0.08);
    const cardMesh = new THREE.Mesh(
      cardGeo,
      new THREE.MeshBasicMaterial({ visible: false })
    );
    scene.add(cardMesh);

    // Metallic Lanyard Clip at top of card
    const clipMat = new THREE.MeshStandardMaterial({
      color: 0xd6d6da,
      metalness: 0.88,
      roughness: 0.22,
    });
    const clipShape = new THREE.Shape();
    const cw = 0.28;
    const ch = 0.085;
    const cr = 0.022;
    clipShape.moveTo(-cw / 2 + cr, -ch / 2);
    clipShape.lineTo(cw / 2 - cr, -ch / 2);
    clipShape.quadraticCurveTo(cw / 2, -ch / 2, cw / 2, -ch / 2 + cr);
    clipShape.lineTo(cw / 2, ch / 2 - cr);
    clipShape.quadraticCurveTo(cw / 2, ch / 2, cw / 2 - cr, ch / 2);
    clipShape.lineTo(-cw / 2 + cr, ch / 2);
    clipShape.quadraticCurveTo(-cw / 2, ch / 2, -cw / 2, ch / 2 - cr);
    clipShape.lineTo(-cw / 2, -ch / 2 + cr);
    clipShape.quadraticCurveTo(-cw / 2, -ch / 2, -cw / 2 + cr, -ch / 2);

    const clipGeo = new THREE.ExtrudeGeometry(clipShape, {
      depth: 0.08,
      bevelEnabled: true,
      bevelThickness: 0.008,
      bevelSize: 0.007,
      bevelSegments: 3,
      curveSegments: 6,
    });
    clipGeo.center();
    const badgeClip = new THREE.Mesh(clipGeo, clipMat);
    badgeClip.position.set(0, cardHalfH + 0.02, 0);
    cardMesh.add(badgeClip);

    const clipSlot = new THREE.Mesh(
      new THREE.BoxGeometry(0.17, 0.02, 0.1),
      new THREE.MeshStandardMaterial({ color: 0x1a1a1a, metalness: 0.2, roughness: 0.8 })
    );
    clipSlot.position.set(0, 0.042, 0);
    badgeClip.add(clipSlot);

    const clipRing = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.017, 10, 22), clipMat);
    clipRing.position.set(0, clipY, 0);
    clipRing.rotation.x = Math.PI / 2;
    scene.add(clipRing);

    // 3D Hanging Lanyard Strap
    const strap = makeTubeGeometry(THREE, STRAP_SEGS, STRAP_RADIAL);
    const strapCanvas = document.createElement('canvas');
    strapCanvas.width = STRAP_TEX_W;
    strapCanvas.height = STRAP_TEX_H;
    drawStrapTexture(strapCanvas, strapText);
    const strapMap = new THREE.CanvasTexture(strapCanvas);
    strapMap.colorSpace = THREE.SRGBColorSpace;
    strapMap.wrapS = THREE.RepeatWrapping;
    strapMap.wrapT = THREE.RepeatWrapping;
    strapMap.repeat.set(1, STRAP_REPEAT);
    strapMap.anisotropy = 8;
    strapMap.needsUpdate = true;

    const strapMat = new THREE.MeshStandardMaterial({
      map: strapMap,
      roughness: 0.78,
      metalness: 0.05,
    });
    const strapMesh = new THREE.Mesh(strap.geometry, strapMat);
    scene.add(strapMesh);

    const holeWorld = new THREE.Vector3();
    const clipAxis = new THREE.Vector3();
    const topProj = new THREE.Vector3();
    const botProj = new THREE.Vector3();
    const jointPts = [
      new THREE.Vector3(),
      new THREE.Vector3(),
      new THREE.Vector3(),
      new THREE.Vector3(),
    ];

    const grabState = {
      down: false,
      pointerId: -1,
      startX: 0,
      startY: 0,
      lastX: 0,
      lastY: 0,
      lastT: 0,
      baseHoleX: 0,
      baseHoleY: 0,
      vx: 0,
      vy: 0,
    };

    let spinY = 0;
    let spinVel = 0;
    let acc = 0;

    function frameCamera() {
      if (!stageEl) return;
      const w = Math.max(1, stageEl.clientWidth);
      const h = Math.max(1, stageEl.clientHeight);
      renderer.setSize(w, h, false);
      camera.aspect = w / h;

      // Adapt camera zoom & vertical framing dynamically for small laptops & mobile viewports
      const normH = Math.min(1, h / 800);
      const dynamicCamZ = CAM_Z / Math.max(0.72, normH);
      const dynamicLookY = CAM_LOOK_Y + (1 - normH) * 0.45;

      camera.position.set(CAM_X, CAM_Y, dynamicCamZ);
      camera.lookAt(0, dynamicLookY, 0);
      camera.updateProjectionMatrix();
      camera.updateMatrixWorld(true);
    }

    function solveRope() {
      const seg = SEG_LEN;
      const min = seg * 0.34;
      const chain = [clip, ...joints];
      for (let n = 0; n < ROPE_ITERS; n++) {
        for (let i = 0; i < chain.length - 1; i++) {
          applyMaxDist(chain[i], chain[i + 1], seg);
          applyMinDist(chain[i], chain[i + 1], min);
        }
      }
      const floor = clipY - SEG_LEN * JOINTS * 1.45;
      for (const joint of joints) {
        if (joint.y > clipY - 0.03) joint.y = clipY - 0.03;
        if (joint.y < floor) joint.y = floor;
        joint.z *= 0.92;
      }
    }

    function simulate() {
      const hole = joints[JOINTS - 1];
      hole.pinned = grabState.down;
      for (const joint of joints) {
        integrateParticle(joint, DT, GRAVITY, 0.96);
      }
      solveRope();

      if (!grabState.down) {
        // Spring back smoothly to 0 and stay completely still until user grabs it
        spinVel += (0 - spinY) * IDLE_SPRING * DT;
        spinVel *= Math.pow(0.85, DT * 60);
        spinY = clamp(spinY + spinVel * DT, -0.48, 0.48);
        if (Math.abs(spinY) < 0.0005 && Math.abs(spinVel) < 0.0005) {
          spinY = 0;
          spinVel = 0;
        }
      }
    }

    function syncVisuals() {
      if (!stageEl) return;
      const hole = joints[JOINTS - 1];
      const reach = SEG_LEN * JOINTS || 1;
      const swing = clamp(hole.x / reach, -1, 1);
      const lift = clamp((clipY - SEG_LEN * JOINTS - hole.y) / reach, -1, 1);
      const tiltX = lift * 0.14;
      const tiltZ = swing * 0.22;

      cardMesh.position.set(hole.x, hole.y - drop(), hole.z);
      cardMesh.rotation.set(tiltX, spinY, tiltZ);
      cardMesh.updateMatrixWorld(true);

      jointPts[0].set(clip.x, clip.y, clip.z);
      jointPts[1].set(joints[0].x, joints[0].y, joints[0].z);
      jointPts[2].set(joints[1].x, joints[1].y, joints[1].z);
      holeWorld.set(0, hangY() + 0.02, 0);
      holeWorld.applyMatrix4(cardMesh.matrixWorld);
      jointPts[3].copy(holeWorld);

      clipAxis.set(1, 0, 0);
      clipAxis.transformDirection(cardMesh.matrixWorld);

      updateWebbing(
        THREE,
        jointPts,
        camera,
        clipAxis,
        STRAP_HALF_W,
        STRAP_HALF_T,
        strap
      );

      // Sync the interactive DOM Login Card with the exact 3D lanyard attachment point!
      const domEl = cardDomRef.current;
      if (domEl) {
        const w = stageEl.clientWidth || 1;
        const h = stageEl.clientHeight || 1;

        topProj.copy(holeWorld).project(camera);
        botProj.set(0, -cardHalfH, 0).applyMatrix4(cardMesh.matrixWorld).project(camera);

        const topPxX = (topProj.x * 0.5 + 0.5) * w;
        const topPxY = (-topProj.y * 0.5 + 0.5) * h;

        const rotZDeg = (-tiltZ * 180) / Math.PI;
        const rotYDeg = (spinY * 180) / Math.PI;
        const rotXDeg = (tiltX * 180) / Math.PI;

        domEl.style.transform = `translate3d(${topPxX}px, ${topPxY - 20}px, 0px) translateX(-50%) perspective(1100px) rotateZ(${rotZDeg.toFixed(2)}deg) rotateY(${rotYDeg.toFixed(2)}deg) rotateX(${rotXDeg.toFixed(2)}deg)`;
      }
    }

    // Interactive Grab & Swing on the Card (ignores clicks on inputs/buttons so user can type freely)
    function isInteractiveChild(target: EventTarget | null) {
      if (!(target instanceof Element)) return false;
      return Boolean(target.closest('input, button, a, label, textarea, select, [role="button"], svg'));
    }

    function onPointerDown(e: PointerEvent) {
      const domEl = cardDomRef.current;
      if (!domEl || !domEl.contains(e.target as Node)) return;
      if (isInteractiveChild(e.target)) return;

      const hole = joints[JOINTS - 1];
      grabState.down = true;
      grabState.pointerId = e.pointerId;
      grabState.startX = e.clientX;
      grabState.startY = e.clientY;
      grabState.lastX = e.clientX;
      grabState.lastY = e.clientY;
      grabState.lastT = performance.now();
      grabState.baseHoleX = hole.x;
      grabState.baseHoleY = hole.y;
      grabState.vx = 0;
      grabState.vy = 0;
      domEl.style.cursor = 'grabbing';
      try {
        domEl.setPointerCapture(e.pointerId);
      } catch {
        /* ignore */
      }
    }

    function onPointerMove(e: PointerEvent) {
      if (!grabState.down || e.pointerId !== grabState.pointerId) return;
      const now = performance.now();
      const dt = Math.max(DT, (now - grabState.lastT) / 1000);
      const dxPx = e.clientX - grabState.startX;
      const dyPx = e.clientY - grabState.startY;
      const stepDx = e.clientX - grabState.lastX;

      const worldScale = 0.0052;
      const maxR = SEG_LEN * JOINTS * 0.88;
      const tx = grabState.baseHoleX + dxPx * worldScale;
      const ty = grabState.baseHoleY - dyPx * worldScale;

      const restY = clipY - SEG_LEN * JOINTS;
      const rx = tx;
      const ry = ty - restY;
      const reach = Math.hypot(rx, ry);
      let gx = tx;
      let gy = ty;
      if (reach > maxR) {
        gx = (rx / reach) * maxR;
        gy = restY + (ry / reach) * maxR;
      }

      const hole = joints[JOINTS - 1];
      grabState.vx = (gx - hole.x) / dt;
      grabState.vy = (gy - hole.y) / dt;
      hole.x = gx;
      hole.y = gy;
      hole.ox = gx;
      hole.oy = gy;

      const dYaw = clamp(stepDx * 0.006, -0.25, 0.25);
      spinY = clamp(spinY + dYaw, -0.55, 0.55);
      spinVel = dYaw / dt;

      grabState.lastX = e.clientX;
      grabState.lastY = e.clientY;
      grabState.lastT = now;
    }

    function onPointerUp(e: PointerEvent) {
      if (!grabState.down || e.pointerId !== grabState.pointerId) return;
      grabState.down = false;
      const domEl = cardDomRef.current;
      if (domEl) {
        domEl.style.cursor = 'grab';
        try {
          domEl.releasePointerCapture(e.pointerId);
        } catch {
          /* ignore */
        }
      }
      const hole = joints[JOINTS - 1];
      hole.pinned = false;
      const scale = 0.78 * SWING_STRENGTH;
      const vx = clamp(grabState.vx * scale, -16, 16);
      const vy = clamp(grabState.vy * scale, -16, 16);
      hole.ox = hole.x - vx * DT;
      hole.oy = hole.y - vy * DT;
      spinVel += clamp(-vx * 0.22, -6, 6);
    }

    frameCamera();
    syncVisuals();
    renderer.render(scene, camera);
    requestAnimationFrame(() => {
      if (!cancelled) setReady(true);
    });

    let raf = 0;
    let last = performance.now();
    function loop(now: number) {
      raf = requestAnimationFrame(loop);
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      acc += dt;
      let steps = 0;
      while (acc >= DT && steps < 3) {
        simulate();
        acc -= DT;
        steps += 1;
      }
      if (acc >= DT) acc = 0;
      syncVisuals();
      renderer.render(scene, camera);
    }
    raf = requestAnimationFrame(loop);

    const ro = new ResizeObserver(() => {
      frameCamera();
      syncVisuals();
      renderer.render(scene, camera);
    });
    ro.observe(stageEl);

    window.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerUp);

    return () => {
      cancelled = true;
      cancelAnimationFrame(raf);
      ro.disconnect();
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerUp);
      cardGeo.dispose();
      strap.geometry.dispose();
      clipGeo.dispose();
      clipMat.dispose();
      strapMap.dispose();
      strapMat.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode) {
        renderer.domElement.parentNode.removeChild(renderer.domElement);
      }
    };
  }, [strapText]);

  return (
    <div
      ref={stageRef}
      className="relative w-full h-screen min-h-[720px] overflow-hidden select-none"
    >
      {/* Hanging Interactive Pass Card Container (Positioned dynamically by 3D rope physics) */}
      <div
        ref={cardDomRef}
        style={{
          position: 'absolute',
          left: 0,
          top: 0,
          zIndex: 15,
          transformOrigin: '50% 0%',
          willChange: 'transform',
          cursor: 'grab',
          opacity: ready ? 1 : 0,
          transition: 'opacity 0.15s ease-out',
        }}
      >
        {children}
      </div>
    </div>
  );
};

export default KernLanyardPass;
