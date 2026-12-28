import { Projectile } from './Projectile.js';

export class Enemy {
  constructor({
    x,
    y,
    width = 40,
    height = 30,
    speed = 180,
    hp = 10,
    contactDamage = 25,
    score = 100,
    color = '#f43f5e',
    type = 'scout',
    pattern = 'straight',
    canFire = false,
    fireInterval = 2.2,
    projectileSpeed = 300,
    projectileDamage = 18,
    cullMargin = 60,
  }) {
    this.x = x;
    this.y = y;
    this.width = width;
    this.height = height;
    this.speed = speed;
    this.hp = hp;
    this.maxHp = hp;
    this.contactDamage = contactDamage;
    this.score = score;
    this.color = color;
    this.type = type;
    this.pattern = pattern;
    this.baseY = y;
    this.age = 0;
    this.canFire = canFire;
    this.fireInterval = fireInterval;
    this.fireTimer = fireInterval * 0.7;
    this.projectileSpeed = projectileSpeed;
    this.projectileDamage = projectileDamage;
    this.cullMargin = cullMargin;
    this.active = true;
  }

  takeDamage(amount) {
    this.hp = Math.max(0, this.hp - amount);
    if (this.hp <= 0) {
      this.active = false;
      return true;
    }
    return false;
  }

  update(dt, spawnProjectile = null) {
    this.age += dt;
    this.x -= this.speed * dt;

    if (this.pattern === 'sine') {
      this.y = this.baseY + Math.sin(this.age * 4.2) * 44;
    } else if (this.pattern === 'zigzag') {
      const cycle = (this.age * 1.8) % 2;
      const tri = cycle < 1 ? cycle * 2 - 1 : 3 - cycle * 2;
      this.y = this.baseY + tri * 54;
    } else if (this.pattern === 'swoop') {
      this.y = this.baseY + Math.sin(this.age * 2.5) * 72;
    }

    if (this.y < 64) this.y = 64;
    if (this.y > 508) this.y = 508;

    if (this.x + this.width / 2 < -this.cullMargin) {
      this.active = false;
      return;
    }

    if (this.canFire && spawnProjectile && this.x > 160 && this.x < 920) {
      this.fireTimer -= dt;
      if (this.fireTimer <= 0) {
        this.fireTimer = this.fireInterval;
        spawnProjectile(
          new Projectile({
            x: this.x - this.width / 2 - 6,
            y: this.y,
            width: 12,
            height: 6,
            speed: this.projectileSpeed,
            vx: -this.projectileSpeed,
            vy: 0,
            damage: this.projectileDamage,
            owner: 'enemy',
            color: '#fb7185',
          })
        );
      }
    }
  }

  getBounds() {
    return {
      left: this.x - this.width / 2,
      right: this.x + this.width / 2,
      top: this.y - this.height / 2,
      bottom: this.y + this.height / 2,
    };
  }
}
