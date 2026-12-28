export class EntityManager {
  constructor() {
    this.player = null;
    this.enemies = [];
    this.projectiles = [];
    this.powerUps = [];
    this.boss = null;
  }

  setPlayer(player) {
    this.player = player;
  }

  setBoss(boss) {
    this.boss = boss;
  }

  addEnemy(enemy) {
    this.enemies.push(enemy);
  }

  addProjectile(projectile) {
    this.projectiles.push(projectile);
  }

  addPowerUp(powerUp) {
    this.powerUps.push(powerUp);
  }

  cleanup() {
    this.enemies = this.enemies.filter((enemy) => enemy.active);
    this.projectiles = this.projectiles.filter((proj) => proj.active);
    this.powerUps = this.powerUps.filter((item) => item.active);
    if (this.boss && !this.boss.active) {
      this.boss = null;
    }
  }

  clearDynamicEntities() {
    this.enemies = [];
    this.projectiles = [];
    this.powerUps = [];
    this.boss = null;
  }

  getTotalCount() {
    return (
      (this.player && this.player.active ? 1 : 0) +
      (this.boss && this.boss.active ? 1 : 0) +
      this.enemies.length +
      this.projectiles.length +
      this.powerUps.length
    );
  }
}
