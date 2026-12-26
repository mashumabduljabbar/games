(function (global) {
  'use strict';

  const WIDTH = 540;
  const HEIGHT = 960;

  function buildArcSegments(cx, cy, r, startAng, endAng, steps, thickness) {
    const segs = [];
    for (let i = 0; i < steps; i++) {
      const a1 = startAng + ((endAng - startAng) * i) / steps;
      const a2 = startAng + ((endAng - startAng) * (i + 1)) / steps;
      segs.push({
        x1: cx + Math.cos(a1) * r,
        y1: cy + Math.sin(a1) * r,
        x2: cx + Math.cos(a2) * r,
        y2: cy + Math.sin(a2) * r,
        thickness: thickness || 5
      });
    }
    return segs;
  }

  function createTable() {
    const walls = [];
    // Top semi-circular arch from left wall (24, 210) to right wall (516, 210)
    walls.push(...buildArcSegments(270, 210, 246, Math.PI, Math.PI * 2, 24, 6));

    // Left outer wall
    walls.push({ x1: 24, y1: 210, x2: 24, y2: 790, thickness: 6 });
    // Left bottom funnel to drain
    walls.push({ x1: 24, y1: 790, x2: 148, y2: 912, thickness: 6 });

    // Right outer wall (plunger lane outer)
    walls.push({ x1: 516, y1: 210, x2: 516, y2: 924, thickness: 6 });
    // Plunger floor
    walls.push({ x1: 470, y1: 924, x2: 516, y2: 924, thickness: 6 });
    // Plunger inner divider wall
    walls.push({ x1: 470, y1: 215, x2: 470, y2: 924, thickness: 6 });

    // Right bottom funnel to drain (left of plunger divider)
    walls.push({ x1: 470, y1: 790, x2: 348, y2: 912, thickness: 6 });

    // One-way gate at top of plunger exit
    walls.push({
      x1: 470, y1: 215, x2: 514, y2: 175,
      thickness: 3, oneWay: true, allowNx: -0.65, allowNy: -0.76
    });

    // Top rollover lane dividers
    walls.push({ x1: 162, y1: 108, x2: 162, y2: 178, thickness: 4 });
    walls.push({ x1: 222, y1: 96, x2: 222, y2: 178, thickness: 4 });
    walls.push({ x1: 282, y1: 96, x2: 282, y2: 178, thickness: 4 });
    walls.push({ x1: 342, y1: 108, x2: 342, y2: 178, thickness: 4 });

    // Left inlane / outlane divider
    walls.push({ x1: 64, y1: 655, x2: 64, y2: 774, thickness: 4 });
    walls.push({ x1: 64, y1: 774, x2: 142, y2: 842, thickness: 4 });

    // Right inlane / outlane divider
    walls.push({ x1: 432, y1: 655, x2: 432, y2: 774, thickness: 4 });
    walls.push({ x1: 432, y1: 774, x2: 354, y2: 842, thickness: 4 });

    // Upper left guide rail (guides ramp / orbit)
    walls.push({ x1: 24, y1: 300, x2: 62, y2: 365, thickness: 4 });
    walls.push({ x1: 470, y1: 300, x2: 434, y2: 365, thickness: 4 });

    // Slingshots (triangular bumpers above inlanes)
    const slingshots = [
      {
        id: 'sling_l',
        points: [{ x: 96, y: 655 }, { x: 96, y: 744 }, { x: 148, y: 768 }],
        active: { x1: 96, y1: 655, x2: 148, y2: 768, thickness: 4 },
        passive: [
          { x1: 96, y1: 655, x2: 96, y2: 744, thickness: 4 },
          { x1: 96, y1: 744, x2: 148, y2: 768, thickness: 4 }
        ],
        flash: 0
      },
      {
        id: 'sling_r',
        points: [{ x: 400, y: 655 }, { x: 400, y: 744 }, { x: 348, y: 768 }],
        active: { x1: 400, y1: 655, x2: 348, y2: 768, thickness: 4 },
        passive: [
          { x1: 400, y1: 655, x2: 400, y2: 744, thickness: 4 },
          { x1: 400, y1: 744, x2: 348, y2: 768, thickness: 4 }
        ],
        flash: 0
      }
    ];

    const bumpers = [
      { id: 'b1', x: 186, y: 292, r: 27, color: '#38e8ff', flash: 0, score: 500 },
      { id: 'b2', x: 312, y: 292, r: 27, color: '#b35cff', flash: 0, score: 500 },
      { id: 'b3', x: 249, y: 382, r: 29, color: '#ff8a2a', flash: 0, score: 500 }
    ];

    const rollovers = [
      { id: 'r1', x: 192, y: 142, r: 16, label: 'O', lit: false, cooldown: 0 },
      { id: 'r2', x: 252, y: 142, r: 16, label: 'R', lit: false, cooldown: 0 },
      { id: 'r3', x: 312, y: 142, r: 16, label: 'B', lit: false, cooldown: 0 },
      { id: 'in_l', x: 80, y: 715, r: 14, label: 'L', lit: false, cooldown: 0 },
      { id: 'in_r', x: 416, y: 715, r: 14, label: 'R', lit: false, cooldown: 0 }
    ];

    const targets = [
      // Left bank
      { id: 'tl1', bank: 'left', x: 42, y: 455, r: 13, hit: false, flash: 0 },
      { id: 'tl2', bank: 'left', x: 42, y: 500, r: 13, hit: false, flash: 0 },
      { id: 'tl3', bank: 'left', x: 42, y: 545, r: 13, hit: false, flash: 0 },
      // Right bank
      { id: 'tr1', bank: 'right', x: 452, y: 435, r: 13, hit: false, flash: 0 },
      { id: 'tr2', bank: 'right', x: 452, y: 480, r: 13, hit: false, flash: 0 },
      { id: 'tr3', bank: 'right', x: 452, y: 525, r: 13, hit: false, flash: 0 }
    ];

    const spinner = {
      x: 108, y: 420, w: 38, h: 12,
      angle: 0, speed: 0, accum: 0, cooldown: 0
    };

    const ramp = {
      x: 86, y: 245, r: 22, cooldown: 0, flash: 0
    };

    const kicker = {
      x: 394, y: 365, r: 20, cooldown: 0, flash: 0
    };

    const flippers = [
      {
        side: 'left',
        x: 146, y: 848,
        length: 84,
        baseRadius: 11,
        tipRadius: 7,
        restAngle: 0.45,
        activeAngle: -0.52,
        angle: 0.45,
        omega: 0,
        pressed: false
      },
      {
        side: 'right',
        x: 350, y: 848,
        length: 84,
        baseRadius: 11,
        tipRadius: 7,
        restAngle: Math.PI - 0.45,
        activeAngle: Math.PI + 0.52,
        angle: Math.PI - 0.45,
        omega: 0,
        pressed: false
      }
    ];

    const stars = [];
    for (let i = 0; i < 65; i++) {
      stars.push({
        x: 30 + Math.random() * 440,
        y: 30 + Math.random() * 880,
        r: 0.8 + Math.random() * 1.6,
        twinkle: Math.random() * Math.PI * 2
      });
    }

    return {
      width: WIDTH,
      height: HEIGHT,
      walls,
      slingshots,
      bumpers,
      rollovers,
      targets,
      spinner,
      ramp,
      kicker,
      flippers,
      stars
    };
  }

  global.CosmicTable = {
    WIDTH,
    HEIGHT,
    createTable
  };
})(window);
