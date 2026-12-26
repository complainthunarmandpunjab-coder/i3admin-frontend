import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';

interface VantaGlobeBackgroundProps {
  className?: string;
}

export const VantaGlobeBackground: React.FC<VantaGlobeBackgroundProps> = ({ className = '' }) => {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const width = window.innerWidth;
    const height = window.innerHeight;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x041e42); // i3 Deep Navy

    const camera = new THREE.PerspectiveCamera(48, width / height, 0.1, 1000);
    camera.position.set(0, 0.4, 6.2);

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    // 1. Vanta-style Tilted 3D Perspective Floor Grid + Intersection Dots
    const gridGroup = new THREE.Group();
    const gridSize = 26;
    const gridDivs = 22;
    const gridLines = new THREE.GridHelper(gridSize, gridDivs, 0x1d4ed8, 0x1e40af);
    (gridLines.material as THREE.Material).transparent = true;
    (gridLines.material as THREE.Material).opacity = 0.32;
    gridGroup.add(gridLines);

    // Glowing dots at grid intersections
    const dotPositions: number[] = [];
    const step = gridSize / gridDivs;
    const half = gridSize / 2;
    for (let x = -half; x <= half + 0.01; x += step) {
      for (let z = -half; z <= half + 0.01; z += step) {
        dotPositions.push(x, 0.01, z);
      }
    }
    const gridDotsGeo = new THREE.BufferGeometry();
    gridDotsGeo.setAttribute('position', new THREE.Float32BufferAttribute(dotPositions, 3));
    const gridDotsMat = new THREE.PointsMaterial({
      color: 0x38bdf8,
      size: 0.075,
      transparent: true,
      opacity: 0.55
    });
    const gridDots = new THREE.Points(gridDotsGeo, gridDotsMat);
    gridGroup.add(gridDots);

    gridGroup.position.set(0, -1.65, -2.2);
    gridGroup.rotation.x = 0.16;
    gridGroup.rotation.y = -0.38;
    scene.add(gridGroup);

    // 2. Vanta-style 3D Wireframe Globe on the Right
    const globeGroup = new THREE.Group();
    globeGroup.position.set(width >= 768 ? 2.15 : 0, -0.1, 0);
    scene.add(globeGroup);

    // Outer latitude/longitude wireframe sphere
    const outerSphereGeo = new THREE.SphereGeometry(2.05, 22, 16);
    const outerWireGeo = new THREE.WireframeGeometry(outerSphereGeo);
    const outerWireMat = new THREE.LineBasicMaterial({
      color: 0x38bdf8, // Crisp Sky/Cyan matching i3 web accent
      transparent: true,
      opacity: 0.42
    });
    const outerGlobe = new THREE.LineSegments(outerWireGeo, outerWireMat);
    globeGroup.add(outerGlobe);

    // Inner Gold intersecting wireframe sphere
    const innerSphereGeo = new THREE.SphereGeometry(1.45, 14, 10);
    const innerWireGeo = new THREE.WireframeGeometry(innerSphereGeo);
    const innerWireMat = new THREE.LineBasicMaterial({
      color: 0xdf9e04, // i3 Logo Gold
      transparent: true,
      opacity: 0.48
    });
    const innerGlobe = new THREE.LineSegments(innerWireGeo, innerWireMat);
    globeGroup.add(innerGlobe);

    // 3. Radial Spike / Burst Lines shooting out of the Globe (Signature Vanta Globe look)
    const spikeCount = 52;
    const spikePositions: number[] = [];
    for (let i = 0; i < spikeCount; i++) {
      const phi = Math.acos(1 - (2 * (i + 0.5)) / spikeCount);
      const theta = Math.PI * (1 + Math.sqrt(5)) * i;
      const dx = Math.sin(phi) * Math.cos(theta);
      const dy = Math.sin(phi) * Math.sin(theta);
      const dz = Math.cos(phi);

      const innerR = 1.65;
      const outerR = 2.4 + ((i * 37) % 10) * 0.085;
      spikePositions.push(dx * innerR, dy * innerR, dz * innerR);
      spikePositions.push(dx * outerR, dy * outerR, dz * outerR);
    }
    const spikeGeo = new THREE.BufferGeometry();
    spikeGeo.setAttribute('position', new THREE.Float32BufferAttribute(spikePositions, 3));
    const spikeMat = new THREE.LineBasicMaterial({
      color: 0xdf9e04, // Gold spikes
      transparent: true,
      opacity: 0.52
    });
    const spikes = new THREE.LineSegments(spikeGeo, spikeMat);
    globeGroup.add(spikes);

    // Mouse Parallax Tracking
    let mouseX = 0;
    let mouseY = 0;
    const onMouseMove = (e: MouseEvent) => {
      mouseX = (e.clientX / window.innerWidth - 0.5) * 0.55;
      mouseY = (e.clientY / window.innerHeight - 0.5) * 0.35;
    };
    window.addEventListener('mousemove', onMouseMove);

    const onResize = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      globeGroup.position.x = w >= 768 ? 2.15 : 0;
    };
    window.addEventListener('resize', onResize);

    let animId = 0;
    const animate = () => {
      animId = requestAnimationFrame(animate);

      globeGroup.rotation.y += 0.0028;
      globeGroup.rotation.x += (mouseY * 0.45 - globeGroup.rotation.x) * 0.04;
      globeGroup.rotation.z += (-mouseX * 0.25 - globeGroup.rotation.z) * 0.04;

      innerGlobe.rotation.y -= 0.0036;
      innerGlobe.rotation.x += 0.0014;
      gridGroup.rotation.y = -0.38 + mouseX * 0.12;

      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('resize', onResize);
      outerSphereGeo.dispose();
      outerWireGeo.dispose();
      outerWireMat.dispose();
      innerSphereGeo.dispose();
      innerWireGeo.dispose();
      innerWireMat.dispose();
      spikeGeo.dispose();
      spikeMat.dispose();
      gridDotsGeo.dispose();
      gridDotsMat.dispose();
      gridLines.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className={`fixed inset-0 w-full h-full z-0 ${className}`}
    />
  );
};
