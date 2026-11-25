import { useEffect, useRef } from 'react';
import * as THREE from 'three';

interface Headphone3DCanvasProps {
  scrollProgress: number;
  className?: string;
}

function createStudioEnvironment(renderer: THREE.WebGLRenderer) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();

  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color('#211306');

  // Warm champagne key panel (upper front-left)
  const keyPanel = new THREE.Mesh(
    new THREE.PlaneGeometry(10, 10),
    new THREE.MeshBasicMaterial({ color: new THREE.Color('#E3CBBF').multiplyScalar(2.4), side: THREE.DoubleSide })
  );
  keyPanel.position.set(-6, 5, 6);
  keyPanel.lookAt(0, 0, 0);
  envScene.add(keyPanel);

  // Soft brushed taupe overhead fill strip
  const topStrip = new THREE.Mesh(
    new THREE.PlaneGeometry(14, 4),
    new THREE.MeshBasicMaterial({ color: new THREE.Color('#BEA18E').multiplyScalar(1.8), side: THREE.DoubleSide })
  );
  topStrip.position.set(0, 8, 2);
  topStrip.lookAt(0, 0, 0);
  envScene.add(topStrip);

  // Velvet crimson rim reflection (rear-right)
  const crimsonRim = new THREE.Mesh(
    new THREE.PlaneGeometry(9, 9),
    new THREE.MeshBasicMaterial({ color: new THREE.Color('#9B2E41').multiplyScalar(2.2), side: THREE.DoubleSide })
  );
  crimsonRim.position.set(6, 2, -6);
  crimsonRim.lookAt(0, 0, 0);
  envScene.add(crimsonRim);

  // Deep oxblood warm bounce (left rear)
  const oxbloodFill = new THREE.Mesh(
    new THREE.PlaneGeometry(8, 8),
    new THREE.MeshBasicMaterial({ color: new THREE.Color('#510000').multiplyScalar(2.0), side: THREE.DoubleSide })
  );
  oxbloodFill.position.set(-6, -2, -5);
  oxbloodFill.lookAt(0, 0, 0);
  envScene.add(oxbloodFill);

  const envRT = pmrem.fromScene(envScene, 0.04);
  pmrem.dispose();

  keyPanel.geometry.dispose();
  (keyPanel.material as THREE.Material).dispose();
  topStrip.geometry.dispose();
  (topStrip.material as THREE.Material).dispose();
  crimsonRim.geometry.dispose();
  (crimsonRim.material as THREE.Material).dispose();
  oxbloodFill.geometry.dispose();
  (oxbloodFill.material as THREE.Material).dispose();

  return envRT;
}

function createMicroGrainTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const img = ctx.createImageData(128, 128);
    for (let i = 0; i < img.data.length; i += 4) {
      const n = 118 + Math.floor(Math.random() * 20);
      img.data[i] = n;
      img.data[i + 1] = n;
      img.data[i + 2] = n;
      img.data[i + 3] = 255;
    }
    ctx.putImageData(img, 0, 0);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 4);
  return tex;
}

function buildHeadphoneAssembly(grainTex: THREE.CanvasTexture) {
  const root = new THREE.Group();
  const disposables: Array<{ dispose: () => void }> = [grainTex];

  // Shared luxury materials matching the 5-color palette
  const brushedChampagneMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#BEA18E'),
    metalness: 0.9,
    roughness: 0.24,
    bumpMap: grainTex,
    bumpScale: 0.004,
  });

  const brightChampagneMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#E3CBBF'),
    metalness: 0.94,
    roughness: 0.16,
  });

  const matteLeatherMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#18110c'),
    roughness: 0.56,
    metalness: 0.05,
    bumpMap: grainTex,
    bumpScale: 0.008,
    clearcoat: 0.15,
    clearcoatRoughness: 0.45,
  });

  const satinShellMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#140d09'),
    roughness: 0.34,
    metalness: 0.12,
    clearcoat: 0.55,
    clearcoatRoughness: 0.24,
  });

  const crimsonAccentMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#9B2E41'),
    metalness: 0.65,
    roughness: 0.28,
  });

  const innerMeshMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#0c0704'),
    roughness: 0.85,
    metalness: 0.05,
  });

  disposables.push(
    brushedChampagneMat,
    brightChampagneMat,
    matteLeatherMat,
    satinShellMat,
    crimsonAccentMat,
    innerMeshMat
  );

  // 1. Sculpted Headband Arch (using smooth CatmullRom spline)
  const archPoints: THREE.Vector3[] = [];
  const archSteps = 32;
  for (let i = 0; i <= archSteps; i++) {
    const t = i / archSteps;
    const angle = Math.PI * 0.14 + t * Math.PI * 0.72; // ~25 deg to ~155 deg
    const rx = 1.06;
    const ry = 1.18;
    archPoints.push(new THREE.Vector3(-Math.cos(angle) * rx, Math.sin(angle) * ry + 0.12, 0));
  }
  const archCurve = new THREE.CatmullRomCurve3(archPoints);
  const headbandOuterGeo = new THREE.TubeGeometry(archCurve, 64, 0.125, 24, false);
  // Flatten Z/X slightly for ergonomic wide-band silhouette
  headbandOuterGeo.scale(1, 1, 1.45);
  disposables.push(headbandOuterGeo);

  const headbandMesh = new THREE.Mesh(headbandOuterGeo, matteLeatherMat);
  root.add(headbandMesh);

  // Thin inner cushion curve underneath headband
  const innerPoints = archPoints.map(
    (p) => new THREE.Vector3(p.x * 0.96, p.y - 0.035, p.z)
  );
  const innerCurve = new THREE.CatmullRomCurve3(innerPoints);
  const headbandInnerGeo = new THREE.TubeGeometry(innerCurve, 48, 0.088, 20, false);
  headbandInnerGeo.scale(1, 1, 1.15);
  disposables.push(headbandInnerGeo);
  root.add(new THREE.Mesh(headbandInnerGeo, matteLeatherMat));

  // Build symmetric left (-1) and right (+1) earcup + yoke assemblies
  const createEarAssembly = (side: -1 | 1) => {
    const assembly = new THREE.Group();

    const tip = side === -1 ? archPoints[0] : archPoints[archPoints.length - 1];
    const collarGeo = new THREE.CylinderGeometry(0.115, 0.105, 0.17, 28);
    disposables.push(collarGeo);
    const collar = new THREE.Mesh(collarGeo, brushedChampagneMat);
    collar.position.set(tip.x, tip.y - 0.02, 0);
    collar.rotation.z = side * -0.34;
    collar.scale.set(1, 1, 1.38);
    assembly.add(collar);

    // Sleek telescopic slider stem
    const stemTopY = tip.y - 0.08;
    const yokeHubY = 0.24;
    const stemLen = Math.max(0.24, stemTopY - yokeHubY);
    const stemGeo = new THREE.CylinderGeometry(0.036, 0.036, stemLen, 20);
    disposables.push(stemGeo);
    const stem = new THREE.Mesh(stemGeo, brightChampagneMat);
    stem.position.set(side * 1.0, (stemTopY + yokeHubY) / 2, 0);
    stem.rotation.z = side * -0.08;
    assembly.add(stem);

    // Yoke hub joint
    const hubGeo = new THREE.SphereGeometry(0.052, 20, 20);
    disposables.push(hubGeo);
    const hub = new THREE.Mesh(hubGeo, brushedChampagneMat);
    hub.position.set(side * 1.02, yokeHubY, 0);
    assembly.add(hub);

    // Front & back curved yoke arms wrapping outside earcup to Z pivots
    const cupCenterX = side * 0.84;
    const cupCenterY = -0.22;
    const pivotZ = 0.45;
    const pivotX = cupCenterX + side * 0.04;

    ([1, -1] as const).forEach((zSign) => {
      const armCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(side * 1.02, yokeHubY, 0),
        new THREE.Vector3(side * 1.06, 0.1, zSign * 0.28),
        new THREE.Vector3(side * 1.01, -0.08, zSign * 0.49),
        new THREE.Vector3(pivotX + side * 0.06, cupCenterY, zSign * pivotZ),
      ]);
      const armGeo = new THREE.TubeGeometry(armCurve, 28, 0.028, 16, false);
      disposables.push(armGeo);
      assembly.add(new THREE.Mesh(armGeo, brushedChampagneMat));

      // Swivel pivot pin connecting yoke arm into cup housing
      const pinGeo = new THREE.CylinderGeometry(0.038, 0.038, 0.09, 20);
      disposables.push(pinGeo);
      const pin = new THREE.Mesh(pinGeo, brightChampagneMat);
      pin.rotation.x = Math.PI / 2;
      pin.position.set(pivotX, cupCenterY, zSign * (pivotZ - 0.02));
      assembly.add(pin);
    });

    // Earcup Pivot Group (canted gently inward ergonomically)
    const cupGroup = new THREE.Group();
    cupGroup.position.set(cupCenterX, cupCenterY, 0);
    cupGroup.rotation.z = side * 0.14;
    cupGroup.rotation.y = side * -0.08;

    // Orient cup along X axis so outer face points toward side (-1 or +1)
    const cupAlign = new THREE.Group();
    cupAlign.rotation.z = side * (-Math.PI / 2);

    // Oval proportions: vertical height = 1.22 (local X before rotation), depth = 0.96 (local Z)
    // 1. Plush Oval Leather Ear Cushion
    const cushionGeo = new THREE.TorusGeometry(0.39, 0.13, 32, 64);
    disposables.push(cushionGeo);
    const cushion = new THREE.Mesh(cushionGeo, matteLeatherMat);
    cushion.rotation.x = Math.PI / 2;
    cushion.scale.set(1.22, 0.96, 0.88);
    cushion.position.y = -0.11;
    cupAlign.add(cushion);

    // 2. Inner Acoustic Driver Recessed Disc
    const innerDiscGeo = new THREE.CylinderGeometry(0.35, 0.35, 0.05, 48);
    disposables.push(innerDiscGeo);
    const innerDisc = new THREE.Mesh(innerDiscGeo, innerMeshMat);
    innerDisc.scale.set(1.22, 1, 0.96);
    innerDisc.position.y = -0.05;
    cupAlign.add(innerDisc);

    // 3. Outer Acoustic Leather/Satin Cup Housing
    const housingGeo = new THREE.CylinderGeometry(0.42, 0.45, 0.2, 56);
    disposables.push(housingGeo);
    const housing = new THREE.Mesh(housingGeo, satinShellMat);
    housing.scale.set(1.22, 1, 0.96);
    housing.position.y = 0.03;
    cupAlign.add(housing);

    // 4. Precision Brushed Champagne Aluminum Outer Bezel Ring
    const bezelGeo = new THREE.TorusGeometry(0.365, 0.04, 28, 64);
    disposables.push(bezelGeo);
    const bezel = new THREE.Mesh(bezelGeo, brushedChampagneMat);
    bezel.rotation.x = Math.PI / 2;
    bezel.scale.set(1.22, 0.96, 1.05);
    bezel.position.y = 0.145;
    cupAlign.add(bezel);

    // 5. Fine Crimson Micro-Accent Trim Ring
    const accentGeo = new THREE.TorusGeometry(0.33, 0.009, 16, 64);
    disposables.push(accentGeo);
    const accent = new THREE.Mesh(accentGeo, crimsonAccentMat);
    accent.rotation.x = Math.PI / 2;
    accent.scale.set(1.22, 0.96, 1);
    accent.position.y = 0.172;
    cupAlign.add(accent);

    // 6. Smooth Satin Domed Faceplate Cap
    const capGeo = new THREE.CylinderGeometry(0.325, 0.33, 0.035, 56);
    disposables.push(capGeo);
    const cap = new THREE.Mesh(capGeo, satinShellMat);
    cap.scale.set(1.22, 1, 0.96);
    cap.position.y = 0.165;
    cupAlign.add(cap);

    cupGroup.add(cupAlign);
    assembly.add(cupGroup);
    return assembly;
  };

  root.add(createEarAssembly(-1));
  root.add(createEarAssembly(1));

  return {
    root,
    dispose: () => {
      disposables.forEach((d) => d.dispose());
    },
  };
}

export function Headphone3DCanvas({ scrollProgress, className = '' }: Headphone3DCanvasProps) {
  const mountRef = useRef<HTMLDivElement>(null);
  const progressRef = useRef(scrollProgress);

  useEffect(() => {
    progressRef.current = scrollProgress;
  }, [scrollProgress]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.25;
    renderer.setClearColor(0x000000, 0);
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const envRT = createStudioEnvironment(renderer);
    scene.environment = envRT.texture;

    const camera = new THREE.PerspectiveCamera(
      34,
      container.clientWidth / Math.max(container.clientHeight, 1),
      0.1,
      50
    );
    camera.position.set(0, 0.26, 4.45);

    // Studio key, champagne rim, and crimson fill lights (zero black ground plane -> zero black shadow)
    const ambient = new THREE.AmbientLight('#E3CBBF', 0.45);
    scene.add(ambient);

    const keyLight = new THREE.DirectionalLight('#E3CBBF', 2.4);
    keyLight.position.set(-4, 5, 5);
    scene.add(keyLight);

    const rimCrimson = new THREE.DirectionalLight('#9B2E41', 2.2);
    rimCrimson.position.set(4.5, 1.5, -4);
    scene.add(rimCrimson);

    const fillChampagne = new THREE.DirectionalLight('#BEA18E', 1.3);
    fillChampagne.position.set(3.5, -2.5, 3);
    scene.add(fillChampagne);

    const grainTex = createMicroGrainTexture();
    const headphone = buildHeadphoneAssembly(grainTex);
    headphone.root.rotation.order = 'YXZ';
    scene.add(headphone.root);

    let pointerX = 0;
    let pointerY = 0;
    const onPointerMove = (e: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      pointerX = ((e.clientX - rect.left) / Math.max(rect.width, 1) - 0.5) * 2;
      pointerY = ((e.clientY - rect.top) / Math.max(rect.height, 1) - 0.5) * 2;
    };
    window.addEventListener('pointermove', onPointerMove, { passive: true });

    const resizeObserver = new ResizeObserver(() => {
      if (!container) return;
      const w = container.clientWidth;
      const h = Math.max(container.clientHeight, 1);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    resizeObserver.observe(container);

    let animId = 0;
    const clock = new THREE.Clock();
    let currentRotY = -0.55;
    let currentRotX = 0.14;
    let currentRotZ = -0.06;

    const animate = () => {
      animId = requestAnimationFrame(animate);
      const t = clock.getElapsedTime();
      const p = progressRef.current;

      // Full continuous 3D rotation driven by scroll + subtle pointer responsiveness
      const targetRotY = -0.55 + p * Math.PI * 1.8 + pointerX * 0.22;
      const targetRotX = 0.14 - p * 0.24 + pointerY * 0.12 + Math.sin(t * 0.8) * 0.03;
      const targetRotZ = -0.06 + Math.sin(p * Math.PI) * 0.12;

      currentRotY += (targetRotY - currentRotY) * 0.075;
      currentRotX += (targetRotX - currentRotX) * 0.075;
      currentRotZ += (targetRotZ - currentRotZ) * 0.075;

      headphone.root.rotation.set(currentRotX, currentRotY, currentRotZ);
      headphone.root.position.y = Math.sin(t * 1.25) * 0.06;

      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(animId);
      resizeObserver.disconnect();
      window.removeEventListener('pointermove', onPointerMove);
      headphone.dispose();
      envRT.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div
      ref={mountRef}
      className={`w-full h-full ${className}`}
      aria-label="Interactive 3D EchoSense headphones model"
    />
  );
}
