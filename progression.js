const ACHIEVEMENTS = [
  { id: 'first-coin', title: 'FIRST PICKUP', reward: 10, test: ({ coins }) => coins >= 1 },
  { id: 'collector', title: 'COIN COLLECTOR', reward: 40, test: ({ coins }) => coins >= 25 },
  { id: 'distance-500', title: 'HALF-KILOMETER CLUB', reward: 25, test: ({ distance }) => distance >= 500 },
  { id: 'distance-5000', title: 'HIGHWAY LEGEND', reward: 100, test: ({ distance }) => distance >= 5000 }
];

export function claimAchievements(save, progress) {
  const unlocked = new Set(save.achievements);
  const rewards = [];
  for (const achievement of ACHIEVEMENTS) {
    if (unlocked.has(achievement.id) || !achievement.test(progress)) continue;
    unlocked.add(achievement.id);
    rewards.push(achievement);
    save.totalCoins += achievement.reward;
  }
  save.achievements = [...unlocked];
  return rewards;
}
