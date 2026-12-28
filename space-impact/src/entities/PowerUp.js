export class PowerUp {
  constructor({ x, y, width = 26, height = 26, speed = 110, definition }) {
    this.x = x;
    this.y = y;
    this.width = width;
    this.height = height;
    this.speed = speed;
    this.definition = definition;
    this.active = true;
  }

  update(dt) {
    this.x -= this.speed * dt;
    if (this.x + this.width < -32) {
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
