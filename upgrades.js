export const UPGRADE_COSTS = [50, 125, 250];

export function purchaseUpgrade(save, type) {
  if (!Object.hasOwn(save.upgrades, type)) throw new RangeError(`Unknown upgrade: ${type}`);
  const level = save.upgrades[type];
  if (level >= UPGRADE_COSTS.length) return { purchased: false, reason: 'maxed' };
  const cost = UPGRADE_COSTS[level];
  if (save.totalCoins < cost) return { purchased: false, reason: 'insufficient', cost };
  save.totalCoins -= cost;
  save.upgrades[type] += 1;
  return { purchased: true, cost, level: save.upgrades[type] };
}

export function createVehicleState(upgrades) {
  const nitroCapacity = 100 + (upgrades.nitro ?? 0) * 20;
  return {
    speed: 0.32,
    accelerationUpgrade: upgrades.engine ?? 0,
    speedUpgrade: upgrades.speed ?? 0,
    velocityX: 0,
    jumpY: 0,
    jumpVelocity: 0,
    nitro: nitroCapacity,
    nitroCapacity,
    engineUpgrade: upgrades.engine,
    nitroUpgrade: upgrades.nitro ?? 0,
    handlingUpgrade: upgrades.handling ?? 0,
    steering: 0,
    boostActive: false
  };
}
