import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

export const CAR_PAINTS = {
  red: { name: 'SCARLET GT', color: 0xe63243, accent: 0xff713b },
  blue: { name: 'VOLT R', color: 0x1388e8, accent: 0x59d9ff },
  black: { name: 'NIGHTFALL', color: 0x202530, accent: 0xffc857 },
  white: { name: 'ICE PHANTOM', color: 0xe9edf2, accent: 0x49cfff },
  yellow: { name: 'SOLAR XR', color: 0xffc52f, accent: 0xff784d },
  neon: { name: 'NEON APEX', color: 0x8cdb21, accent: 0x34f5a1 }
};

const paint = (color, metalness = 0.55) => new THREE.MeshPhysicalMaterial({
  color,
  metalness,
  roughness: 0.24,
  clearcoat: 0.9,
  clearcoatRoughness: 0.18
});

function addMesh(parent, geometry, material, position, castShadow = true) {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(...position);
  mesh.castShadow = castShadow;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

export function setWheelStyle(car, style) {
  const finishes = {
    silver: { color: 0xcbd6e1, metalness: 0.84, roughness: 0.22, emissive: 0x000000 },
    black: { color: 0x242a34, metalness: 0.72, roughness: 0.3, emissive: 0x000000 },
    gold: { color: 0xd4a034, metalness: 0.82, roughness: 0.24, emissive: 0x241300 },
    neon: { color: 0x52e9d8, metalness: 0.7, roughness: 0.2, emissive: 0x07554c }
  };
  const finish = finishes[style];
  if (!finish) throw new RangeError(`Unknown wheel finish: ${style}`);
  for (const material of car.userData.wheelMaterials) {
    material.color.setHex(finish.color);
    material.metalness = finish.metalness;
    material.roughness = finish.roughness;
    material.emissive.setHex(finish.emissive);
  }
}

function footprint(points) {
  const shape = new THREE.Shape();
  shape.moveTo(points[0][0], points[0][1]);
  for (const [x, z] of points.slice(1)) shape.lineTo(x, z);
  shape.closePath();
  return shape;
}

function makeWheel(car, x, z, isFront) {
  const pivot = new THREE.Group();
  pivot.position.set(x, 0.43, z);
  car.add(pivot);
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x101319, roughness: 0.82 });
  const tire = addMesh(pivot, new THREE.CylinderGeometry(0.39, 0.39, 0.3, 24), tireMat, [0, 0, 0]);
  tire.rotation.z = Math.PI / 2;
  const rimMat = new THREE.MeshStandardMaterial({ color: 0xcbd6e1, metalness: 0.84, roughness: 0.22 });
  car.userData.wheelMaterials.push(rimMat);
  for (const side of [-1, 1]) {
    const rim = addMesh(pivot, new THREE.TorusGeometry(0.245, 0.045, 8, 24), rimMat, [side * 0.155, 0, 0], false);
    rim.rotation.y = Math.PI / 2;
    const hub = addMesh(pivot, new THREE.CylinderGeometry(0.11, 0.11, 0.32, 16), rimMat, [0, 0, 0], false);
    hub.rotation.z = Math.PI / 2;
  }
  const spokes = new THREE.InstancedMesh(new THREE.BoxGeometry(0.035, 0.31, 0.045), rimMat, 10);
  const matrix = new THREE.Matrix4();
  for (let sideIndex = 0; sideIndex < 2; sideIndex++) {
    const side = sideIndex === 0 ? -1 : 1;
    for (let spoke = 0; spoke < 5; spoke++) {
      const position = new THREE.Vector3(side * 0.16, 0, 0);
      const rotation = new THREE.Quaternion().setFromEuler(new THREE.Euler(spoke * Math.PI * 0.4, 0, 0));
      matrix.compose(position, rotation, new THREE.Vector3(1, 1, 1));
      spokes.setMatrixAt(sideIndex * 5 + spoke, matrix);
    }
  }
  spokes.castShadow = true;
  pivot.add(spokes);
  car.userData.wheels.push(pivot);
  if (isFront) car.userData.frontWheels.push(pivot);
}

export function createCar(colorKey = 'red', isPlayer = true) {
  const car = new THREE.Group();
  car.userData.wheels = [];
  car.userData.frontWheels = [];
  car.userData.wheelMaterials = [];
  car.userData.brakeLights = [];
  car.userData.boostFlames = [];
  car.userData.animationTime = Math.random() * Math.PI * 2;
  const color = CAR_PAINTS[colorKey] ?? CAR_PAINTS.red;
  const bodyPaint = paint(color.color);
  const accentPaint = paint(color.accent, 0.66);
  const shell = new THREE.Group();
  car.add(shell);
  car.userData.shell = shell;

  addMesh(car, new THREE.BoxGeometry(1.65, 0.31, 3.42), paint(0x161b22, 0.22), [0, 0.51, 0]);
  const body = addMesh(
    shell,
    new THREE.ExtrudeGeometry(footprint([
      [-0.48, -2.02], [0.48, -2.02], [0.77, -1.76], [0.91, -0.86],
      [0.91, 1.2], [0.72, 1.83], [0.48, 2.0], [-0.48, 2.0],
      [-0.72, 1.83], [-0.91, 1.2], [-0.91, -0.86], [-0.77, -1.76]
    ]), { depth: 0.53, bevelEnabled: true, bevelSegments: 3, bevelSize: 0.075, bevelThickness: 0.075 }),
    bodyPaint,
    [0, 1.07, 0]
  );
  body.geometry.rotateX(Math.PI / 2);
  car.userData.paint = bodyPaint;

  addMesh(shell, new THREE.BoxGeometry(1.48, 0.17, 1.08), bodyPaint, [0, 1.06, -1.12]);
  addMesh(shell, new THREE.BoxGeometry(1.72, 0.18, 0.28), paint(0x1b2029, 0.3), [0, 0.61, -1.9]);
  addMesh(shell, new THREE.BoxGeometry(1.78, 0.17, 0.3), paint(0x1b2029, 0.3), [0, 0.58, 1.89]);

  const cabinShape = footprint([
    [-0.43, -0.68], [0.43, -0.68], [0.62, -0.38], [0.62, 0.52],
    [0.43, 0.72], [-0.43, 0.72], [-0.62, 0.52], [-0.62, -0.38]
  ]);
  const cabin = addMesh(
    shell,
    new THREE.ExtrudeGeometry(cabinShape, { depth: 0.5, bevelEnabled: true, bevelSegments: 2, bevelSize: 0.04, bevelThickness: 0.04 }),
    paint(0x172b3b, 0.25),
    [0, 1.62, 0.14]
  );
  cabin.geometry.rotateX(Math.PI / 2);
  const glassMat = new THREE.MeshPhysicalMaterial({ color: 0x8dd8ee, metalness: 0.24, roughness: 0.12, transparent: true, opacity: 0.54, clearcoat: 1 });
  const windshield = addMesh(shell, new THREE.BoxGeometry(1.08, 0.34, 0.055), glassMat, [0, 1.42, -0.53], false);
  windshield.rotation.x = 0.32;
  const rearGlass = addMesh(shell, new THREE.BoxGeometry(1.03, 0.31, 0.05), glassMat, [0, 1.42, 0.84], false);
  rearGlass.rotation.x = -0.35;
  for (const side of [-1, 1]) {
    const sideWindow = addMesh(shell, new THREE.BoxGeometry(0.035, 0.31, 0.82), glassMat, [side * 0.63, 1.43, 0.12], false);
    sideWindow.rotation.x = -0.08;
    addMesh(shell, new THREE.BoxGeometry(0.12, 0.19, 3.05), accentPaint, [side * 0.84, 0.68, 0.02], false);
  }

  for (const x of [-0.58, 0.58]) {
    const headlight = addMesh(shell, new THREE.BoxGeometry(0.42, 0.16, 0.1), new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: 0xc7efff,
      emissiveIntensity: isPlayer ? 2.2 : 1.2
    }), [x, 0.84, -1.96], false);
    headlight.rotation.y = x < 0 ? -0.09 : 0.09;
    const rearLamp = addMesh(shell, new THREE.BoxGeometry(0.48, 0.13, 0.08), new THREE.MeshStandardMaterial({
      color: 0xff2435,
      emissive: 0xc90020,
      emissiveIntensity: 0.8
    }), [x, 0.82, 1.97], false);
    car.userData.brakeLights.push(rearLamp);
  }
  if (isPlayer) {
    for (const x of [-0.58, 0.58]) {
      const headlight = new THREE.SpotLight(0xd5f2ff, 1.2, 34, Math.PI / 8, 0.65, 1.4);
      headlight.position.set(x, 0.88, -1.85);
      headlight.target.position.set(x * 1.15, 0.2, -18);
      car.add(headlight, headlight.target);
    }
  }

  for (const x of [-0.88, 0.88]) {
    makeWheel(car, x, -1.2, true);
    makeWheel(car, x, 1.18, false);
  }

  for (const x of [-0.55, 0.55]) {
    const support = addMesh(shell, new THREE.BoxGeometry(0.09, 0.42, 0.08), paint(0x171b22, 0.15), [x, 1.13, 1.48]);
    support.rotation.x = -0.12;
  }
  addMesh(shell, new THREE.BoxGeometry(1.9, 0.12, 0.23), accentPaint, [0, 1.34, 1.52]);
  addMesh(shell, new THREE.BoxGeometry(1.45, 0.14, 0.34), paint(0x11151a, 0.2), [0, 0.43, 1.48]);

  for (const x of [-0.42, 0.42]) {
    const exhaust = addMesh(car, new THREE.CylinderGeometry(0.09, 0.11, 0.16, 12), paint(0xb8c5d0, 0.88), [x, 0.48, 1.98], false);
    exhaust.rotation.x = Math.PI / 2;
    const flame = addMesh(car, new THREE.ConeGeometry(0.14, 0.72, 12), new THREE.MeshBasicMaterial({
      color: 0x49bfff,
      transparent: true,
      opacity: 0.92
    }), [x, 0.48, 2.36], false);
    flame.rotation.x = Math.PI / 2;
    flame.visible = false;
    car.userData.boostFlames.push(flame);
  }

  car.position.set(0, 0, 4);
  return car;
}

export function setCarColor(car, colorKey) {
  const color = CAR_PAINTS[colorKey];
  if (!color) throw new RangeError(`Unknown car color: ${colorKey}`);
  car.userData.paint.color.setHex(color.color);
  for (const child of car.userData.shell.children) {
    if (child.material?.color?.getHex() === CAR_PAINTS.red.accent ||
        child.material?.color?.getHex() === CAR_PAINTS.blue.accent ||
        child.material?.color?.getHex() === CAR_PAINTS.black.accent ||
        child.material?.color?.getHex() === CAR_PAINTS.white.accent ||
        child.material?.color?.getHex() === CAR_PAINTS.yellow.accent ||
        child.material?.color?.getHex() === CAR_PAINTS.neon.accent) child.material.color.setHex(color.accent);
  }
}

export function animateCarWheels(car, dt, speed, steering = 0, braking = false, boosting = false) {
  for (const wheel of car.userData.wheels) wheel.rotation.x -= dt * speed * 1.55;
  for (const wheel of car.userData.frontWheels) wheel.rotation.y = THREE.MathUtils.damp(wheel.rotation.y, steering * 0.28, 9, dt);
  car.userData.animationTime += dt * (2 + speed);
  car.userData.shell.position.y = Math.sin(car.userData.animationTime * 2.5) * 0.018;
  car.userData.shell.rotation.z = THREE.MathUtils.damp(car.userData.shell.rotation.z, -steering * 0.045, 7, dt);
  car.userData.shell.rotation.x = THREE.MathUtils.damp(car.userData.shell.rotation.x, braking ? 0.025 : boosting ? -0.018 : 0, 5, dt);
  for (const lamp of car.userData.brakeLights) lamp.material.emissiveIntensity = braking ? 3.5 : 0.8;
  for (const flame of car.userData.boostFlames) {
    flame.visible = boosting;
    if (boosting) flame.scale.setScalar(0.82 + Math.random() * 0.5);
  }
}

export function loadGlbModel(url) {
  return new Promise((resolve, reject) => {
    const loader = new GLTFLoader();
    loader.load(url, (gltf) => resolve(gltf.scene), undefined, (error) => {
      reject(new Error(`Unable to load GLB model "${url}": ${error?.message ?? String(error)}`));
    });
  });
}
