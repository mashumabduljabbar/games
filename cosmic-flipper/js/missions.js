(function (global) {
  'use strict';

  const RANKS = [
    { id: 'rank_0', name: 'Kadet Antariksa', minMissions: 0, minScore: 0 },
    { id: 'rank_1', name: 'Pilot Orbit', minMissions: 1, minScore: 25000 },
    { id: 'rank_2', name: 'Penjelajah Bintang', minMissions: 2, minScore: 75000 },
    { id: 'rank_3', name: 'Penjaga Galaksi', minMissions: 3, minScore: 160000 },
    { id: 'rank_4', name: 'Kapten Antariksa', minMissions: 4, minScore: 300000 },
    { id: 'rank_5', name: 'Komandan Nebula', minMissions: 5, minScore: 500000 },
    { id: 'rank_6', name: 'Pelindung Kosmik', minMissions: 6, minScore: 800000 },
    { id: 'rank_7', name: 'Marsekal Bintang', minMissions: 7, minScore: 1200000 },
    { id: 'rank_8', name: 'Legenda Galaksi', minMissions: 8, minScore: 2000000 }
  ];

  const MISSIONS = [
    {
      id: 'launch_seq',
      name: 'Peluncuran Roket',
      desc: 'Nyalakan 4 jalur lintasan atas (O-R-B) untuk menyalakan pendorong.',
      eventType: 'rollover',
      goal: 4,
      reward: 25000,
      effect: 'ballSaver'
    },
    {
      id: 'asteroid_def',
      name: 'Pertahanan Asteroid',
      desc: 'Hantam 8 bumper asteroid di tengah arena.',
      eventType: 'bumper',
      goal: 8,
      reward: 45000,
      effect: 'multiplier'
    },
    {
      id: 'reactor_rech',
      name: 'Pengisian Reaktor',
      desc: 'Tembak 5 target energi di sisi kiri atau kanan.',
      eventType: 'target',
      goal: 5,
      reward: 65000,
      effect: 'ballSaver'
    },
    {
      id: 'sat_rescue',
      name: 'Penyelamatan Satelit',
      desc: 'Selesaikan 2 tembakan jalur Ramp Orbit kiri atas.',
      eventType: 'ramp',
      goal: 2,
      reward: 90000,
      effect: 'multiplier'
    },
    {
      id: 'warp_drive',
      name: 'Aktivasi Mesin Warp',
      desc: 'Putar Spinner Hyperspace sebanyak 12 putaran.',
      eventType: 'spinner',
      goal: 12,
      reward: 120000,
      effect: 'ballSaver'
    },
    {
      id: 'alien_signal',
      name: 'Sinyal Alien',
      desc: 'Kenai 6 target atau jalur lintasan untuk memecahkan sinyal.',
      eventType: 'targetOrRollover',
      goal: 6,
      reward: 150000,
      effect: 'multiplier'
    },
    {
      id: 'black_hole',
      name: 'Lolos dari Lubang Hitam',
      desc: 'Masuk ke Ramp Orbit atau Portal Warp sebanyak 3 kali.',
      eventType: 'rampOrKicker',
      goal: 3,
      reward: 200000,
      effect: 'ballSaver'
    },
    {
      id: 'galactic_conq',
      name: 'Penaklukan Galaksi',
      desc: 'Kumpulkan 15 hantaman besar (bumper, target, ramp, portal).',
      eventType: 'anyMajor',
      goal: 15,
      reward: 250000,
      effect: 'jackpot'
    }
  ];

  const ACHIEVEMENTS = [
    { id: 'first_launch', name: 'Lepas Landas!', desc: 'Luncurkan bola pertama Anda ke orbit.' },
    { id: 'mission_1', name: 'Misi Selesai', desc: 'Selesaikan satu Misi Galaksi.' },
    { id: 'multiball_master', name: 'Multi Bola Kosmik', desc: 'Aktifkan mode Multi Bola 3 bola.' },
    { id: 'combo_5', name: 'Kombo Hiper', desc: 'Capai rangkaian kombo 5x.' },
    { id: 'rank_captain', name: 'Kapten Antariksa', desc: 'Raih kenaikan pangkat Kapten Antariksa.' },
    { id: 'score_250k', name: 'Seperempat Juta', desc: 'Raih 250.000 poin dalam satu permainan.' },
    { id: 'jackpot_hit', name: 'Jackpot Galaksi', desc: 'Raih Jackpot 100.000+ saat Multi Bola.' },
    { id: 'legend_rank', name: 'Legenda Galaksi', desc: 'Selesaikan semua 8 Misi Galaksi.' }
  ];

  class MissionManager {
    constructor() {
      this.reset();
    }

    reset() {
      this.rankIndex = 0;
      this.completedCount = 0;
      this.completedIds = [];
      this.missionIndex = 0;
      this.activeMission = null;
      this.progress = 0;
      this.activationHits = 0;
      this.activationRequired = 2;
    }

    getRank() {
      return RANKS[Math.min(this.rankIndex, RANKS.length - 1)];
    }

    getRankProgress(score) {
      if (this.rankIndex >= RANKS.length - 1) return 1;
      const next = RANKS[this.rankIndex + 1];
      const byMissions = this.completedCount / Math.max(1, next.minMissions);
      const byScore = score / Math.max(1, next.minScore);
      return Math.min(1, Math.max(byMissions, byScore * 0.7));
    }

    startNextMission() {
      const m = MISSIONS[this.missionIndex % MISSIONS.length];
      this.activeMission = m;
      this.progress = 0;
      this.activationHits = 0;
      return m;
    }

    onEvent(type, amount, score) {
      const result = {
        started: null,
        completed: null,
        promoted: null,
        distinctCompleted: this.completedIds.length,
        progressChanged: false
      };

      if (!this.activeMission) {
        if (type === 'target' || type === 'rollover' || type === 'ramp' || type === 'kicker') {
          this.activationHits += 1;
          result.progressChanged = true;
          if (this.activationHits >= this.activationRequired) {
            result.started = this.startNextMission();
          }
        }
        return result;
      }

      const m = this.activeMission;
      const matches =
        m.eventType === type ||
        (m.eventType === 'targetOrRollover' && (type === 'target' || type === 'rollover')) ||
        (m.eventType === 'rampOrKicker' && (type === 'ramp' || type === 'kicker')) ||
        (m.eventType === 'anyMajor' && (type === 'bumper' || type === 'target' || type === 'ramp' || type === 'kicker'));

      if (matches) {
        this.progress += (amount || 1);
        result.progressChanged = true;
        if (this.progress >= m.goal) {
          result.completed = m;
          this.completedCount += 1;
          if (!this.completedIds.includes(m.id)) this.completedIds.push(m.id);
          result.distinctCompleted = this.completedIds.length;
          this.missionIndex += 1;
          this.activeMission = null;
          this.progress = 0;
          this.activationHits = 0;
          result.promoted = this.checkPromotion(score + m.reward);
        }
      }
      return result;
    }

    checkPromotion(score) {
      let promotedTo = null;
      while (this.rankIndex < RANKS.length - 1) {
        const next = RANKS[this.rankIndex + 1];
        if (this.completedCount >= next.minMissions || score >= next.minScore) {
          this.rankIndex += 1;
          promotedTo = RANKS[this.rankIndex];
        } else {
          break;
        }
      }
      return promotedTo;
    }

    serialize() {
      return {
        rankIndex: this.rankIndex,
        completedCount: this.completedCount,
        completedIds: this.completedIds.slice(),
        missionIndex: this.missionIndex,
        activeMissionId: this.activeMission ? this.activeMission.id : null,
        progress: this.progress,
        activationHits: this.activationHits
      };
    }

    deserialize(data) {
      if (!data || typeof data !== 'object') return;
      this.rankIndex = Math.max(0, Math.min(RANKS.length - 1, Number(data.rankIndex) || 0));
      this.completedCount = Math.max(0, Number(data.completedCount) || 0);
      this.completedIds = Array.isArray(data.completedIds) ? data.completedIds.slice() : [];
      this.missionIndex = Math.max(0, Number(data.missionIndex) || 0);
      this.activeMission = MISSIONS.find((m) => m.id === data.activeMissionId) || null;
      this.progress = Math.max(0, Number(data.progress) || 0);
      this.activationHits = Math.max(0, Number(data.activationHits) || 0);
    }
  }

  global.CosmicMissions = {
    RANKS,
    MISSIONS,
    ACHIEVEMENTS,
    MissionManager
  };
})(window);
