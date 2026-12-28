export class Projectile {
  constructor({
    x,
    y,
    width = 18,
    height = 6,
    speed = 720,
    vx = null,
    vy = 0,
    damage = 10,
    owner = 'player',
    color = '#34d399',
    piercing = false,
    homing = false,
    turnRate = 5.0,
  }) {
    this.x = x;
    this.y = y;
    this.width = width;
    this.height = height;
    this.speed = speed;
    this.vx = vx !== null ? vx : (owner === 'player' ? speed : -Math.abs(speed));
    this.vy = vy;
    this.damage = damage;
    this.owner = owner;
    this.color = color;
    this.piercing = piercing;
    this.homing = homing;
    this.turnRate = turnRate;
    this.hitTargets = piercing ? new Set() : null;
    this.active = true;
  }

  update(dt, bounds, targets = null) {
    if (this.homing && this.owner === 'player' && targets && targets.length > 0) {
      let nearest = null;
      let nearestDist = Infinity;
      for (let i = 0; i < targets.length; i += 1) {
        const t = targets[i];
        if (!t || !t.active || t.x < this.x - 20) continue;
        const d = Math.hypot(t.x - this.x, t.y - this.y);
        if (d < nearestDist) {
          nearestDist = d;
          nearest = t;
        }
      }

      if (nearest) {
        const desiredAngle = Math.atan2(nearest.y - this.y, nearest.x - this.x);
        const currentAngle = Math.atan2(this.vy, this.vx);
        let diff = desiredAngle - currentAngle;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        const maxTurn = this.turnRate * dt;
        const nextAngle = currentAngle + Math.max(-maxTurn, Math.min(maxTurn, diff));
        const mag = Math.hypot(this.vx, this.vy) || this.speed;
        this.vx = Math.cos(nextAngle) * mag;
        this.vy = Math.sin(nextAngle) * mag;
      }
    }

    this.x += this.vx * dt;
    this.y += this.vy * dt;

    if (
      this.x - this.width > bounds.width + 48 ||
      this.x + this.width < -48 ||
      this.y - this.height > bounds.height + 48 ||
      this.y + this.height < -48
    ) {
      this.active = false;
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
