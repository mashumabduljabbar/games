import { getCharacterCombatConfig } from '../config/character-combat.config.js';
import { Projectile } from '../entities/Projectile.js';

export class CharacterCombatSystem {
  constructor(eventBus = null) {
    this.eventBus = eventBus;
    this.reset();
  }

  reset() {
    this.characterId = null;
    this.profile = null;
    this.skillCooldownRemaining = 0;
    this.skillActiveRemaining = 0;
    this.ultimateLockRemaining = 0;
    this.realityTickTimer = 0;
    this.activeVisualEffects = [];
    this.stats = {
      skillActivations: 0,
      ultimateActivations: 0,
      abilityDamage: 0,
      abilityKills: 0,
    };
  }

  configure(unitId) {
    this.reset();
    const profile = getCharacterCombatConfig(unitId);
    if (profile) {
      this.characterId = unitId;
      this.profile = profile;
    }
  }

  isCharacterActive() {
    return Boolean(this.profile);
  }

  canActivateSkill() {
    return (
      Boolean(this.profile) &&
      this.skillCooldownRemaining <= 0 &&
      this.skillActiveRemaining <= 0
    );
  }

  canActivateUltimate(player) {
    return (
      Boolean(this.profile) &&
      Boolean(player && player.active) &&
      this.ultimateLockRemaining <= 0 &&
      (player.bombs || 0) >= (this.profile.ultimate.cost || 1)
    );
  }

  getEnemyTimeScale() {
    if (this.skillActiveRemaining > 0) {
      if (this.profile?.specialSkill.id === 'time-distortion') {
        return this.profile.specialSkill.slowFactor || 0.6;
      }
      if (this.profile?.specialSkill.id === 'gravity-pulse') {
        return this.profile.specialSkill.slowFactor || 0.72;
      }
    }
    return 1.0;
  }

  getPlayerBuffMultipliers() {
    if (this.skillActiveRemaining > 0) {
      if (this.profile?.specialSkill.id === 'binary-charge') {
        return {
          damageBonus: this.profile.specialSkill.damageBonus || 0.2,
          speedBonus: this.profile.specialSkill.speedBonus || 0.15,
          fireRateBonus: 0,
        };
      }
      if (this.profile?.specialSkill.id === 'radiant-surge') {
        const dmgBoost = this.profile.specialSkill.damageBoost || 1.25;
        const rateBoost = this.profile.specialSkill.fireRateBoost || 1.25;
        return {
          damageBonus: Math.max(0, dmgBoost - 1),
          speedBonus: 0.1,
          fireRateBonus: Math.max(0, rateBoost - 1),
        };
      }
    }
    return { damageBonus: 0, speedBonus: 0, fireRateBonus: 0 };
  }

  update(dt, { player, entities, onEnemyDestroyed, onBossDamaged } = {}) {
    if (!this.profile) return;

    const prevCooldown = this.skillCooldownRemaining;
    if (this.skillCooldownRemaining > 0) {
      this.skillCooldownRemaining = Math.max(0, this.skillCooldownRemaining - dt);
      if (prevCooldown > 0 && this.skillCooldownRemaining === 0 && this.eventBus) {
        this.eventBus.emit('skill:ready', { characterId: this.characterId });
      }
    }

    if (this.ultimateLockRemaining > 0) {
      this.ultimateLockRemaining = Math.max(0, this.ultimateLockRemaining - dt);
    }

    if (this.skillActiveRemaining > 0) {
      this.skillActiveRemaining = Math.max(0, this.skillActiveRemaining - dt);

      // Doom Reality Manipulation & Sentry Gravity Pulse periodic tick & pull on regular enemies only (NEVER boss!)
      if (
        (this.profile.specialSkill.id === 'reality-manipulation' ||
          this.profile.specialSkill.id === 'gravity-pulse') &&
        player &&
        entities
      ) {
        const cfg = this.profile.specialSkill;
        const cx = player.x + 180;
        const cy = player.y;

        for (const enemy of entities.enemies) {
          if (!enemy.active) continue;
          const dx = cx - enemy.x;
          const dy = cy - enemy.y;
          const dist = Math.hypot(dx, dy);
          if (dist > 8 && dist <= cfg.fieldRadius) {
            enemy.x += (dx / dist) * cfg.pullStrength * dt;
            enemy.y += (dy / dist) * cfg.pullStrength * dt;
          }
        }

        // Deflect regular enemy projectiles inside reality field
        for (const proj of entities.projectiles) {
          if (!proj.active || proj.owner !== 'enemy') continue;
          if (Math.hypot(proj.x - cx, proj.y - cy) <= cfg.fieldRadius * 0.65) {
            proj.active = false;
          }
        }

        this.realityTickTimer -= dt;
        if (this.realityTickTimer <= 0) {
          this.realityTickTimer = cfg.tickInterval || 0.5;
          for (const enemy of entities.enemies) {
            if (!enemy.active) continue;
            if (Math.hypot(enemy.x - cx, enemy.y - cy) <= cfg.fieldRadius) {
              const dmg = cfg.tickDamage || 18;
              this.stats.abilityDamage += dmg;
              const destroyed = enemy.takeDamage(dmg);
              if (destroyed) {
                this.stats.abilityKills += 1;
                if (onEnemyDestroyed) onEnemyDestroyed(enemy);
              }
            }
          }
        }
      }
    }

    // Decay transient visual effects
    for (let i = this.activeVisualEffects.length - 1; i >= 0; i -= 1) {
      this.activeVisualEffects[i].timer -= dt;
      if (this.activeVisualEffects[i].timer <= 0) {
        this.activeVisualEffects.splice(i, 1);
      }
    }
  }

  activateSpecialSkill({ player, entities, onEnemyDestroyed, onBossDamaged } = {}) {
    if (!this.canActivateSkill() || !player || !player.active) {
      return { activated: false, reason: 'not_ready' };
    }

    const skill = this.profile.specialSkill;

    // Thor: Chain Lightning
    if (skill.id === 'chain-lightning') {
      const validEnemies = (entities?.enemies || []).filter((e) => e.active);
      const activeBoss = entities?.boss && entities.boss.active && !entities.boss.entering ? entities.boss : null;

      if (validEnemies.length === 0 && !activeBoss) {
        return { activated: false, reason: 'no_target' };
      }

      const hitSet = new Set();
      const arcPoints = [{ x: player.x + 24, y: player.y }];
      let currentX = player.x;
      let currentY = player.y;
      let dmg = skill.baseDamage || 65;

      for (let hop = 0; hop < (skill.maxTargets || 4); hop += 1) {
        let best = null;
        let bestDist = Infinity;
        for (const e of validEnemies) {
          if (!e.active || hitSet.has(e)) continue;
          const d = Math.hypot(e.x - currentX, e.y - currentY);
          if (d < bestDist) {
            bestDist = d;
            best = e;
          }
        }
        if (!best) break;
        hitSet.add(best);
        arcPoints.push({ x: best.x, y: best.y });
        currentX = best.x;
        currentY = best.y;
        const applied = Math.max(1, Math.round(dmg));
        this.stats.abilityDamage += applied;
        if (best.takeDamage(applied)) {
          this.stats.abilityKills += 1;
          if (onEnemyDestroyed) onEnemyDestroyed(best);
        }
        dmg *= skill.decayFactor || 0.78;
      }

      if ((hitSet.size === 0 || hitSet.size < (skill.maxTargets || 4)) && activeBoss) {
        const applied = skill.bossDamage || 90;
        arcPoints.push({ x: activeBoss.x, y: activeBoss.y });
        this.stats.abilityDamage += applied;
        if (onBossDamaged) onBossDamaged(activeBoss, applied);
      }

      this.activeVisualEffects.push({
        type: 'chain-lightning',
        points: arcPoints,
        color: '#38bdf8',
        timer: 0.45,
        maxTimer: 0.45,
      });
    }

    // Iron Man: Micro Missile Barrage (up to 6 homing missiles)
    if (skill.id === 'micro-missile-barrage' && entities) {
      const count = skill.maxMissiles || 6;
      for (let i = 0; i < count; i += 1) {
        const angle = -0.35 + (i / Math.max(1, count - 1)) * 0.7;
        const speed = 420;
        const proj = new Projectile({
          x: player.x + 20,
          y: player.y + (i - 2.5) * 6,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          width: 14,
          height: 6,
          damage: skill.missileDamage || 32,
          owner: 'player',
          color: '#fbbf24',
          homing: true,
          visualType: 'micro-missile',
        });
        entities.addProjectile(proj);
      }
      this.activeVisualEffects.push({
        type: 'missile-launch',
        x: player.x + 26,
        y: player.y,
        color: '#fbbf24',
        timer: 0.35,
        maxTimer: 0.35,
      });
    } else if (skill.id !== 'chain-lightning') {
      this.activeVisualEffects.push({
        type: 'skill-activation',
        skillId: skill.id,
        x: player.x,
        y: player.y,
        color: this.profile.ultimate?.color || '#38bdf8',
        timer: 0.45,
        maxTimer: 0.45,
      });
    }

    // Set cooldown & active duration
    this.skillCooldownRemaining = skill.cooldown || 12;
    this.skillActiveRemaining = skill.duration || 0;
    this.realityTickTimer = 0;
    this.stats.skillActivations += 1;

    if (this.eventBus) {
      this.eventBus.emit('skill:activated', {
        characterId: this.characterId,
        skill,
      });
    }
    return { activated: true, skill };
  }

  activateUltimate({ player, entities, onEnemyDestroyed, onBossDamaged } = {}) {
    if (!this.canActivateUltimate(player)) {
      return { activated: false, reason: 'unavailable' };
    }

    const ult = this.profile.ultimate;
    const cost = ult.cost || 1;
    player.bombs = Math.max(0, player.bombs - cost);
    this.ultimateLockRemaining = 0.6;
    this.stats.ultimateActivations += 1;

    // Clear eligible enemy projectiles (Mega Bomb rules)
    if (entities?.projectiles) {
      for (const proj of entities.projectiles) {
        if (proj.owner === 'enemy') {
          proj.active = false;
        }
      }
    }

    // Area damage to regular enemies
    if (entities?.enemies) {
      for (const enemy of entities.enemies) {
        if (!enemy.active) continue;
        const dmg = ult.enemyDamage || 180;
        this.stats.abilityDamage += dmg;
        if (enemy.takeDamage(dmg)) {
          this.stats.abilityKills += 1;
          if (onEnemyDestroyed) onEnemyDestroyed(enemy);
        }
      }
    }

    // Controlled damage to active boss (respects entering/invulnerability, never instant-kills full-HP boss)
    if (entities?.boss && entities.boss.active && !entities.boss.entering) {
      const bossDmg = ult.bossDamage || 160;
      this.stats.abilityDamage += bossDmg;
      if (onBossDamaged) onBossDamaged(entities.boss, bossDmg);
    }

    this.activeVisualEffects.push({
      type: 'ultimate-wave',
      ultimateId: ult.id,
      x: player.x + 30,
      y: player.y,
      color: ult.color || '#38bdf8',
      timer: 0.75,
      maxTimer: 0.75,
    });

    if (this.eventBus) {
      this.eventBus.emit('ultimate:activated', {
        characterId: this.characterId,
        ultimate: ult,
      });
    }
    return { activated: true, ultimate: ult };
  }

  getHudState(player) {
    if (!this.profile) return null;
    return {
      characterId: this.characterId,
      skillName: this.profile.specialSkill.name,
      skillIcon: this.profile.specialSkill.iconPath,
      skillCooldown: Math.ceil(this.skillCooldownRemaining),
      skillCooldownMax: this.profile.specialSkill.cooldown,
      skillActive: Math.ceil(this.skillActiveRemaining),
      skillReady: this.canActivateSkill(),
      ultimateName: this.profile.ultimate.name,
      ultimateIcon: this.profile.ultimate.iconPath,
      ultimateAmmo: player ? player.bombs : 0,
    };
  }
}
