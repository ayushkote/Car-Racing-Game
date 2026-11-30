export function getLevel(distance) {
  const level = Math.floor(distance / 500) + 1;
  return {
    level,
    speedMultiplier: Math.min(1 + (level - 1) * 0.1, 1.8),
    trafficInterval: Math.max(0.7, 1.65 - (level - 1) * 0.09),
    obstacleInterval: Math.max(1.05, 2.45 - (level - 1) * 0.1)
  };
}
