export class Score {
  reset() {
    this.distance = 0;
    this.coins = 0;
    this.bonus = 0;
    this.score = 0;
  }

  constructor() { this.reset(); }

  update(dt, speed) {
    this.distance += speed * 20 * dt;
    this.score = Math.floor(this.distance * 10) + this.bonus + this.coins * 100;
  }

  collectCoin(value = 1) {
    this.coins += value;
    this.score += value * 100;
  }

  passTraffic() {
    this.bonus += 25;
    this.score += 25;
  }

  awardLevelCoins(amount) {
    this.coins += amount;
    this.score += amount * 100;
  }

  getSnapshot(speed, level, nitro = 100, nitroCapacity = 100) {
    const nitroPercent = nitroCapacity ? (nitro / nitroCapacity) * 100 : 0;
    return { score: this.score, distance: Math.floor(this.distance), coins: this.coins, speed: Math.round(speed * 130), level, nitro: nitroPercent };
  }
}
