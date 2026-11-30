import * as THREE from 'three';

export const MAX_SPEED = 1.65;

export function rechargeNitro(state, amount) {
  state.nitro = THREE.MathUtils.clamp(state.nitro + amount, 0, state.nitroCapacity ?? 100);
  return state.nitro;
}

export function updatePlayerPhysics(player, state, input, dt) {
  const throttle = input.accelerate ? 1 : 0.32;
  const brake = input.brake ? 1 : 0;
  const topSpeed = MAX_SPEED + (state.speedUpgrade ?? 0) * 0.1;
  const acceleration = 0.9 + (state.accelerationUpgrade ?? 0) * 0.16;
  state.speed = THREE.MathUtils.clamp(state.speed + (throttle * acceleration - brake * 1.8 - 0.12) * dt, 0.2, topSpeed);

  const steering = input.steer;
  state.steering = steering;
  const steerScale = (0.72 + state.speed * 0.48) * (1 + (state.handlingUpgrade ?? 0) * 0.12);
  state.velocityX = THREE.MathUtils.damp(state.velocityX, steering * 5.2 * steerScale, 8, dt);
  player.position.x = THREE.MathUtils.clamp(player.position.x + state.velocityX * dt, -4.55, 4.55);
  player.rotation.z = THREE.MathUtils.damp(player.rotation.z, -state.velocityX * 0.035, 7, dt);

  const capacity = state.nitroCapacity ?? 100 + (state.nitroUpgrade ?? 0) * 20;
  if (input.boost && state.nitro > 0) {
    state.boostActive = true;
    state.nitro = Math.max(0, state.nitro - 34 * dt);
  } else {
    state.boostActive = false;
    if (!input.boost) state.nitro = Math.min(capacity, state.nitro + 3.5 * dt);
  }

  if (input.jump && state.jumpY <= 0.02) {
    state.jumpVelocity = 8.2;
    state.jumpY = 0.03;
  }
  state.jumpVelocity -= 20 * dt;
  state.jumpY = Math.max(0, state.jumpY + state.jumpVelocity * dt);
  if (state.jumpY === 0) state.jumpVelocity = 0;
  player.position.y = state.jumpY;
  return state.speed;
}
