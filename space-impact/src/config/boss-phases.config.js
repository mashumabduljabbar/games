import { MODERN_LEVELS } from '../levels/modern/modern.levels.js';
import { BOSS_ATTACK_REGISTRY } from './boss-attacks.config.js';

/**
 * Centralized Boss Phase & Visual Transformation Registry (v1.12.0)
 * Single source of truth shared by Boss entity, ModernRenderer, HUD, and Boss Codex.
 */
const ARCHETYPE_PALETTES = Object.freeze({
  jotunheim_boss: { base: '#38bdf8', mid: '#7dd3fc', enrage: '#e0f2fe', crack: '#bae6fd', label: 'Badai Es' },
  sakaar_boss: { base: '#f97316', mid: '#fb923c', enrage: '#facc15', crack: '#fde047', label: 'Overdrive Arena' },
  counter_earth_boss: { base: '#a855f7', mid: '#c084fc', enrage: '#f43f5e', crack: '#e879f9', label: 'Mutasi Genetik' },
  ronan_boss: { base: '#6366f1', mid: '#a855f7', enrage: '#ec4899', crack: '#c4b5fd', label: 'Kuasa Kree' },
  hela_boss: { base: '#10b981', mid: '#34d399', enrage: '#84cc16', crack: '#6ee7b7', label: 'Badai Necrosword' },
  surtur_boss: { base: '#ef4444', mid: '#f97316', enrage: '#fef08a', crack: '#fde047', label: 'Api Abadi' },
  ego_boss: { base: '#14b8a6', mid: '#38bdf8', enrage: '#facc15', crack: '#99f6e4', label: 'Inti Celestial' },
  gorr_boss: { base: '#94a3b8', mid: '#a855f7', enrage: '#f43f5e', crack: '#e2e8f0', label: 'Bayangan All-Black' },
  galactus_boss: { base: '#9333ea', mid: '#c084fc', enrage: '#f43f5e', crack: '#f0abfc', label: 'Power Cosmic' },
  arishem_boss: { base: '#dc2626', mid: '#f59e0b', enrage: '#fef08a', crack: '#fde047', label: 'Penghakiman Celestial' },
  thanos_boss: { base: '#eab308', mid: '#a855f7', enrage: '#f43f5e', crack: '#fde047', label: 'Infinity Surge' },
  dormammu_boss: { base: '#7c3aed', mid: '#ec4899', enrage: '#f97316', crack: '#f472b6', label: 'Dimensi Kegelapan' },
  ultron_boss: { base: '#ef4444', mid: '#f59e0b', enrage: '#38bdf8', crack: '#fca5a5', label: 'Overclock Multiverse' },
  kang_boss: { base: '#22c55e', mid: '#38bdf8', enrage: '#a855f7', crack: '#67e8f9', label: 'Distorsi Temporal' },
  doom_boss: { base: '#e2e8f0', mid: '#22c55e', enrage: '#facc15', crack: '#fef08a', label: 'Takhta Battleworld' },
  nexus_boss: { base: '#a855f7', mid: '#38bdf8', enrage: '#f43f5e', crack: '#c4b5fd', label: 'Retakan Nexus' },
  machine_boss: { base: '#f97316', mid: '#ef4444', enrage: '#facc15', crack: '#fed7aa', label: 'Dominasi Mesin' },
  chronos_boss: { base: '#06b6d4', mid: '#38bdf8', enrage: '#e879f9', crack: '#a5f3fc', label: 'Runtuhnya Waktu' },
  void_boss: { base: '#6366f1', mid: '#7c3aed', enrage: '#f43f5e', crack: '#c4b5fd', label: 'Singularitas Hampa' },
  origin_boss: { base: '#facc15', mid: '#38bdf8', enrage: '#ffffff', crack: '#fef08a', label: 'Asal Kosmik' },
});

const DEFAULT_PHASE_NAMES = ['INISIASI', 'AWAKENING', 'OVERDRIVE', 'ASCENSION', 'FINAL ENRAGE'];

function buildModernBossPhaseRegistry() {
  const registry = {};

  MODERN_LEVELS.forEach((lvl, idx) => {
    const bossNum = idx + 1;
    const bossId = `modern_${String(bossNum).padStart(2, '0')}`;
    const boss = lvl.boss;
    const rawPhases = Array.isArray(boss.phases) && boss.phases.length > 0
      ? boss.phases
      : [{ name: 'Fase 1', hpRatio: 1 }, { name: 'Fase 2', hpRatio: 0.65 }, { name: 'Fase 3', hpRatio: 0.35 }];
    const count = rawPhases.length;
    const pal = ARCHETYPE_PALETTES[boss.bossStyle] || ARCHETYPE_PALETTES.jotunheim_boss;
    const specialAttacks = BOSS_ATTACK_REGISTRY[bossId] || [];

    registry[bossId] = rawPhases.map((p, pIdx) => {
      const isLast = pIdx === count - 1;
      const ratio =
        typeof p.hpRatio === 'number'
          ? p.hpRatio
          : typeof p.threshold === 'number'
            ? p.threshold
            : Number((1 - pIdx / count).toFixed(2));
      const tierRatio = count > 1 ? pIdx / (count - 1) : 0;
      const auraColor = isLast ? pal.enrage : pIdx === 0 ? pal.base : pal.mid;
      const phaseName = p.name || DEFAULT_PHASE_NAMES[Math.min(pIdx, DEFAULT_PHASE_NAMES.length - 1)];
      const phaseAttacks = specialAttacks.filter((a) => (a.phaseRequirement || 1) <= pIdx + 1);

      return Object.freeze({
        phaseId: `${bossId}_p${pIdx + 1}`,
        phaseIndex: pIdx,
        phaseNumber: pIdx + 1,
        totalPhases: count,
        phaseName,
        hpThreshold: ratio,
        hpThresholdPercent: Math.round(ratio * 100),
        isEnrage: isLast,
        visualProfile: Object.freeze({
          auraColor,
          auraIntensity: Number((0.35 + tierRatio * 0.55).toFixed(2)),
          crackColor: pal.crack,
          crackIntensity: pIdx === 0 ? 0 : Number((0.25 + tierRatio * 0.7).toFixed(2)),
          particleColor: auraColor,
          energyGlow: pIdx >= 1,
          weaponActive: pIdx >= 1,
          scaleBoost: Number((1 + tierRatio * 0.08).toFixed(3)),
          enragePulse: isLast,
        }),
        combatProfile: Object.freeze({
          movementPattern: p.pattern || (isLast ? 'enrage_weave' : 'standard'),
          speedMultiplier: Number((1 + tierRatio * (isLast ? 0.35 : 0.22)).toFixed(2)),
          fireRateMultiplier: Number((1 + tierRatio * (isLast ? 0.32 : 0.18)).toFixed(2)),
          projectileSpeedMultiplier: Number((1 + tierRatio * 0.22).toFixed(2)),
          damageMultiplier: Number((1 + (isLast ? 0.15 : tierRatio * 0.08)).toFixed(2)),
          extraProjectiles: isLast ? 2 : pIdx >= 1 ? 1 : 0,
        }),
        availableSpecialAttacks: phaseAttacks.map((a) => a.attackId),
        transition: Object.freeze({
          durationSec: isLast ? 1.2 : 0.9,
          vfxId: phaseAttacks[phaseAttacks.length - 1]?.vfxId || 'energy_shockwave',
          sfxId: 'boss_phase',
          screenShakeIntensity: isLast ? 10 : 6,
        }),
        description: isLast
          ? `Fase puncak (${pal.label} — ENRAGE): kecepatan, frekuensi serangan, dan aura energi mencapai batas maksimal.`
          : pIdx === 0
            ? `Fase pembuka (${pal.label}): pola serangan dasar dengan celah menghindar terukur.`
            : `Fase evolusi ${pIdx + 1} (${pal.label}): armor retak bercahaya, senjata aktif, dan variasi serangan khusus meningkat.`,
        tips: isLast
          ? 'Fokus pada jalur aman saat telegraph merah muncul; manfaatkan jeda recovery dan Skill/Shield.'
          : 'Pelajari ritme proyektil dan simpan Mega Bomb/Skill untuk fase berikutnya.',
      });
    });
  });

  return Object.freeze(registry);
}

export const BOSS_PHASE_REGISTRY = buildModernBossPhaseRegistry();

export function getBossPhases(bossId) {
  return BOSS_PHASE_REGISTRY[bossId] || [];
}

export function getBossPhaseConfig(bossId, phaseIndex = 0) {
  const phases = getBossPhases(bossId);
  if (phases.length === 0) return null;
  const clamped = Math.max(0, Math.min(phases.length - 1, phaseIndex));
  return phases[clamped];
}
