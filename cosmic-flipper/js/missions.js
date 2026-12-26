(function (global) {
  'use strict';

  const RANKS = [
    { name: 'Star Rookie', minMissions: 0, minScore: 0 },
    { name: 'Orbital Pilot', minMissions: 1, minScore: 25000 },
    { name: 'Nova Scout', minMissions: 2, minScore: 75000 },
    { name: 'Galaxy Ranger', minMissions: 3, minScore: 160000 },
    { name: 'Stellar Captain', minMissions: 4, minScore: 280000 },
    { name: 'Nebula Commander', minMissions: 5, minScore: 450000 },
    { name: 'Cosmic Guardian', minMissions: 6, minScore: 700000 },
    { name: 'Star Marshal', minMissions: 7, minScore: 1000000 },
    { name: 'Galactic Legend', minMissions: 8, minScore: 1500000 }
  ];

  const MISSIONS = [
    {
      id: 'launch_seq',
      name: 'Launch Sequence',
      desc: 'Light 4 top rollover lanes to ignite thrusters.',
      eventType: 'rollover',
      goal: 4,
      reward: 25000,
      effect: 'ballSaver'
    },
    {
      id: 'asteroid_def',
      name: 'Asteroid Defense',
      desc: 'Smash 8 bumper impacts to clear the asteroid field.',
      eventType: 'bumper',
      goal: 8,
      reward: 45000,
      effect: 'multiplier'
    },
    {
      id: 'reactor_rech',
      name: 'Reactor Recharge',
      desc: 'Hit 5 energy drop targets to charge the core.',
      eventType: 'target',
      goal: 5,
      reward: 65000,
      effect: 'multiball'
    },
    {
      id: 'sat_rescue',
      name: 'Satellite Rescue',
      desc: 'Complete 2 orbital ramp shots to recover the probe.',
      eventType: 'ramp',
      goal: 2,
      reward: 90000,
      effect: 'ballSaver'
    },
    {
      id: 'warp_drive',
      name: 'Warp Drive Activation',
      desc: 'Spin the hyperspace spinner 12 rotations.',
      eventType: 'spinner',
      goal: 12,
      reward: 120000,
      effect: 'multiplier'
    },
    {
      id: 'alien_signal',
      name: 'Alien Signal',
      desc: 'Strike 6 targets or rollovers to decode transmission.',
      eventType: 'targetOrRollover',
      goal: 6,
      reward: 150000,
      effect: 'multiball'
    },
    {
      id: 'black_hole',
      name: 'Black Hole Escape',
      desc: 'Trigger 3 ramps or kickers to break event horizon.',
      eventType: 'rampOrKicker',
      goal: 3,
      reward: 200000,
      effect: 'extraBall'
    },
    {
      id: 'galactic_conq',
      name: 'Galactic Conquest',
      desc: 'Land 15 high-energy hits (bumpers, targets, ramps) for Jackpot!',
      eventType: 'anyMajor',
      goal: 15,
      reward: 250000,
      effect: 'jackpotMultiball'
    }
  ];

  const ACHIEVEMENTS = [
    { id: 'first_launch', name: 'Liftoff!', desc: 'Launch your first pinball into orbit.' },
    { id: 'mission_1', name: 'Mission Accomplished', desc: 'Complete any Galactic Mission.' },
    { id: 'multiball_master', name: 'Cosmic Chaos', desc: 'Activate Multiball mode.' },
    { id: 'combo_5', name: 'Hyper Combo', desc: 'Reach a 5x shot combo.' },
    { id: 'rank_captain', name: 'Stellar Captain', desc: 'Earn promotion to Stellar Captain.' },
    { id: 'score_250k', name: 'Quarter Million', desc: 'Score 250,000 points in one game.' },
    { id: 'jackpot_hit', name: 'Galactic Jackpot', desc: 'Trigger a 100,000+ Jackpot.' },
    { id: 'legend_rank', name: 'Galactic Legend', desc: 'Complete all 8 missions.' }
  ];

  class MissionManager {
    constructor() {
      this.reset();
    }

    reset() {
      this.rankIndex = 0;
      this.completedCount = 0;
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
        progressChanged: false
      };

      if (!this.activeMission) {
        if (type === 'target' || type === 'rollover' || type === 'ramp' || type === 'kicker') {
          this.activationHits += 1;
          if (this.activationHits >= this.activationRequired) {
            result.started = this.startNextMission();
            result.progressChanged = true;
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
