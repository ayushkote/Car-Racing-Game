const STORAGE_KEY = 'neon-run-save-v1';
const DEFAULT_SAVE = {
  bestScore: 0,
  totalCoins: 0,
  selectedCar: 'red',
  soundEnabled: true,
  environment: 'day',
  upgrades: { engine: 0, speed: 0, nitro: 0, handling: 0 },
  wheelStyle: 'silver',
  leaderboard: [],
  achievements: []
};

export function loadSave() {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (!stored) return { ...DEFAULT_SAVE, upgrades: { ...DEFAULT_SAVE.upgrades }, leaderboard: [], achievements: [] };
    const parsed = JSON.parse(stored) ?? {};
    const upgrades = parsed.upgrades ?? {};
    return {
      bestScore: Number.isFinite(parsed.bestScore) ? Math.max(0, parsed.bestScore) : 0,
      totalCoins: Number.isFinite(parsed.totalCoins) ? Math.max(0, Math.floor(parsed.totalCoins)) : 0,
      selectedCar: ['red', 'blue', 'black', 'white', 'yellow', 'neon'].includes(parsed.selectedCar) ? parsed.selectedCar : DEFAULT_SAVE.selectedCar,
      soundEnabled: typeof parsed.soundEnabled === 'boolean' ? parsed.soundEnabled : DEFAULT_SAVE.soundEnabled,
      environment: ['day', 'night', 'rain', 'fog'].includes(parsed.environment) ? parsed.environment : 'day',
      wheelStyle: ['silver', 'black', 'gold', 'neon'].includes(parsed.wheelStyle) ? parsed.wheelStyle : 'silver',
      upgrades: {
        engine: Number.isInteger(upgrades.engine) ? Math.min(3, Math.max(0, upgrades.engine)) : 0,
        speed: Number.isInteger(upgrades.speed) ? Math.min(3, Math.max(0, upgrades.speed)) : 0,
        nitro: Number.isInteger(upgrades.nitro) ? Math.min(3, Math.max(0, upgrades.nitro)) : 0,
        handling: Number.isInteger(upgrades.handling) ? Math.min(3, Math.max(0, upgrades.handling)) : 0
      },
      leaderboard: Array.isArray(parsed.leaderboard)
        ? parsed.leaderboard.filter(Number.isFinite).map(Math.floor).filter((score) => score >= 0).sort((a, b) => b - a).slice(0, 5)
        : [],
      achievements: Array.isArray(parsed.achievements)
        ? parsed.achievements.filter((achievement) => typeof achievement === 'string').slice(0, 20)
        : []
    };
  } catch (error) {
    console.warn('Could not read the saved game settings.', error);
    return { ...DEFAULT_SAVE };
  }
}

export function saveData(data) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    return true;
  } catch (error) {
    console.warn('Could not save game progress. Check browser storage permissions.', error);
    return false;
  }
}
