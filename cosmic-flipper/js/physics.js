(function (global) {
  'use strict';

  const MAX_SPEED = 1620;

  function clamp(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  }

  function closestPointOnSegment(px, py, ax, ay, bx, by) {
    const abx = bx - ax;
    const aby = by - ay;
    const lenSq = abx * abx + aby * aby;
    if (lenSq < 1e-6) return { x: ax, y: ay, t: 0 };
    const t = clamp(((px - ax) * abx + (py - ay) * aby) / lenSq, 0, 1);
    return { x: ax + abx * t, y: ay + aby * t, t };
  }

  function createBall(x, y, vx, vy) {
    return {
      x: x,
      y: y,
      vx: vx || 0,
      vy: vy || 0,
      r: 12,
      spin: 0,
      inPlunger: true,
      stuckTime: 0,
      lastX: x,
      lastY: y,
      trail: [],
      kickerHold: 0
    };
  }

  function stepFlippers(flippers, dt, tilted) {
    for (let i = 0; i < flippers.length; i++) {
      const f = flippers[i];
      const prevAngle = f.angle;
      const target = (!tilted && f.pressed) ? f.activeAngle : f.restAngle;
      const diff = target - f.angle;
      const speed = f.pressed ? 24 : 15;
      const maxDelta = speed * dt;
      if (Math.abs(diff) <= maxDelta) {
        f.angle = target;
      } else {
        f.angle += Math.sign(diff) * maxDelta;
      }
      f.omega = (f.angle - prevAngle) / Math.max(dt, 1e-5);
    }
  }

  function resolveSegment(ball, seg, restitution, extraKick) {
    const cp = closestPointOnSegment(ball.x, ball.y, seg.x1, seg.y1, seg.x2, seg.y2);
    const dx = ball.x - cp.x;
    const dy = ball.y - cp.y;
    const distSq = dx * dx + dy * dy;
    const minDist = ball.r + (seg.thickness || 3);
    if (distSq >= minDist * minDist || distSq < 1e-8) return null;

    const dist = Math.sqrt(distSq);
    const nx = dx / dist;
    const ny = dy / dist;

    // One-way gate check
    if (seg.oneWay) {
      const vDotG = ball.vx * seg.allowNx + ball.vy * seg.allowNy;
      if (vDotG > -20) return null;
    }

    const overlap = minDist - dist;
    ball.x += nx * overlap;
    ball.y += ny * overlap;

    const vn = ball.vx * nx + ball.vy * ny;
    if (vn < 0) {
      const e = restitution != null ? restitution : 0.62;
      const impulse = -(1 + e) * vn + (extraKick || 0);
      ball.vx += nx * impulse;
      ball.vy += ny * impulse;

      // Tangential friction -> spin
      const tx = -ny;
      const ty = nx;
      const vt = ball.vx * tx + ball.vy * ty;
      ball.vx -= tx * vt * 0.03;
      ball.vy -= ty * vt * 0.03;
      ball.spin = clamp(ball.spin * 0.8 + vt * 0.015, -25, 25);
      return { impact: Math.abs(vn), x: cp.x, y: cp.y, nx, ny };
    }
    return null;
  }

  function resolveFlipper(ball, f) {
    const ex = f.x + Math.cos(f.angle) * f.length;
    const ey = f.y + Math.sin(f.angle) * f.length;
    const cp = closestPointOnSegment(ball.x, ball.y, f.x, f.y, ex, ey);
    const radiusAtT = f.baseRadius + (f.tipRadius - f.baseRadius) * cp.t;
    const dx = ball.x - cp.x;
    const dy = ball.y - cp.y;
    const distSq = dx * dx + dy * dy;
    const minDist = ball.r + radiusAtT;
    if (distSq >= minDist * minDist || distSq < 1e-8) return false;

    const dist = Math.sqrt(distSq);
    const nx = dx / dist;
    const ny = dy / dist;
    ball.x += nx * (minDist - dist);
    ball.y += ny * (minDist - dist);

    // Flipper surface velocity at contact point
    const rx = cp.x - f.x;
    const ry = cp.y - f.y;
    const surfVx = -f.omega * ry;
    const surfVy = f.omega * rx;

    const relVx = ball.vx - surfVx;
    const relVy = ball.vy - surfVy;
    const vn = relVx * nx + relVy * ny;

    if (vn < 0) {
      const e = Math.abs(f.omega) > 2 ? 0.85 : 0.45;
      const j = -(1 + e) * vn;
      ball.vx += nx * j;
      ball.vy += ny * j;

      // Add crisp arcade flipper kick when actively swinging upward
      if (Math.abs(f.omega) > 3) {
        const kick = (260 + 460 * cp.t) * Math.min(1.4, Math.abs(f.omega) / 14);
        ball.vx += nx * kick * 0.65;
        ball.vy += ny * kick;
        ball.spin = clamp(ball.spin + (f.side === 'left' ? 8 : -8), -28, 28);
      }
      return true;
    }
    return false;
  }

  function resolveCircle(ball, cx, cy, cr, restitution, kickSpeed) {
    const dx = ball.x - cx;
    const dy = ball.y - cy;
    const distSq = dx * dx + dy * dy;
    const minDist = ball.r + cr;
    if (distSq >= minDist * minDist || distSq < 1e-8) return null;

    const dist = Math.sqrt(distSq);
    const nx = dx / dist;
    const ny = dy / dist;
    ball.x += nx * (minDist - dist);
    ball.y += ny * (minDist - dist);

    const vn = ball.vx * nx + ball.vy * ny;
    if (vn < 0 || kickSpeed > 0) {
      const e = restitution != null ? restitution : 0.78;
      const bounce = Math.max(-(1 + e) * vn, kickSpeed || 0);
      ball.vx += nx * bounce;
      ball.vy += ny * bounce;
      return { impact: Math.abs(vn), x: cx + nx * cr, y: cy + ny * cr };
    }
    return null;
  }

  function resolveBallToBall(a, b) {
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const distSq = dx * dx + dy * dy;
    const minDist = a.r + b.r;
    if (distSq >= minDist * minDist || distSq < 1e-8) return false;

    const dist = Math.sqrt(distSq);
    const nx = dx / dist;
    const ny = dy / dist;
    const overlap = (minDist - dist) * 0.5;
    a.x -= nx * overlap;
    a.y -= ny * overlap;
    b.x += nx * overlap;
    b.y += ny * overlap;

    const rvx = b.vx - a.vx;
    const rvy = b.vy - a.vy;
    const vn = rvx * nx + rvy * ny;
    if (vn < 0) {
      const j = -(1 + 0.85) * vn * 0.5;
      a.vx -= nx * j;
      a.vy -= ny * j;
      b.vx += nx * j;
      b.vy += ny * j;
      return true;
    }
    return false;
  }

  function capVelocity(ball) {
    const spdSq = ball.vx * ball.vx + ball.vy * ball.vy;
    if (spdSq > MAX_SPEED * MAX_SPEED) {
      const scale = MAX_SPEED / Math.sqrt(spdSq);
      ball.vx *= scale;
      ball.vy *= scale;
    }
  }

  global.CosmicPhysics = {
    MAX_SPEED,
    clamp,
    createBall,
    stepFlippers,
    resolveSegment,
    resolveFlipper,
    resolveCircle,
    resolveBallToBall,
    capVelocity
  };
})(window);
