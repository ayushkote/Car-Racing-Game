import * as THREE from 'three';

export function createFollowCamera(aspect) {
  const camera = new THREE.PerspectiveCamera(58, aspect, 0.1, 280);
  camera.position.set(0, 7.3, 14.5);
  camera.lookAt(0, 1, -12);
  return camera;
}

export function updateFollowCamera(camera, player, dt, shake = 0, preview = false, time = 0) {
  if (preview) {
    camera.position.x = THREE.MathUtils.damp(camera.position.x, 0, 3, dt);
    camera.position.y = THREE.MathUtils.damp(camera.position.y, 4.1, 3, dt);
    camera.position.z = THREE.MathUtils.damp(camera.position.z, 14, 3, dt);
    camera.lookAt(0, 0.8, player.position.z);
    return;
  }
  const targetX = player.position.x * 0.32;
  camera.position.x = THREE.MathUtils.damp(camera.position.x, targetX + Math.sin(time * 48) * shake * 0.12, 2.5, dt);
  camera.position.y = THREE.MathUtils.damp(camera.position.y, 7.3 + Math.sin(time * 36) * shake, 4, dt);
  camera.lookAt(player.position.x * 0.15, 1.1 + shake * 0.3, -12);
}
