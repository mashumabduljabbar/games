import {
  MISSION_VERSION,
  MAX_MISSION_HISTORY,
  DAILY_MISSION_COUNT,
  ACTIVE_CHALLENGE_COUNT,
  MISSION_STATUS,
  COMPLETION_BONUSES,
  DAILY_LOGIN_REWARDS,
  DAILY_MISSION_POOL,
  WEEKLY_MISSIONS,
  CAREER_MISSIONS,
  SPECIAL_CHALLENGES_POOL,
} from '../config/missions.config.js';
import {
  getLocalDayPeriodId,
  getLocalWeekPeriodId,
  getRemainingDailySeconds,
  getRemainingWeeklySeconds,
  seededPick,
  detectClockRollback,
} from './CalendarSystem.js';

export function createDefaultMissionData() {
  return {
    missionVersion: MISSION_VERSION,
    lastObservedTimestamp: null,
    clockRollbackDetected: false,
    daily: {
      periodId: null,
      missions: [], // [{ id, progress, status, completedAt, claimedAt }]
      bonusClaimed: false,
    },
    weekly: {
      periodId: null,
      missions: [],
      bonusClaimed: false,
    },
    challenges: {
      periodId: null,
      missions: [],
    },
    career: {
      progress: {}, // extra lifetime counters not in StorageSystem.stats
      claimedIds: [],
    },
    login: {
      cycleDay: 0, // 0..6 (next claimable is cycleDay + 1)
      lastClaimPeriodId: null,
      totalClaims: 0,
    },
    unclaimedInbox: [], // completed missions from expired periods still claimable
    claimedKeys: [], // permanent anti-duplicate keys: `${kind}:${periodId}:${missionId}`
    history: [], // capped at MAX_MISSION_HISTORY
  };
}

export class MissionSystem {
  constructor({
    storage,
    progressionSystem = null,
    resourceSystem = null,
    hangarSystem = null,
    unitUpgradeSystem = null,
    now = () => new Date(),
  }) {
    this.storage = storage;
    this.progressionSystem = progressionSystem;
    this.resourceSystem = resourceSystem;
    this.hangarSystem = hangarSystem;
    this.unitUpgradeSystem = unitUpgradeSystem;
    this.now = now;
    this._inFlightClaims = new Set();
    this.syncPeriods();
  }

  _getNowDate() {
    const val = this.now();
    return val instanceof Date ? val : new Date(val);
  }

  _hasUnlockedCharacter() {
    if (!this.hangarSystem) return false;
    const sum = this.hangarSystem.getSummary ? this.hangarSystem.getSummary() : null;
    return Boolean(sum && sum.charactersUnlocked > 0);
  }

  _save(data) {
    this.storage.saveMissionData(data);
  }

  _archiveExpiredCompleted(data, kind, periodId, list, templates) {
    if (!Array.isArray(list) || !periodId) return;
    const tplMap = new Map(templates.map((t) => [t.id, t]));
    for (const m of list) {
      const claimKey = `${kind}:${periodId}:${m.id}`;
      if (m.status === MISSION_STATUS.COMPLETED && !data.claimedKeys.includes(claimKey)) {
        const tpl = tplMap.get(m.id);
        if (tpl && !data.unclaimedInbox.some((i) => i.claimKey === claimKey)) {
          data.unclaimedInbox.push({
            claimKey,
            kind,
            periodId,
            missionId: m.id,
            name: tpl.name,
            xp: tpl.xp || 0,
            credits: tpl.credits || 0,
            crystals: tpl.crystals || 0,
            completedAt: m.completedAt || new Date().toISOString(),
          });
        }
      }
    }
  }

  syncPeriods() {
    const data = this.storage.getMissionData();
    const nowDate = this._getNowDate();
    const nowMs = nowDate.getTime();

    if (detectClockRollback(nowMs, data.lastObservedTimestamp)) {
      data.clockRollbackDetected = true;
      this._save(data);
      return { rotatedDaily: false, rotatedWeekly: false, clockRollback: true };
    }
    data.clockRollbackDetected = false;
    data.lastObservedTimestamp = Math.max(data.lastObservedTimestamp || 0, nowMs);

    const dayId = getLocalDayPeriodId(nowDate);
    const weekId = getLocalWeekPeriodId(nowDate);
    let rotatedDaily = false;
    let rotatedWeekly = false;

    // Daily rotation
    if (data.daily.periodId !== dayId) {
      if (data.daily.periodId) {
        this._archiveExpiredCompleted(data, 'daily', data.daily.periodId, data.daily.missions, DAILY_MISSION_POOL);
      }
      const hasChar = this._hasUnlockedCharacter();
      const eligiblePool = DAILY_MISSION_POOL.filter((m) => !m.requiresCharacter || hasChar);
      const picked = seededPick(eligiblePool, DAILY_MISSION_COUNT, `daily:${dayId}`);
      data.daily = {
        periodId: dayId,
        missions: picked.map((t) => ({
          id: t.id,
          progress: 0,
          status: MISSION_STATUS.ACTIVE,
          completedAt: null,
          claimedAt: null,
        })),
        bonusClaimed: false,
      };
      rotatedDaily = true;
    }

    // Weekly rotation (Monday 00:00 local)
    if (data.weekly.periodId !== weekId) {
      if (data.weekly.periodId) {
        this._archiveExpiredCompleted(data, 'weekly', data.weekly.periodId, data.weekly.missions, WEEKLY_MISSIONS);
      }
      data.weekly = {
        periodId: weekId,
        missions: WEEKLY_MISSIONS.map((t) => ({
          id: t.id,
          progress: 0,
          status: MISSION_STATUS.ACTIVE,
          completedAt: null,
          claimedAt: null,
        })),
        bonusClaimed: false,
      };
      rotatedWeekly = true;
    }

    // Special Challenges rotation (weekly)
    if (data.challenges.periodId !== weekId) {
      if (data.challenges.periodId) {
        this._archiveExpiredCompleted(
          data,
          'challenge',
          data.challenges.periodId,
          data.challenges.missions,
          SPECIAL_CHALLENGES_POOL
        );
      }
      const pickedCh = seededPick(SPECIAL_CHALLENGES_POOL, ACTIVE_CHALLENGE_COUNT, `challenge:${weekId}`);
      data.challenges = {
        periodId: weekId,
        missions: pickedCh.map((t) => ({
          id: t.id,
          progress: 0,
          status: MISSION_STATUS.ACTIVE,
          completedAt: null,
          claimedAt: null,
        })),
      };
    }

    this._save(data);
    return { rotatedDaily, rotatedWeekly, clockRollback: false };
  }

  _updateMissionList(list, templates, metricDeltas, maxMetrics, nowIso) {
    const tplMap = new Map(templates.map((t) => [t.id, t]));
    const newlyCompleted = [];
    const progressed = [];

    for (const m of list) {
      if (m.status === MISSION_STATUS.COMPLETED || m.status === MISSION_STATUS.CLAIMED) continue;
      const tpl = tplMap.get(m.id);
      if (!tpl) continue;

      const prev = m.progress || 0;
      let next = prev;
      if (tpl.modeMax) {
        const val = maxMetrics[tpl.metric] || 0;
        if (val > next) next = val;
      } else {
        const delta = metricDeltas[tpl.metric] || 0;
        if (delta > 0) next = prev + delta;
      }

      if (next > prev) {
        m.progress = Math.min(tpl.target, next);
        progressed.push({ id: m.id, name: tpl.name, progress: m.progress, target: tpl.target });
        if (m.progress >= tpl.target) {
          m.status = MISSION_STATUS.COMPLETED;
          m.completedAt = nowIso;
          newlyCompleted.push({ id: m.id, name: tpl.name, xp: tpl.xp, credits: tpl.credits, crystals: tpl.crystals });
        } else {
          m.status = MISSION_STATUS.IN_PROGRESS;
        }
      }
    }
    return { progressed, newlyCompleted };
  }

  recordGameplayEvent(metricDeltas = {}, maxMetrics = {}) {
    this.syncPeriods();
    const data = this.storage.getMissionData();
    const nowIso = this._getNowDate().toISOString();

    // Accumulate extra career counters
    const cp = data.career.progress || {};
    if (metricDeltas.elitesDestroyed) cp.totalElitesDestroyed = (cp.totalElitesDestroyed || 0) + metricDeltas.elitesDestroyed;
    if (metricDeltas.bombsUsed) cp.totalBombsUsed = (cp.totalBombsUsed || 0) + metricDeltas.bombsUsed;
    if (metricDeltas.skillActivations) cp.totalSkillActivations = (cp.totalSkillActivations || 0) + metricDeltas.skillActivations;
    if (metricDeltas.ultimateActivations) cp.totalUltimateActivations = (cp.totalUltimateActivations || 0) + metricDeltas.ultimateActivations;
    if (metricDeltas.noLifeLostClears) cp.totalNoLifeLostClears = (cp.totalNoLifeLostClears || 0) + metricDeltas.noLifeLostClears;
    if (metricDeltas.highAccuracyRuns) cp.highAccuracyRuns = (cp.highAccuracyRuns || 0) + metricDeltas.highAccuracyRuns;
    if (metricDeltas.classicBossRushWins) cp.classicBossRushWins = (cp.classicBossRushWins || 0) + metricDeltas.classicBossRushWins;
    if (metricDeltas.modernBossRushWins) cp.modernBossRushWins = (cp.modernBossRushWins || 0) + metricDeltas.modernBossRushWins;
    if (metricDeltas.hardBossRushWins) cp.hardBossRushWins = (cp.hardBossRushWins || 0) + metricDeltas.hardBossRushWins;
    if (maxMetrics.bossRushDefeated) cp.bestBossRushDefeated = Math.max(cp.bestBossRushDefeated || 0, maxMetrics.bossRushDefeated);
    if (maxMetrics.modernBossRushDefeated) cp.bestModernBossRushDefeated = Math.max(cp.bestModernBossRushDefeated || 0, maxMetrics.modernBossRushDefeated);
    data.career.progress = cp;

    const dRes = this._updateMissionList(data.daily.missions, DAILY_MISSION_POOL, metricDeltas, maxMetrics, nowIso);
    const wRes = this._updateMissionList(data.weekly.missions, WEEKLY_MISSIONS, metricDeltas, maxMetrics, nowIso);
    const cRes = this._updateMissionList(data.challenges.missions, SPECIAL_CHALLENGES_POOL, metricDeltas, maxMetrics, nowIso);

    this._save(data);
    return {
      progressed: [...dRes.progressed, ...wRes.progressed, ...cRes.progressed],
      newlyCompleted: [...dRes.newlyCompleted, ...wRes.newlyCompleted, ...cRes.newlyCompleted],
    };
  }

  getCareerMetricValue(metric) {
    const data = this.storage.getMissionData();
    const stats = this.storage.getStats ? this.storage.getStats() : {};
    const cp = data.career?.progress || {};

    switch (metric) {
      case 'totalEnemiesDestroyed': return stats.enemiesDestroyed || 0;
      case 'totalBossesDefeated': return stats.bossesDefeated || 0;
      case 'highestSurvivalWave': return stats.highestSurvivalWave || 0;
      case 'classicCompletedLevels': {
        const p = this.storage.getCampaignProgress('classic');
        return Array.isArray(p?.completedLevels) ? p.completedLevels.length : 0;
      }
      case 'modernCompletedLevels': {
        const p = this.storage.getCampaignProgress('modern');
        return Array.isArray(p?.completedLevels) ? p.completedLevels.length : 0;
      }
      case 'unlockedUnitsCount':
        return this.hangarSystem ? this.hangarSystem.getSummary().unlocked : 1;
      case 'playerLevel':
        return this.progressionSystem ? this.progressionSystem.getSnapshot().level : 1;
      case 'maxedUnitsCount': {
        if (!this.unitUpgradeSystem || !this.hangarSystem) return 0;
        const units = this.hangarSystem.getAllUnitsWithStatus();
        return units.filter((u) => this.unitUpgradeSystem.getTotalUpgradeLevels(u.id) >= 50).length;
      }
      default:
        return cp[metric] || 0;
    }
  }

  getDailyLoginStatus() {
    this.syncPeriods();
    const data = this.storage.getMissionData();
    const todayId = getLocalDayPeriodId(this._getNowDate());
    const alreadyClaimedToday = data.login.lastClaimPeriodId === todayId;
    const nextDayIndex = (data.login.cycleDay || 0) % DAILY_LOGIN_REWARDS.length;
    const canClaim = !alreadyClaimedToday && !data.clockRollbackDetected;
    return {
      todayId,
      canClaim,
      alreadyClaimedToday,
      clockRollbackDetected: Boolean(data.clockRollbackDetected),
      currentCycleDay: nextDayIndex + 1,
      totalClaims: data.login.totalClaims || 0,
      rewards: DAILY_LOGIN_REWARDS.map((r, idx) => ({
        ...r,
        claimed: idx < nextDayIndex || (alreadyClaimedToday && idx === nextDayIndex),
        isToday: !alreadyClaimedToday && idx === nextDayIndex,
      })),
    };
  }

  claimDailyLogin() {
    const status = this.getDailyLoginStatus();
    if (!status.canClaim) {
      return { ok: false, reason: status.clockRollbackDetected ? 'CLOCK_ROLLBACK' : 'ALREADY_CLAIMED' };
    }
    const data = this.storage.getMissionData();
    const claimKey = `login:${status.todayId}`;
    if (data.claimedKeys.includes(claimKey) || this._inFlightClaims.has(claimKey)) {
      return { ok: false, duplicate: true, reason: 'ALREADY_CLAIMED' };
    }

    this._inFlightClaims.add(claimKey);
    try {
      const idx = (data.login.cycleDay || 0) % DAILY_LOGIN_REWARDS.length;
      const reward = DAILY_LOGIN_REWARDS[idx];
      this._grantReward(claimKey, reward.xp, reward.credits, reward.crystals, `Hadiah Login ${reward.label}`);

      data.claimedKeys.push(claimKey);
      data.login.lastClaimPeriodId = status.todayId;
      data.login.cycleDay = (idx + 1) % DAILY_LOGIN_REWARDS.length;
      data.login.totalClaims = (data.login.totalClaims || 0) + 1;
      this._appendHistory(data, {
        missionId: `login_day_${reward.day}`,
        name: `Hadiah Login ${reward.label}`,
        kind: 'login',
        periodId: status.todayId,
        completedAt: this._getNowDate().toISOString(),
        claimedAt: this._getNowDate().toISOString(),
        xp: reward.xp,
        credits: reward.credits,
        crystals: reward.crystals,
      });
      this._save(data);
      return { ok: true, reward, claimKey };
    } finally {
      this._inFlightClaims.delete(claimKey);
    }
  }

  _grantReward(txKey, xp, credits, crystals, reason) {
    if (xp > 0 && this.progressionSystem) {
      this.progressionSystem.awardXP({
        rewardId: `mission_xp:${txKey}`,
        baseXP: xp,
        applyDifficultyMultiplier: false,
        source: 'mission',
      });
    }
    if ((credits > 0 || crystals > 0) && this.resourceSystem) {
      this.resourceSystem.earn({
        txId: `mission_res:${txKey}`,
        credits,
        crystals,
        reason,
        recordHistory: true,
      });
    }
  }

  _appendHistory(data, entry) {
    if (!Array.isArray(data.history)) data.history = [];
    data.history.unshift(entry);
    if (data.history.length > MAX_MISSION_HISTORY) {
      data.history = data.history.slice(0, MAX_MISSION_HISTORY);
    }
  }

  claimMission(kind, missionId) {
    this.syncPeriods();
    const data = this.storage.getMissionData();
    const nowIso = this._getNowDate().toISOString();

    if (kind === 'inbox') {
      const idx = data.unclaimedInbox.findIndex((i) => i.claimKey === missionId);
      if (idx === -1) return { ok: false, reason: 'NOT_FOUND' };
      const item = data.unclaimedInbox[idx];
      if (data.claimedKeys.includes(item.claimKey)) {
        data.unclaimedInbox.splice(idx, 1);
        this._save(data);
        return { ok: false, duplicate: true, reason: 'ALREADY_CLAIMED' };
      }
      this._grantReward(item.claimKey, item.xp, item.credits, item.crystals, `Klaim Misi: ${item.name}`);
      data.claimedKeys.push(item.claimKey);
      data.unclaimedInbox.splice(idx, 1);
      this._appendHistory(data, {
        missionId: item.missionId,
        name: item.name,
        kind: item.kind,
        periodId: item.periodId,
        completedAt: item.completedAt,
        claimedAt: nowIso,
        xp: item.xp,
        credits: item.credits,
        crystals: item.crystals,
      });
      this._save(data);
      return { ok: true, xp: item.xp, credits: item.credits, crystals: item.crystals };
    }

    if (kind === 'career') {
      const tpl = CAREER_MISSIONS.find((c) => c.id === missionId);
      if (!tpl) return { ok: false, reason: 'NOT_FOUND' };
      const claimKey = `career:permanent:${tpl.id}`;
      if (data.claimedKeys.includes(claimKey) || data.career.claimedIds.includes(tpl.id)) {
        return { ok: false, duplicate: true, reason: 'ALREADY_CLAIMED' };
      }
      const val = this.getCareerMetricValue(tpl.metric);
      if (val < tpl.target) return { ok: false, reason: 'NOT_COMPLETED' };
      this._grantReward(claimKey, tpl.xp, tpl.credits, tpl.crystals, `Misi Karier: ${tpl.name}`);
      data.claimedKeys.push(claimKey);
      data.career.claimedIds.push(tpl.id);
      this._appendHistory(data, {
        missionId: tpl.id,
        name: tpl.name,
        kind: 'career',
        periodId: 'permanent',
        completedAt: nowIso,
        claimedAt: nowIso,
        xp: tpl.xp,
        credits: tpl.credits,
        crystals: tpl.crystals,
      });
      this._save(data);
      return { ok: true, xp: tpl.xp, credits: tpl.credits, crystals: tpl.crystals };
    }

    const bucket = kind === 'daily' ? data.daily : kind === 'weekly' ? data.weekly : data.challenges;
    const templates =
      kind === 'daily' ? DAILY_MISSION_POOL : kind === 'weekly' ? WEEKLY_MISSIONS : SPECIAL_CHALLENGES_POOL;
    const periodId = bucket.periodId;
    const item = bucket.missions.find((m) => m.id === missionId);
    const tpl = templates.find((t) => t.id === missionId);
    if (!item || !tpl) return { ok: false, reason: 'NOT_FOUND' };

    const claimKey = `${kind}:${periodId}:${missionId}`;
    if (item.status === MISSION_STATUS.CLAIMED || data.claimedKeys.includes(claimKey) || this._inFlightClaims.has(claimKey)) {
      return { ok: false, duplicate: true, reason: 'ALREADY_CLAIMED' };
    }
    if (item.progress < tpl.target || item.status !== MISSION_STATUS.COMPLETED) {
      return { ok: false, reason: 'NOT_COMPLETED' };
    }

    this._inFlightClaims.add(claimKey);
    try {
      this._grantReward(claimKey, tpl.xp, tpl.credits, tpl.crystals, `Misi ${kind}: ${tpl.name}`);
      item.status = MISSION_STATUS.CLAIMED;
      item.claimedAt = nowIso;
      data.claimedKeys.push(claimKey);
      this._appendHistory(data, {
        missionId: tpl.id,
        name: tpl.name,
        kind,
        periodId,
        completedAt: item.completedAt || nowIso,
        claimedAt: nowIso,
        xp: tpl.xp,
        credits: tpl.credits,
        crystals: tpl.crystals,
      });

      // Check completion bonus (all 5 daily or all 7 weekly claimed)
      let bonusGranted = null;
      if (kind === 'daily' && !data.daily.bonusClaimed) {
        const allDone = data.daily.missions.every((m) => m.status === MISSION_STATUS.CLAIMED);
        const bKey = `bonus:daily:${periodId}`;
        if (allDone && !data.claimedKeys.includes(bKey)) {
          const b = COMPLETION_BONUSES.dailyAll;
          this._grantReward(bKey, b.xp, b.credits, b.crystals, b.name);
          data.daily.bonusClaimed = true;
          data.claimedKeys.push(bKey);
          bonusGranted = b;
        }
      } else if (kind === 'weekly' && !data.weekly.bonusClaimed) {
        const allDone = data.weekly.missions.every((m) => m.status === MISSION_STATUS.CLAIMED);
        const bKey = `bonus:weekly:${periodId}`;
        if (allDone && !data.claimedKeys.includes(bKey)) {
          const b = COMPLETION_BONUSES.weeklyAll;
          this._grantReward(bKey, b.xp, b.credits, b.crystals, b.name);
          data.weekly.bonusClaimed = true;
          data.claimedKeys.push(bKey);
          bonusGranted = b;
        }
      }

      this._save(data);
      return { ok: true, xp: tpl.xp, credits: tpl.credits, crystals: tpl.crystals, bonusGranted };
    } finally {
      this._inFlightClaims.delete(claimKey);
    }
  }

  claimAll() {
    this.syncPeriods();
    const view = this.getMissionCenterView();
    let claimedCount = 0;
    let totalXp = 0;
    let totalCredits = 0;
    let totalCrystals = 0;

    for (const m of view.daily.missions) {
      if (m.status === MISSION_STATUS.COMPLETED) {
        const r = this.claimMission('daily', m.id);
        if (r.ok) {
          claimedCount++;
          totalXp += r.xp + (r.bonusGranted?.xp || 0);
          totalCredits += r.credits + (r.bonusGranted?.credits || 0);
          totalCrystals += r.crystals + (r.bonusGranted?.crystals || 0);
        }
      }
    }
    for (const m of view.weekly.missions) {
      if (m.status === MISSION_STATUS.COMPLETED) {
        const r = this.claimMission('weekly', m.id);
        if (r.ok) {
          claimedCount++;
          totalXp += r.xp + (r.bonusGranted?.xp || 0);
          totalCredits += r.credits + (r.bonusGranted?.credits || 0);
          totalCrystals += r.crystals + (r.bonusGranted?.crystals || 0);
        }
      }
    }
    for (const m of view.challenges.missions) {
      if (m.status === MISSION_STATUS.COMPLETED) {
        const r = this.claimMission('challenge', m.id);
        if (r.ok) {
          claimedCount++;
          totalXp += r.xp;
          totalCredits += r.credits;
          totalCrystals += r.crystals;
        }
      }
    }
    for (const m of view.career.missions) {
      if (m.status === MISSION_STATUS.COMPLETED) {
        const r = this.claimMission('career', m.id);
        if (r.ok) {
          claimedCount++;
          totalXp += r.xp;
          totalCredits += r.credits;
          totalCrystals += r.crystals;
        }
      }
    }
    for (const item of [...view.unclaimedInbox]) {
      const r = this.claimMission('inbox', item.claimKey);
      if (r.ok) {
        claimedCount++;
        totalXp += r.xp;
        totalCredits += r.credits;
        totalCrystals += r.crystals;
      }
    }

    return { claimedCount, totalXp, totalCredits, totalCrystals };
  }

  getMissionCenterView() {
    this.syncPeriods();
    const data = this.storage.getMissionData();
    const nowDate = this._getNowDate();

    const hydrate = (list, templates) => {
      const map = new Map(templates.map((t) => [t.id, t]));
      return list
        .map((m) => {
          const tpl = map.get(m.id);
          if (!tpl) return null;
          return {
            ...tpl,
            progress: m.progress || 0,
            status: m.status,
            percent: Math.min(100, Math.round(((m.progress || 0) / Math.max(1, tpl.target)) * 100)),
          };
        })
        .filter(Boolean);
    };

    const dailyMissions = hydrate(data.daily.missions, DAILY_MISSION_POOL);
    const weeklyMissions = hydrate(data.weekly.missions, WEEKLY_MISSIONS);
    const challengeMissions = hydrate(data.challenges.missions, SPECIAL_CHALLENGES_POOL);
    const careerMissions = CAREER_MISSIONS.map((tpl) => {
      const val = this.getCareerMetricValue(tpl.metric);
      const claimed = data.career.claimedIds.includes(tpl.id);
      const status = claimed
        ? MISSION_STATUS.CLAIMED
        : val >= tpl.target
          ? MISSION_STATUS.COMPLETED
          : val > 0
            ? MISSION_STATUS.IN_PROGRESS
            : MISSION_STATUS.ACTIVE;
      return {
        ...tpl,
        progress: Math.min(tpl.target, val),
        status,
        percent: Math.min(100, Math.round((Math.min(tpl.target, val) / Math.max(1, tpl.target)) * 100)),
      };
    });

    const login = this.getDailyLoginStatus();
    const claimableCount =
      dailyMissions.filter((m) => m.status === MISSION_STATUS.COMPLETED).length +
      weeklyMissions.filter((m) => m.status === MISSION_STATUS.COMPLETED).length +
      challengeMissions.filter((m) => m.status === MISSION_STATUS.COMPLETED).length +
      careerMissions.filter((m) => m.status === MISSION_STATUS.COMPLETED).length +
      (data.unclaimedInbox?.length || 0) +
      (login.canClaim ? 1 : 0);

    return {
      daily: {
        periodId: data.daily.periodId,
        remainingSeconds: getRemainingDailySeconds(nowDate),
        bonusClaimed: Boolean(data.daily.bonusClaimed),
        missions: dailyMissions,
      },
      weekly: {
        periodId: data.weekly.periodId,
        remainingSeconds: getRemainingWeeklySeconds(nowDate),
        bonusClaimed: Boolean(data.weekly.bonusClaimed),
        missions: weeklyMissions,
      },
      challenges: {
        periodId: data.challenges.periodId,
        remainingSeconds: getRemainingWeeklySeconds(nowDate),
        missions: challengeMissions,
      },
      career: {
        missions: careerMissions,
      },
      login,
      unclaimedInbox: [...(data.unclaimedInbox || [])],
      history: [...(data.history || [])],
      claimableCount,
    };
  }
}
