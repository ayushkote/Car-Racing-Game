import * as THREE from 'three';

const LANES = [-3.6, 0, 3.6];
const COIN_TYPES = [
  { kind: 'bronze', value: 1, chance: 0.58, color: 0xc77b3f },
  { kind: 'silver', value: 5, chance: 0.28, color: 0xdde8f2 },
  { kind: 'gold', value: 10, chance: 0.14, color: 0xffd24a }
];
const metal = (color) => new THREE.MeshStandardMaterial({ color, metalness: 0.88, roughness: 0.2, emissive: color, emissiveIntensity: 0.18 });

function makeCoin() {
  const group = new THREE.Group();
  const coin = new THREE.Group();
  group.add(coin);
  const faces = COIN_TYPES.map((type) => ({
    ...type,
    material: metal(type.color)
  }));
  for (const side of [-1, 1]) {
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.39, 0.39, 0.11, 24), faces[2].material);
    disc.rotation.x = Math.PI / 2;
    disc.position.z = side * 0.015;
    disc.castShadow = true;
    coin.add(disc);
  }
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.055, 9, 24), faces[2].material);
  coin.add(ring);
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.58, 0.08), new THREE.MeshStandardMaterial({ color: 0xfff0a3, metalness: 0.72, roughness: 0.18 }));
  stripe.position.z = 0.08;
  coin.add(stripe);
  const glow = new THREE.PointLight(0xffc64a, 0.8, 3);
  coin.add(glow);
  return { mesh: group, coin, faces, glow, type: 'coin' };
}

function makeBarrier() {
  const group = new THREE.Group();
  const block = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.92, 0.78), new THREE.MeshStandardMaterial({ color: 0xff8437, roughness: 0.48 }));
  block.position.y = 0.48;
  block.castShadow = true;
  group.add(block);
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(2.22, 0.18, 0.8), new THREE.MeshStandardMaterial({ color: 0x202633, roughness: 0.52 }));
  stripe.position.y = 0.48;
  group.add(stripe);
  return { mesh: group, type: 'barrier' };
}

export class Obstacles {
  constructor(scene) {
    this.scene = scene;
    this.entities = [];
    this.pool = [];
    this.timer = 1.6;
  }

  chooseCoin() {
    const roll = Math.random();
    let threshold = 0;
    return COIN_TYPES.find((type) => {
      threshold += type.chance;
      return roll < threshold;
    }) ?? COIN_TYPES[0];
  }

  spawn() {
    const isCoin = Math.random() < 0.48;
    const requestedType = isCoin ? 'coin' : 'barrier';
    const poolIndex = this.pool.findIndex((entry) => entry.type === requestedType);
    const entity = poolIndex >= 0 ? this.pool.splice(poolIndex, 1)[0] : isCoin ? makeCoin() : makeBarrier();

    if (isCoin) {
      const coinType = this.chooseCoin();
      entity.value = coinType.value;
      entity.kind = coinType.kind;
      const selectedFace = entity.faces.find((face) => face.kind === coinType.kind);
      for (const child of entity.coin.children) {
        if (child.material?.color) child.material = selectedFace.material;
      }
      entity.coin.position.y = 1.28;
      entity.coin.rotation.set(Math.PI / 2, 0, 0);
      entity.mesh.scale.setScalar(1);
      entity.collected = false;
      entity.pickupTimer = 0;
      entity.floatTime = Math.random() * Math.PI * 2;
    }

    entity.mesh.position.set(LANES[Math.floor(Math.random() * LANES.length)], 0, -145);
    entity.mesh.visible = true;
    this.scene.add(entity.mesh);
    this.entities.push(entity);
  }

  update(dt, worldSpeed, interval) {
    this.timer -= dt;
    if (this.timer <= 0) {
      this.spawn();
      this.timer = interval * (0.8 + Math.random() * 0.45);
    }
    for (let index = this.entities.length - 1; index >= 0; index--) {
      const entity = this.entities[index];
      entity.mesh.position.z += worldSpeed * dt;
      if (entity.type === 'coin') {
        if (entity.collected) {
          entity.pickupTimer -= dt;
          entity.mesh.scale.setScalar(Math.max(0.01, entity.pickupTimer / 0.16));
          if (entity.pickupTimer <= 0) this.remove(index);
        } else {
          entity.floatTime += dt * 2.4;
          entity.coin.rotation.y += dt * 3.4;
          entity.coin.position.y = 1.28 + Math.sin(entity.floatTime) * 0.12;
        }
      }
      if (entity.mesh.position.z > 24) this.remove(index);
    }
  }

  remove(index) {
    const [entity] = this.entities.splice(index, 1);
    if (!entity) return;
    this.scene.remove(entity.mesh);
    entity.mesh.visible = false;
    this.pool.push(entity);
  }

  clear() {
    while (this.entities.length) this.remove(this.entities.length - 1);
    this.timer = 1.6;
  }
}
