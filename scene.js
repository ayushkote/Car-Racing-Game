import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const material = (color, roughness = 0.8, metalness = 0) => new THREE.MeshStandardMaterial({ color, roughness, metalness });

export function createWorld(canvas) {
  const isMobile = window.innerWidth <= 700;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !isMobile, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobile ? 1.25 : 1.5));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x9bdcff);
  scene.fog = new THREE.Fog(0x9bdcff, 55, 190);
  const environmentGenerator = new THREE.PMREMGenerator(renderer);
  scene.environment = environmentGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
  environmentGenerator.dispose();
  scene.add(new THREE.HemisphereLight(0xe4f6ff, 0x45513f, 2.1));

  const sun = new THREE.DirectionalLight(0xfff2d5, 2.3);
  sun.position.set(-12, 20, 10);
  sun.castShadow = true;
  sun.shadow.mapSize.set(isMobile ? 512 : 1024, isMobile ? 512 : 1024);
  sun.shadow.camera.left = -20;
  sun.shadow.camera.right = 20;
  sun.shadow.camera.top = 24;
  sun.shadow.camera.bottom = -24;
  scene.add(sun);

  const grass = new THREE.Mesh(new THREE.PlaneGeometry(600, 600), material(0x37784d));
  grass.rotation.x = -Math.PI / 2;
  grass.position.set(0, -0.13, -100);
  grass.receiveShadow = true;
  scene.add(grass);

  const asphaltPixels = new Uint8Array(128 * 128 * 4);
  for (let i = 0; i < 128 * 128; i++) {
    const grain = 38 + Math.random() * 18;
    asphaltPixels[i * 4] = grain;
    asphaltPixels[i * 4 + 1] = grain + 1;
    asphaltPixels[i * 4 + 2] = grain + 3;
    asphaltPixels[i * 4 + 3] = 255;
  }
  const asphalt = new THREE.DataTexture(asphaltPixels, 128, 128, THREE.RGBAFormat);
  asphalt.colorSpace = THREE.SRGBColorSpace;
  asphalt.wrapS = THREE.RepeatWrapping;
  asphalt.wrapT = THREE.RepeatWrapping;
  asphalt.repeat.set(2, 28);
  asphalt.needsUpdate = true;
  const asphaltMat = material(0x858891, 0.88);
  asphaltMat.map = asphalt;
  const road = new THREE.Mesh(new THREE.PlaneGeometry(12, 280), asphaltMat);
  road.rotation.x = -Math.PI / 2;
  road.position.set(0, 0, -110);
  road.receiveShadow = true;
  scene.add(road);

  const roadDetails = [];
  for (let z = -235; z < 22; z += 12) {
    for (const x of [-2, 2]) {
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.025, 5), material(0xe6e8ee));
      stripe.position.set(x, 0.025, z);
      scene.add(stripe);
      roadDetails.push({ mesh: stripe, reset: 260 });
    }
  }
  for (const x of [-6.05, 6.05]) {
    const edge = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.04, 280), material(0xffcf5a));
    edge.position.set(x, 0.03, -110);
    scene.add(edge);
  }

  const scenery = [];
  const roadsideLights = [];
  for (let z = -200; z < 22; z += 45) {
    for (const side of [-1, 1]) {
      const post = new THREE.Group();
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.13, 6, 8), material(0x333d4b, 0.55));
      pole.position.y = 3;
      post.add(pole);
      const arm = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.11, 0.12), material(0x333d4b, 0.55));
      arm.position.set(-side * 0.72, 5.85, 0);
      post.add(arm);
      const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.12, 0.3), new THREE.MeshStandardMaterial({
        color: 0xffe6a1,
        emissive: 0xffd06a,
        emissiveIntensity: 1.6
      }));
      lamp.position.set(-side * 1.35, 5.77, 0);
      post.add(lamp);
      post.position.set(side * 7.8, 0, z);
      scene.add(post);
      scenery.push(post);
      roadsideLights.push(lamp);
    }
  }

  const signCanvas = document.createElement('canvas');
  signCanvas.width = 256;
  signCanvas.height = 128;
  const signContext = signCanvas.getContext('2d');
  signContext.fillStyle = '#101a2b';
  signContext.fillRect(0, 0, 256, 128);
  signContext.strokeStyle = '#ffd05a';
  signContext.lineWidth = 8;
  signContext.strokeRect(5, 5, 246, 118);
  signContext.fillStyle = '#ffffff';
  signContext.font = 'bold 33px Arial';
  signContext.textAlign = 'center';
  signContext.fillText('NEON RUN', 128, 58);
  signContext.fillStyle = '#ffd05a';
  signContext.font = 'bold 18px Arial';
  signContext.fillText('NEXT EXIT 500 M', 128, 91);
  const signTexture = new THREE.CanvasTexture(signCanvas);
  const signMaterial = new THREE.MeshStandardMaterial({ map: signTexture, metalness: 0.12, roughness: 0.42, emissive: 0x18202a });
  for (let index = 0; index < 4; index++) {
    const sign = new THREE.Group();
    const side = index % 2 === 0 ? -1 : 1;
    for (const x of [-0.9, 0.9]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 3.1, 8), material(0x485261, 0.5));
      post.position.set(x, 1.55, 0);
      sign.add(post);
    }
    const board = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.25, 0.16), signMaterial);
    board.position.y = 3.2;
    board.castShadow = true;
    sign.add(board);
    sign.position.set(side * 8.6, 0, -85 - index * 75);
    sign.rotation.y = side < 0 ? -0.08 : 0.08;
    scene.add(sign);
    scenery.push(sign);
  }

  const mountains = [];
  for (const side of [-1, 1]) {
    for (let index = 0; index < 5; index++) {
      const mountain = new THREE.Mesh(
        new THREE.ConeGeometry(12 + Math.random() * 8, 28 + Math.random() * 18, 5),
        material(side < 0 ? 0x647b80 : 0x71858d)
      );
      mountain.position.set(side * (28 + index * 6), 8, -150 - index * 10);
      mountain.rotation.y = Math.random() * Math.PI;
      scene.add(mountain);
      mountains.push(mountain);
    }
  }

  for (let z = -220; z < 20; z += 17) {
    for (const side of [-1, 1]) {
      const tree = new THREE.Group();
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.24, 1.6, 7), material(0x735033));
      trunk.position.y = 0.8;
      tree.add(trunk);
      const crown = new THREE.Mesh(new THREE.ConeGeometry(1.2, 3.2, 8), material(side < 0 ? 0x145b40 : 0x1e744a));
      crown.position.y = 2.65;
      tree.add(crown);
      tree.position.set(side * (9 + Math.random() * 5), 0, z - Math.random() * 8);
      tree.traverse((child) => { if (child.isMesh) child.castShadow = true; });
      scene.add(tree);
      scenery.push(tree);

      if (z % 34 === 0) {
        const height = 4 + Math.random() * 5;
        const building = new THREE.Mesh(
          new THREE.BoxGeometry(2.6, height, 2.6),
          material(side < 0 ? 0x8190a3 : 0x707c91)
        );
        building.position.set(side * (15 + Math.random() * 4), height / 2 - 0.05, z - 10);
        scene.add(building);
        scenery.push(building);
      }
    }
  }

  const rainPositions = new Float32Array(360 * 2 * 3);
  for (let drop = 0; drop < 360; drop++) {
    const index = drop * 6;
    rainPositions[index] = (Math.random() - 0.5) * 46;
    rainPositions[index + 1] = Math.random() * 25;
    rainPositions[index + 2] = -Math.random() * 220 + 20;
    rainPositions[index + 3] = rainPositions[index] - 0.18;
    rainPositions[index + 4] = rainPositions[index + 1] - 0.7;
    rainPositions[index + 5] = rainPositions[index + 2];
  }
  const rainGeometry = new THREE.BufferGeometry();
  rainGeometry.setAttribute('position', new THREE.BufferAttribute(rainPositions, 3));
  const rain = new THREE.LineSegments(rainGeometry, new THREE.LineBasicMaterial({ color: 0xb5dcff, transparent: true, opacity: 0.36 }));
  rain.visible = false;
  scene.add(rain);

  const environments = {
    day: { sky: 0x9bdcff, ground: 0x45513f, sun: 2.3, hemi: 2.1, fogNear: 55, fogFar: 190 },
    night: { sky: 0x101b38, ground: 0x171d2d, sun: 0.3, hemi: 0.65, fogNear: 30, fogFar: 150 },
    rain: { sky: 0x596a80, ground: 0x303d45, sun: 0.75, hemi: 1.05, fogNear: 28, fogFar: 125 },
    fog: { sky: 0xaab5ba, ground: 0x4e5e5e, sun: 1.0, hemi: 1.2, fogNear: 14, fogFar: 72 }
  };
  let environmentMode = 'day';

  return {
    scene,
    renderer,
    roadDetails,
    scenery,
    update(dt, worldSpeed) {
      for (const detail of roadDetails) {
        detail.mesh.position.z += worldSpeed * dt;
        if (detail.mesh.position.z > 22) detail.mesh.position.z -= detail.reset;
      }
      for (const item of scenery) {
        item.position.z += worldSpeed * dt;
        if (item.position.z > 28) item.position.z -= 250;
      }
      if (environmentMode === 'rain') {
        const positions = rain.geometry.attributes.position;
        for (let index = 0; index < positions.count; index += 2) {
          const y = positions.getY(index) - 36 * dt;
          if (y < 0) {
            const x = (Math.random() - 0.5) * 46;
            const z = -Math.random() * 220 + 20;
            positions.setXYZ(index, x, 24, z);
            positions.setXYZ(index + 1, x - 0.18, 23.3, z);
          } else {
            positions.setY(index, y);
            positions.setY(index + 1, y - 0.7);
          }
        }
        positions.needsUpdate = true;
      }
    },
    setEnvironment(mode) {
      const preset = environments[mode];
      if (!preset) throw new RangeError(`Unknown environment: ${mode}`);
      environmentMode = mode;
      scene.background.setHex(preset.sky);
      scene.fog.color.setHex(preset.sky);
      scene.fog.near = preset.fogNear;
      scene.fog.far = preset.fogFar;
      sun.intensity = preset.sun;
      grass.material.color.setHex(preset.ground);
      asphaltMat.color.setHex(mode === 'night' ? 0x9ba9c0 : 0x858891);
      scene.children.find((child) => child.isHemisphereLight).intensity = preset.hemi;
      rain.visible = mode === 'rain';
      for (const lamp of roadsideLights) lamp.material.emissiveIntensity = mode === 'night' ? 3.2 : 1.2;
      for (const mountain of mountains) mountain.visible = mode !== 'fog';
    },
    resize() {
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, window.innerWidth <= 700 ? 1.25 : 1.5));
      renderer.setSize(window.innerWidth, window.innerHeight);
    },
    render(camera) {
      renderer.render(scene, camera);
    }
  };
}
