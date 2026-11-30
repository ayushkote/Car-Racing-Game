import { UPGRADE_COSTS } from './upgrades.js';

const get = (selector) => {
  const element = document.querySelector(selector);
  if (!element) throw new Error(`Missing required UI element: ${selector}`);
  return element;
};

export class UI {
  constructor() {
    this.layer = get('#screen-layer');
    this.screens = [...document.querySelectorAll('[data-screen]')];
    this.hud = get('#game-hud');
    this.controls = get('#touch-controls');
    this.settingsButton = get('#open-settings');
    this.speedLines = get('#speed-lines');
    this.toastTimer = 0;
  }

  setWheelStyle(style) {
    document.querySelectorAll('[data-wheel]').forEach((option) => {
      const selected = option.dataset.wheel === style;
      option.classList.toggle('selected', selected);
      option.setAttribute('aria-pressed', String(selected));
    });
  }

  bind(handlers) {
    get('#play-game').addEventListener('click', handlers.start);
    get('#garage-race').addEventListener('click', handlers.start);
    get('#open-garage').addEventListener('click', handlers.garage);
    get('#open-leaderboard').addEventListener('click', handlers.leaderboard);
    get('#open-settings').addEventListener('click', () => this.showScreen('settings'));
    document.querySelectorAll('[data-back-home]').forEach((button) => button.addEventListener('click', handlers.home));
    document.querySelectorAll('[data-car]').forEach((button) => {
      button.addEventListener('click', () => {
        document.querySelectorAll('[data-car]').forEach((option) => {
          const selected = option === button;
          option.classList.toggle('selected', selected);
          option.setAttribute('aria-pressed', String(selected));
        });
        handlers.selectCar(button.dataset.car);
      });
    });
    document.querySelectorAll('[data-upgrade]').forEach((button) => {
      button.addEventListener('click', () => handlers.upgrade(button.dataset.upgrade));
    });
    document.querySelectorAll('[data-wheel]').forEach((button) => {
      button.addEventListener('click', () => {
        document.querySelectorAll('[data-wheel]').forEach((option) => {
          const selected = option === button;
          option.classList.toggle('selected', selected);
          option.setAttribute('aria-pressed', String(selected));
        });
        handlers.selectWheel(button.dataset.wheel);
      });
    });
    get('#sound-toggle').addEventListener('change', (event) => handlers.setSound(event.target.checked));
    get('#environment-select').addEventListener('change', (event) => handlers.setEnvironment(event.target.value));
    get('#pause-game').addEventListener('click', handlers.pause);
    get('#resume-game').addEventListener('click', handlers.resume);
    get('#quit-to-menu').addEventListener('click', handlers.quit);
    get('#restart-game').addEventListener('click', handlers.start);
    get('#gameover-menu').addEventListener('click', handlers.quit);
  }

  showScreen(name) {
    for (const screen of this.screens) screen.hidden = screen.dataset.screen !== name;
    this.layer.hidden = !name;
    this.hud.hidden = !['countdown', 'running', 'paused'].includes(name);
    this.controls.hidden = !['countdown', 'running'].includes(name);
    this.settingsButton.hidden = !['home', 'garage', 'settings'].includes(name);
    if (name !== 'running') this.setBoostActive(false);
  }

  showState(state) {
    if (state === 'running') {
      this.layer.hidden = true;
      this.hud.hidden = false;
      this.controls.hidden = false;
      this.settingsButton.hidden = true;
    } else {
      this.showScreen(state);
    }
  }

  setBestScore(score) {
    get('#best-score').textContent = Math.floor(score).toLocaleString();
  }

  setSelectedCar(car) {
    document.querySelectorAll('[data-car]').forEach((option) => {
      const selected = option.dataset.car === car;
      option.classList.toggle('selected', selected);
      option.setAttribute('aria-pressed', String(selected));
    });
  }

  updateGarage(save) {
    get('#garage-wallet').textContent = Math.floor(save.totalCoins).toLocaleString();
    document.querySelectorAll('[data-upgrade]').forEach((button) => {
      const key = button.dataset.upgrade;
      const level = save.upgrades[key];
      const levelLabel = button.querySelector(`[data-upgrade-level="${key}"]`);
      const costLabel = button.querySelector(`[data-upgrade-cost="${key}"]`);
      const cost = UPGRADE_COSTS[level];
      levelLabel.textContent = `LV ${level}`;
      costLabel.textContent = level >= 3 ? 'MAX' : `${cost} ◉`;
      button.disabled = level >= 3 || save.totalCoins < cost;
    });
  }

  setSoundEnabled(enabled) {
    get('#sound-toggle').checked = enabled;
  }

  setEnvironment(mode) {
    get('#environment-select').value = mode;
  }

  setWallet(coins) {
    get('#wallet-coins').textContent = Math.floor(coins).toLocaleString();
  }

  setBoostActive(active) {
    document.body.classList.toggle('boosting', active);
    this.speedLines.hidden = !active;
  }

  setCountdown(number) {
    get('#countdown-number').textContent = number > 0 ? String(Math.ceil(number)) : 'GO!';
  }

  updateHud(data) {
    get('#score-value').textContent = String(data.score).padStart(6, '0');
    get('#distance-value').innerHTML = `${data.distance} <small>m</small>`;
    get('#coin-value').textContent = String(data.coins);
    get('#speed-value').textContent = String(data.speed);
    get('#level-value').textContent = `LV ${data.level}`;
    get('#nitro-fill').style.width = `${Math.max(0, Math.min(100, data.nitro))}%`;
    get('#nitro-label').textContent = `${Math.round(data.nitro)}%`;
  }

  showLeaderboard(scores) {
    const list = get('#leaderboard-list');
    list.replaceChildren();
    if (!scores.length) {
      const empty = document.createElement('li');
      empty.textContent = 'No runs yet — set the first record!';
      list.append(empty);
    } else {
      scores.forEach((score) => {
        const row = document.createElement('li');
        const value = document.createElement('strong');
        value.textContent = score.toLocaleString();
        row.append(document.createTextNode('NEON RUN'), value);
        list.append(row);
      });
    }
    this.showScreen('leaderboard');
  }

  showGameOver(data) {
    get('#final-score').textContent = data.score.toLocaleString();
    get('#final-best').textContent = data.bestScore.toLocaleString();
    get('#final-distance').textContent = `${data.distance} m`;
    get('#final-coins').textContent = String(data.coins);
    this.showScreen('gameover');
  }

  toast(message) {
    const element = get('#toast');
    element.textContent = message;
    element.hidden = false;
    window.clearTimeout(this.toastTimer);
    this.toastTimer = window.setTimeout(() => { element.hidden = true; }, 1800);
  }
}
