import test from 'node:test';
import assert from 'node:assert/strict';
import { Dice } from '../js/core/dice.js';
import { PowerMeterController } from '../js/core/power-meter.js';

test('Simulasi 100.000 lemparan dadu adil (Chi-Square & per kelompok power)', () => {
  const N = 100000;
  const counts = [0, 0, 0, 0, 0, 0];
  const byBand = {
    '0-25': [0, 0, 0, 0, 0, 0],
    '26-50': [0, 0, 0, 0, 0, 0],
    '51-75': [0, 0, 0, 0, 0, 0],
    '76-100': [0, 0, 0, 0, 0, 0]
  };

  for (let i = 0; i < N; i++) {
    const power = (i % 100) + 1;
    const holdDurationMs = 50 + (i % 4950);
    const val = Dice.rollSingle({
      rollId: `sim_${i}`,
      holdDurationMs,
      power,
      timestamp: 1000 + i * 0.37
    });
    assert.ok(val >= 1 && val <= 6);
    counts[val - 1] += 1;

    const bandKey = power <= 25 ? '0-25' : power <= 50 ? '26-50' : power <= 75 ? '51-75' : '76-100';
    byBand[bandKey][val - 1] += 1;
  }

  const expected = N / 6;
  const chiSquare = counts.reduce((acc, c) => acc + ((c - expected) ** 2) / expected, 0);
  // Critical value for df=5 at alpha=0.001 is 20.515
  console.log('100k Dice Counts:', counts.map((c, i) => `${i + 1}:${c} (${((c / N) * 100).toFixed(2)}%)`).join(', '));
  console.log('Chi-Square (df=5):', chiSquare.toFixed(4));
  assert.ok(chiSquare < 20.515, `Chi-Square terlalu tinggi: ${chiSquare}`);

  for (const [band, arr] of Object.entries(byBand)) {
    const bandTotal = arr.reduce((a, b) => a + b, 0);
    const bandExp = bandTotal / 6;
    const bandChi = arr.reduce((acc, c) => acc + ((c - bandExp) ** 2) / bandExp, 0);
    assert.ok(bandChi < 20.515, `Band ${band} Chi-Square terlalu tinggi: ${bandChi}`);
  }
});

test('PowerMeterController: pola 0->100->0, anti double-release, dan cancel aman', () => {
  let releasedCount = 0;
  let cancelledCount = 0;
  const pm = new PowerMeterController({
    onRelease: () => { releasedCount += 1; },
    onCancel: () => { cancelledCount += 1; }
  });

  pm.cycleDurationMs = 800;
  assert.equal(pm.computeTrianglePower(0), 1);
  assert.equal(pm.computeTrianglePower(400), 100);
  assert.equal(pm.computeTrianglePower(800), 1);

  pm.start();
  const r1 = pm.release(false);
  const r2 = pm.release(false);
  assert.ok(r1 !== null);
  assert.equal(r2, null);
  assert.equal(releasedCount, 1);

  pm.start();
  pm.cancel();
  assert.equal(cancelledCount, 1);
  assert.equal(pm.release(false), null);
});
