export class CollisionSystem {
  static intersects(a, b) {
    return (
      a.left < b.right &&
      a.right > b.left &&
      a.top < b.bottom &&
      a.bottom > b.top
    );
  }

  check(entityManager, callbacks = {}) {
    const { player, enemies, projectiles, powerUps = [], boss = null } = entityManager;
    let enemyHits = 0;
    let playerCollided = false;

    // 1. Player projectiles vs Enemies & Boss
    for (let i = 0; i < projectiles.length; i += 1) {
      const projectile = projectiles[i];
      if (!projectile.active || projectile.owner !== 'player') continue;
      const projBounds = projectile.getBounds();

      for (let j = 0; j < enemies.length; j += 1) {
        const enemy = enemies[j];
        if (!enemy.active) continue;

        if (CollisionSystem.intersects(projBounds, enemy.getBounds())) {
          enemyHits += 1;
          if (callbacks.onProjectileHitEnemy) {
            callbacks.onProjectileHitEnemy(projectile, enemy);
          } else {
            projectile.active = false;
            enemy.active = false;
          }
          if (!projectile.active) break;
        }
      }

      if (projectile.active && boss && boss.active) {
        if (CollisionSystem.intersects(projBounds, boss.getBounds())) {
          if (callbacks.onProjectileHitBoss) {
            callbacks.onProjectileHitBoss(projectile, boss);
          } else {
            projectile.active = false;
          }
        }
      }
    }

    if (player && player.active) {
      const playerBounds = player.getBounds();

      // 2. Enemy projectiles vs Player
      for (let i = 0; i < projectiles.length; i += 1) {
        const projectile = projectiles[i];
        if (!projectile.active || projectile.owner !== 'enemy') continue;

        if (CollisionSystem.intersects(playerBounds, projectile.getBounds())) {
          projectile.active = false;
          playerCollided = true;
          if (callbacks.onEnemyProjectileHitPlayer) {
            callbacks.onEnemyProjectileHitPlayer(player, projectile);
          }
        }
      }

      // 3. Enemies vs Player
      for (let j = 0; j < enemies.length; j += 1) {
        const enemy = enemies[j];
        if (!enemy.active) continue;

        if (CollisionSystem.intersects(playerBounds, enemy.getBounds())) {
          enemy.active = false;
          playerCollided = true;
          if (callbacks.onPlayerHitEnemy) {
            callbacks.onPlayerHitEnemy(player, enemy);
          }
          break;
        }
      }

      // 4. Boss vs Player
      if (boss && boss.active && CollisionSystem.intersects(playerBounds, boss.getBounds())) {
        playerCollided = true;
        if (callbacks.onPlayerHitBoss) {
          callbacks.onPlayerHitBoss(player, boss);
        }
      }

      // 5. PowerUps vs Player
      for (let k = 0; k < powerUps.length; k += 1) {
        const item = powerUps[k];
        if (!item.active) continue;

        if (CollisionSystem.intersects(playerBounds, item.getBounds())) {
          if (callbacks.onPlayerCollectPowerUp) {
            callbacks.onPlayerCollectPowerUp(player, item);
          } else {
            item.active = false;
          }
        }
      }
    }

    return { enemyHits, playerCollided };
  }
}
