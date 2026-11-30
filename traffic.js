import * as THREE from 'three';
import { createCar, animateCarWheels } from './player.js';

const LANES = [-3.6, 0, 3.6];
const COLORS = ['blue', 'red', 'neon', 'yellow', 'white', 'black'];

export class Traffic {
  constructor(scene) {
    this.scene = scene;
    this.entities = [];
    this.pool = [];
    this.timer = 1.2;
  }

  spawn() {
    const car = this.pool.pop() ?? createCar(COLORS[Math.floor(Math.random() * COLORS.length)], false);
    car.position.set(LANES[Math.floor(Math.random() * LANES.length)] + (Math.random() - 0.5) * 0.35, 0, -145);
    car.rotation.y = Math.PI;
    car.visible = true;
    this.scene.add(car);
    const entity = { mesh: car, passed: false };
    this.entities.push(entity);
  }

  update(dt, worldSpeed, interval) {
    this.timer -= dt;
    if (this.timer <= 0) {
      this.spawn();
      this.timer = interval * (0.78 + Math.random() * 0.48);
    }
    for (let index = this.entities.length - 1; index >= 0; index--) {
      const entity = this.entities[index];
      entity.mesh.position.z += worldSpeed * dt * 0.88;
      animateCarWheels(entity.mesh, dt, worldSpeed, 0, false, false);
      if (entity.mesh.position.z > 24) this.remove(index);
    }
  }

  remove(index) {
    const entity = this.entities[index];
    if (!entity) return;
    this.scene.remove(entity.mesh);
    entity.mesh.visible = false;
    entity.mesh.rotation.set(0, 0, 0);
    this.pool.push(entity.mesh);
    this.entities.splice(index, 1);
  }

  clear() {
    while (this.entities.length) this.remove(this.entities.length - 1);
    this.timer = 1.2;
  }
}
