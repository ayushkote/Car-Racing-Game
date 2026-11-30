import * as THREE from 'three';
import { createWorld } from './scene.js';
import { createFollowCamera, updateFollowCamera } from './camera.js';
import { createCar, setCarColor, setWheelStyle, animateCarWheels } from './player.js';
import { rechargeNitro, updatePlayerPhysics } from './physics.js';
import { Controls } from './controls.js';
import { Traffic } from './traffic.js';
import { Obstacles } from './obstacles.js';
import { CollisionEffects } from './collision.js';
import { Score } from './score.js';
import { AudioSystem } from './audio.js';
import { getLevel } from './levels.js';
import { loadSave, saveData } from './storage.js';
import { createVehicleState, purchaseUpgrade } from './upgrades.js';
import { claimAchievements } from './progression.js';

export class Game {
  constructor(ui) {
    this.ui = ui;
    this.save = loadSave();
    this.ui.setBestScore(this.save.bestScore);
    this.ui.setSelectedCar(this.save.selectedCar);
    this.ui.setWheelStyle(this.save.wheelStyle);
    this.ui.setSoundEnabled(this.save.soundEnabled);
    this.ui.setEnvironment(this.save.environment);
    this.ui.setWallet(this.save.totalCoins);
    this.world = createWorld(document.querySelector('#game-canvas'));
    this.world.setEnvironment(this.save.environment);
    this.camera = createFollowCamera(window.innerWidth / window.innerHeight);
    this.player = createCar(this.save.selectedCar);
    setWheelStyle(this.player, this.save.wheelStyle);
    this.world.scene.add(this.player);
    this.controls = new Controls();
    this.controls.setPauseHandler(() => this.togglePause());
    this.traffic = new Traffic(this.world.scene);
    this.obstacles = new Obstacles(this.world.scene);
    this.effects = new CollisionEffects(this.world.scene);
    this.score = new Score();
    this.audio = new AudioSystem(this.save.soundEnabled);
    this.state = 'home';
    this.countdown = 0;
    this.physics = createVehicleState(this.save.upgrades);
    this.shake = 0;
    this.lastBoostActive = false;
    this.level = 1;
    this.previousTime = 0;
    this.onResize = () => {
      this.world.resize();
      this.camera.aspect = window.innerWidth / window.innerHeight;
      this.camera.updateProjectionMatrix();
    };
    window.addEventListener('resize', this.onResize);
    this.ui.bind({
      start: () => this.start(),
      garage: () => this.openGarage(),
      leaderboard: () => this.openLeaderboard(),
      home: () => this.quitToMenu(),
      pause: () => this.pause(),
      resume: () => this.resume(),
      quit: () => this.quitToMenu(),
      selectCar: (car) => this.selectCar(car),
      selectWheel: (style) => this.selectWheelStyle(style),
      setSound: (enabled) => this.setSound(enabled),
      setEnvironment: (mode) => this.setEnvironment(mode),
      upgrade: (type) => this.upgrade(type)
    });
    this.ui.updateGarage(this.save);
    this.ui.showLeaderboard(this.save.leaderboard);
    this.ui.showState('home');
    this.ui.showScreen('home');
    this.frame = this.frame.bind(this);
    requestAnimationFrame(this.frame);
  }

  async start() {
    await this.audio.start();
    this.score.reset();
    this.physics = createVehicleState(this.save.upgrades);
    this.player.position.set(0, 0, 4);
    this.player.rotation.set(0, 0, 0);
    this.traffic.clear();
    this.obstacles.clear();
    this.countdown = 3;
    this.level = 1;
    this.lastBoostActive = false;
    this.ui.setBoostActive(false);
    this.state = 'countdown';
    this.controls.clearTransientInput();
    this.ui.updateHud(this.score.getSnapshot(0.32, 1, this.physics.nitro, this.physics.nitroCapacity));
    this.ui.showState(this.state);
  }

  pause() {
    if (this.state !== 'running' && this.state !== 'countdown') return;
    this.state = 'paused';
    this.physics.boostActive = false;
    animateCarWheels(this.player, 0, 0, 0, false, false);
    this.controls.clearTransientInput();
    this.ui.showState('paused');
  }

  resume() {
    if (this.state !== 'paused') return;
    this.state = 'running';
    this.ui.showState(this.state);
  }

  togglePause() {
    if (this.state === 'paused') this.resume();
    else this.pause();
  }

  quitToMenu() {
    this.state = 'home';
    this.player.position.set(0, 0, 4);
    this.player.rotation.set(0, 0, 0);
    this.controls.clearTransientInput();
    this.ui.showState('home');
  }

  openGarage() {
    this.state = 'garage';
    this.player.position.set(2.2, 0, 4);
    this.ui.updateGarage(this.save);
    this.ui.showState('garage');
  }

  openLeaderboard() {
    this.state = 'leaderboard';
    this.ui.showLeaderboard(this.save.leaderboard);
  }

  selectCar(car) {
    this.save.selectedCar = car;
    setCarColor(this.player, car);
    this.persist();
  }

  selectWheelStyle(style) {
    setWheelStyle(this.player, style);
    this.save.wheelStyle = style;
    this.persist();
  }

  upgrade(type) {
    const result = purchaseUpgrade(this.save, type);
    if (!result.purchased) {
      this.ui.toast(result.reason === 'maxed' ? 'UPGRADE MAXED' : `NEED ${result.cost} COINS`);
      return;
    }
    this.ui.setWallet(this.save.totalCoins);
    this.ui.updateGarage(this.save);
    this.persist();
    this.ui.toast(`${type.toUpperCase()} UPGRADED · LV ${result.level}`);
  }

  async setSound(enabled) {
    this.save.soundEnabled = enabled;
    this.audio.setEnabled(enabled);
    if (enabled && this.state === 'running') await this.audio.start();
    this.persist();
  }

  setEnvironment(mode) {
    this.world.setEnvironment(mode);
    this.save.environment = mode;
    this.persist();
  }

  persist() {
    saveData(this.save);
  }

  checkAchievements() {
    const rewards = claimAchievements(this.save, { coins: this.score.coins, distance: this.score.distance });
    if (!rewards.length) return;
    for (const reward of rewards) this.score.awardLevelCoins(reward.reward);
    this.ui.setWallet(this.save.totalCoins);
    this.ui.updateGarage(this.save);
    this.ui.toast(`${rewards.at(-1).title} · +${rewards.reduce((sum, reward) => sum + reward.reward, 0)} COINS`);
    this.persist();
  }

  finishRun(position) {
    this.state = 'gameover';
    this.controls.clearTransientInput();
    animateCarWheels(this.player, 0, 0, 0, false, false);
    this.effects.burst(position);
    this.audio.crash();
    this.checkAchievements();
    const best = Math.max(this.save.bestScore, this.score.score);
    const newRecord = best > this.save.bestScore;
    this.save.bestScore = best;
    this.save.leaderboard = [...this.save.leaderboard, this.score.score].sort((a, b) => b - a).slice(0, 5);
    this.ui.setBestScore(best);
    this.persist();
    this.ui.showGameOver({
      score: this.score.score,
      bestScore: best,
      distance: Math.floor(this.score.distance),
      coins: this.score.coins
    });
    if (newRecord) this.ui.toast('NEW PERSONAL BEST!');
  }

  frame(time) {
    requestAnimationFrame(this.frame);
    const dt = this.previousTime ? Math.min((time - this.previousTime) / 1000, 0.05) : 0;
    this.previousTime = time;

    if (this.state === 'countdown') {
      this.countdown -= dt;
      this.ui.setCountdown(this.countdown);
      if (this.countdown <= 0) {
        this.state = 'running';
        this.ui.showState(this.state);
      }
    } else if (this.state === 'running') {
      this.update(dt);
    } else if (this.state === 'garage') {
      this.player.rotation.y = Math.sin(time * 0.00055) * 0.46;
      animateCarWheels(this.player, dt, 0);
    }
    this.effects.update(dt);
    const boostShake = this.state === 'running' && this.physics.boostActive ? 0.1 : 0;
    this.shake = Math.max(0, this.shake - dt * 2.5);
    updateFollowCamera(this.camera, this.player, dt, this.shake + boostShake, this.state === 'garage', time / 1000);
    this.world.render(this.camera);
  }

  update(dt) {
    const input = this.controls.getInput();
    const speed = updatePlayerPhysics(this.player, this.physics, input, dt);
    const boostMultiplier = this.physics.boostActive ? 1.62 : 1;
    const level = getLevel(this.score.distance);
    const effectiveSpeed = speed * boostMultiplier;
    const worldSpeed = effectiveSpeed * level.speedMultiplier * 27;
    this.score.update(dt, effectiveSpeed * level.speedMultiplier);
    this.checkAchievements();
    this.world.update(dt, worldSpeed);
    animateCarWheels(this.player, dt, speed * 27, input.steer, input.brake, this.physics.boostActive);
    this.traffic.update(dt, worldSpeed, level.trafficInterval);
    this.obstacles.update(dt, worldSpeed, level.obstacleInterval);
    this.audio.updateEngine(effectiveSpeed, input.brake);
    this.ui.setBoostActive(this.physics.boostActive);
    if (this.physics.boostActive && !this.lastBoostActive) this.audio.effect(540, 0.28, 'sawtooth');
    this.lastBoostActive = this.physics.boostActive;

    const currentLevel = getLevel(this.score.distance);
    if (currentLevel.level > this.level) {
      for (let reached = this.level + 1; reached <= currentLevel.level; reached++) {
        const reward = 25 * reached;
        this.score.awardLevelCoins(reward);
        this.save.totalCoins += reward;
        this.ui.toast(`LEVEL ${reached} COMPLETE · +${reward} COINS`);
      }
      this.level = currentLevel.level;
      this.ui.setWallet(this.save.totalCoins);
      this.ui.updateGarage(this.save);
      this.persist();
    }

    for (const entity of this.traffic.entities) {
      if (!entity.passed && entity.mesh.position.z > 6) {
        entity.passed = true;
        this.score.passTraffic();
      }
    }
    const collision = this.effects.check(this.player, this.traffic, this.obstacles, this.physics.jumpY);
    if (collision?.type === 'coin') {
      const multiplier = Math.min(3, 1 + Math.floor((currentLevel.level - 1) / 2));
      const reward = collision.value * multiplier;
      this.score.collectCoin(reward);
      this.save.totalCoins += reward;
      rechargeNitro(this.physics, reward * 2.6);
      this.ui.setWallet(this.save.totalCoins);
      this.ui.updateGarage(this.save);
      this.persist();
      this.effects.burst(collision.position, 0xffd24a);
      this.audio.effect(collision.kind === 'gold' ? 1100 : 880, 0.14, 'triangle');
      this.ui.toast(`${collision.kind.toUpperCase()} +${reward} · NITRO +${Math.round(reward * 2.6)}%`);
    } else if (collision?.type === 'crash') {
      this.shake = 0.6;
      this.finishRun(new THREE.Vector3(collision.x, 0.3, 4));
    }
    this.ui.updateHud(this.score.getSnapshot(
      effectiveSpeed * currentLevel.speedMultiplier,
      currentLevel.level,
      this.physics.nitro,
      this.physics.nitroCapacity
    ));
  }
}
