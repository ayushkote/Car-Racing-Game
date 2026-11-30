import * as THREE from 'three';

export class CollisionEffects {
  constructor(scene) {
    this.scene = scene;
    this.particles = [];
  }

  check(player, traffic, obstacles, jumpY) {
    for (let index = 0; index < traffic.entities.length; index++) {
      const car = traffic.entities[index].mesh;
      if (Math.abs(player.position.x - car.position.x) < 1.5 && Math.abs(4 - car.position.z) < 2.45) {
        return { type: 'crash', x: car.position.x, z: car.position.z };
      }
    }
    for (let index = obstacles.entities.length - 1; index >= 0; index--) {
      const obstacle = obstacles.entities[index];
      if (Math.abs(player.position.x - obstacle.mesh.position.x) > (obstacle.type === 'coin' ? 1.1 : 1.55)) continue;
      if (Math.abs(4 - obstacle.mesh.position.z) > 2.05) continue;
      if (obstacle.type === 'coin') {
        if (obstacle.collected) continue;
        obstacle.collected = true;
        obstacle.pickupTimer = 0.16;
        return { type: 'coin', value: obstacle.value, kind: obstacle.kind, position: obstacle.mesh.position.clone() };
      }
      if (jumpY < 1.15) return { type: 'crash', x: obstacle.mesh.position.x, z: obstacle.mesh.position.z };
    }
    return null;
  }

  burst(position, color = 0xffa84a) {
    const geometry = new THREE.BufferGeometry();
    const count = 34;
    const positions = new Float32Array(count * 3);
    const velocities = [];
    for (let i = 0; i < count; i++) {
      positions[i * 3] = position.x;
      positions[i * 3 + 1] = position.y + 0.5;
      positions[i * 3 + 2] = position.z;
      velocities.push(new THREE.Vector3((Math.random() - 0.5) * 8, Math.random() * 7, (Math.random() - 0.5) * 8));
    }
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const material = new THREE.PointsMaterial({ color, size: 0.2, transparent: true, opacity: 1 });
    const points = new THREE.Points(geometry, material);
    this.scene.add(points);
    this.particles.push({ points, velocities, life: 0.8 });
  }

  update(dt) {
    for (let index = this.particles.length - 1; index >= 0; index--) {
      const particle = this.particles[index];
      particle.life -= dt;
      const positions = particle.points.geometry.attributes.position;
      for (let i = 0; i < particle.velocities.length; i++) {
        const velocity = particle.velocities[i];
        velocity.y -= 9 * dt;
        positions.setXYZ(i, positions.getX(i) + velocity.x * dt, positions.getY(i) + velocity.y * dt, positions.getZ(i) + velocity.z * dt);
      }
      positions.needsUpdate = true;
      particle.points.material.opacity = Math.max(0, particle.life / 0.8);
      if (particle.life <= 0) {
        this.scene.remove(particle.points);
        particle.points.geometry.dispose();
        particle.points.material.dispose();
        this.particles.splice(index, 1);
      }
    }
  }
}
