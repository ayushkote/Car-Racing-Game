import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { rechargeNitro, updatePlayerPhysics } from '../src/physics.js';
import { Score } from '../src/score.js';
import { createVehicleState, purchaseUpgrade } from '../src/upgrades.js';
import { claimAchievements } from '../src/progression.js';
import { loadSave, saveData } from '../src/storage.js';
import { createCar, setCarColor, setWheelStyle, animateCarWheels } from '../src/player.js';
import { Controls } from '../src/controls.js';

test('steering, acceleration, brake and nitro update the vehicle state', () => {
  const player = new THREE.Group();
  const state = createVehicleState({ engine: 1, nitro: 1, handling: 1 });
  const initialSpeed = state.speed;

  updatePlayerPhysics(player, state, { steer: 1, accelerate: true, brake: false, boost: true, jump: true }, 0.1);
  assert.ok(state.speed > initialSpeed);
  assert.ok(player.position.x > 0);
  assert.ok(state.jumpY > 0);
  assert.ok(state.nitro < state.nitroCapacity);
  assert.equal(state.boostActive, true);

  const boostedNitro = state.nitro;
  for (let frame = 0; frame < 80; frame++) {
    updatePlayerPhysics(player, state, { steer: 0, accelerate: false, brake: true, boost: true, jump: false }, 0.05);
  }
  assert.equal(state.boostActive, false);
  assert.equal(state.nitro, 0);
  assert.ok(state.speed < initialSpeed + 0.5);
  assert.ok(boostedNitro > state.nitro);
  assert.ok(rechargeNitro(state, 20) > 0);
  assert.equal(rechargeNitro(state, 500), state.nitroCapacity);
});

test('coin values and traffic bonuses contribute to the run score', () => {
  const score = new Score();
  score.update(1, 1);
  score.collectCoin(1);
  score.collectCoin(5);
  score.collectCoin(10);
  score.passTraffic();
  score.update(0, 1);

  assert.equal(score.coins, 16);
  assert.equal(score.score, 1825);
});

test('upgrade purchases spend banked coins and respect level caps', () => {
  const save = { totalCoins: 500, upgrades: { engine: 0, speed: 0, nitro: 0, handling: 0 } };
  assert.deepEqual(purchaseUpgrade(save, 'engine'), { purchased: true, cost: 50, level: 1 });
  assert.equal(save.totalCoins, 450);
  assert.deepEqual(purchaseUpgrade(save, 'speed'), { purchased: true, cost: 50, level: 1 });
  assert.equal(save.totalCoins, 400);
  save.upgrades.engine = 3;
  assert.deepEqual(purchaseUpgrade(save, 'engine'), { purchased: false, reason: 'maxed' });
  assert.throws(() => purchaseUpgrade(save, 'turbo'), RangeError);
});

test('achievement rewards unlock once and add coins to the wallet', () => {
  const save = { totalCoins: 0, achievements: [] };
  const first = claimAchievements(save, { coins: 1, distance: 500 });
  assert.equal(first.length, 2);
  assert.equal(save.totalCoins, 35);
  assert.deepEqual(claimAchievements(save, { coins: 1, distance: 500 }), []);
  assert.equal(save.totalCoins, 35);
});

test('banked coins persist and old saves receive safe defaults', (t) => {
  const descriptor = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  const values = new Map([['neon-run-save-v1', JSON.stringify({ bestScore: 90, totalCoins: 37 })]]);
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: {
      getItem: (key) => values.get(key) ?? null,
      setItem: (key, value) => values.set(key, value)
    }
  });
  t.after(() => {
    if (descriptor) Object.defineProperty(globalThis, 'localStorage', descriptor);
    else delete globalThis.localStorage;
  });

  const save = loadSave();
  assert.equal(save.totalCoins, 37);
  assert.equal(save.selectedCar, 'red');
  save.wheelStyle = 'gold';
  save.totalCoins += 5;
  assert.equal(saveData(save), true);
  const savedAgain = loadSave();
  assert.equal(savedAgain.totalCoins, 42);
  assert.equal(savedAgain.wheelStyle, 'gold');
});

test('sports car paint, wheel animation and booster flames update', () => {
  const car = createCar('white');
  setCarColor(car, 'neon');
  setWheelStyle(car, 'gold');
  assert.equal(car.userData.wheels.length, 4);
  assert.equal(car.userData.paint.color.getHex(), 0x8cdb21);
  assert.equal(car.userData.wheelMaterials[0].color.getHex(), 0xd4a034);
  animateCarWheels(car, 0.1, 25, 1, true, true);
  assert.ok(car.userData.frontWheels[0].rotation.y > 0);
  assert.ok(car.userData.boostFlames.every((flame) => flame.visible));
  assert.ok(car.userData.brakeLights.every((lamp) => lamp.material.emissiveIntensity > 0.8));
  animateCarWheels(car, 0, 0, 0, false, false);
  assert.ok(car.userData.boostFlames.every((flame) => !flame.visible));
});

test('touch controls preserve held steering, throttle and boost inputs', (t) => {
  const globals = {
    window: Object.getOwnPropertyDescriptor(globalThis, 'window'),
    document: Object.getOwnPropertyDescriptor(globalThis, 'document')
  };
  const listeners = new Map();
  const windowListeners = new Map();
  const buttons = ['left', 'accelerate', 'boost'].map((control) => ({
    dataset: { control },
    addEventListener: (event, handler) => listeners.set(`${control}:${event}`, handler),
    setPointerCapture() {}
  }));
  Object.defineProperty(globalThis, 'window', { configurable: true, value: { addEventListener: (event, handler) => windowListeners.set(event, handler) } });
  Object.defineProperty(globalThis, 'document', { configurable: true, value: { querySelectorAll: () => buttons } });
  t.after(() => {
    for (const [key, descriptor] of Object.entries(globals)) {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor);
      else delete globalThis[key];
    }
  });

  const controls = new Controls();
  const event = { preventDefault() {}, pointerId: 1 };
  listeners.get('left:pointerdown')(event);
  listeners.get('accelerate:pointerdown')(event);
  listeners.get('boost:pointerdown')(event);
  assert.deepEqual(controls.getInput(), { steer: -1, accelerate: true, brake: false, jump: false, boost: true });
  listeners.get('boost:pointerup')(event);
  assert.equal(controls.getInput().boost, false);
  assert.equal(controls.getInput().steer, -1);

  windowListeners.get('keydown')({ key: 'd', repeat: false, preventDefault() {} });
  windowListeners.get('keydown')({ key: 'w', repeat: false, preventDefault() {} });
  windowListeners.get('keydown')({ key: 'Shift', repeat: false, preventDefault() {} });
  assert.deepEqual(controls.getInput(), { steer: 0, accelerate: true, brake: false, jump: false, boost: true });
  let pauseCount = 0;
  controls.setPauseHandler(() => { pauseCount += 1; });
  windowListeners.get('keydown')({ key: 'Escape', repeat: false, preventDefault() {} });
  assert.equal(pauseCount, 1);
});
