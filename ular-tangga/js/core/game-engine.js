import { StateMachine, GAME_STATES } from './state-machine.js';
import { Dice } from './dice.js';
import { calculateMovementPath, findLadderAt, findSnakeAt, shouldGrantExtraTurn } from './game-rules.js';
import { grantRandomPowerUp, applyPowerUpEffect } from './powerups.js';
import { generateId } from '../utils/helpers.js';

/**
 * Pure, deterministic-after-roll Game Engine decoupled from UI/Rendering.
 */
export class GameEngine {
  constructor(state) {
    this.state = state;
    this.sm = new StateMachine(state.status || GAME_STATES.PLAYER_TURN);
  }

  getCurrentPlayer() {
    return this.state.players[this.state.currentPlayerIndex] || null;
  }

  addLog(text) {
    this.state.history.unshift({ id: generateId('log'), time: Date.now(), text });
    if (this.state.history.length > 80) this.state.history.length = 80;
  }

  bumpTransaction() {
    this.state.transactionId += 1;
    this.state.updatedAt = Date.now();
    this.state.status = this.sm.current;
  }

  canRoll(playerId = null) {
    if (this.sm.current !== GAME_STATES.PLAYER_TURN) return false;
    const current = this.getCurrentPlayer();
    if (!current || current.finished) return false;
    if (playerId && current.id !== playerId) return false;
    return true;
  }

  usePowerUp(playerId, powerUpId, targetPlayerId = null) {
    if (this.sm.current !== GAME_STATES.PLAYER_TURN) {
      return { ok: false, reason: 'Power Up hanya dapat digunakan saat giliran aktif.' };
    }
    const player = this.getCurrentPlayer();
    if (!player || player.id !== playerId) {
      return { ok: false, reason: 'Bukan giliran pemain ini.' };
    }
    const result = applyPowerUpEffect(this.state, player, powerUpId, targetPlayerId);
    if (result.ok) {
      this.addLog(result.message);
      this.bumpTransaction();
    }
    return result;
  }

  /**
   * Executes a single turn's dice roll and computes the full step-by-step outcome.
   * Accepts optional rollMeta ({ rollId, holdDurationMs, power, timestamp, method }) for v1.1.0.
   * Animations only visualize this precomputed outcome.
   */
  executeRoll(playerId = null, forcedDice = null, rollMeta = null) {
    if (!this.canRoll(playerId)) {
      return { ok: false, reason: 'Tidak dapat melempar dadu saat ini.' };
    }

    const player = this.getCurrentPlayer();

    // Check frozen status
    if (player.frozenTurns > 0) {
      player.frozenTurns -= 1;
      this.addLog(`${player.name} sedang membeku dan melewatkan giliran ini.`);
      this.advanceTurn(false);
      this.bumpTransaction();
      return { ok: true, skippedFrozen: true, player };
    }

    this.sm.transition(GAME_STATES.DICE_ROLLING);

    const meta = rollMeta || {
      rollId: generateId('roll'),
      holdDurationMs: 0,
      power: 50,
      timestamp: Date.now(),
      method: 'quick'
    };

    let diceValue;
    let dicePair = null;
    if (player.doubleDiceActive && forcedDice === null) {
      const dbl = Dice.rollDouble(meta);
      diceValue = dbl.total;
      dicePair = dbl.dice;
      player.doubleDiceActive = false;
    } else if (player.choiceDiceActive && forcedDice === null) {
      const dbl = Dice.rollDouble(meta);
      diceValue = Math.max(dbl.dice[0], dbl.dice[1]);
      dicePair = dbl.dice;
      player.choiceDiceActive = false;
    } else {
      diceValue = forcedDice !== null ? forcedDice : Dice.rollSingle(meta);
    }

    this.state.lastRollMeta = {
      rollId: meta.rollId,
      power: Math.max(0, Math.min(100, Number(meta.power) || 50)),
      holdDurationMs: Math.max(0, Math.min(5000, Number(meta.holdDurationMs) || 0)),
      method: meta.method || 'quick',
      diceValue
    };

    const bonus = player.bonusSteps || 0;
    player.bonusSteps = 0;
    const totalSteps = diceValue + bonus;

    player.stats.diceRolls += 1;
    if (diceValue === 6 || (dicePair && dicePair.includes(6))) {
      player.stats.sixesRolled += 1;
    }

    this.state.lastDice = diceValue;
    this.state.lastDicePair = dicePair;

    const startPos = player.position;
    const move = calculateMovementPath(
      startPos,
      totalSteps,
      this.state.board.totalCells,
      this.state.config.finishRule
    );

    this.sm.transition(GAME_STATES.PLAYER_MOVING);
    player.position = move.finalPos;

    let ladder = null;
    let snake = null;
    let shieldBlocked = false;
    let shieldSource = null; // 'snake_pity_protection' | 'powerup_shield'
    let snakeProtectionEarnedNow = false;
    let gainedPowerUp = null;

    // Check ladder or snake
    const foundLadder = findLadderAt(this.state.board, player.position);
    const foundSnake = findSnakeAt(this.state.board, player.position);
    const pityEnabled = this.state.config.snakeProtectionEnabled !== false;

    if (foundLadder) {
      this.sm.transition(GAME_STATES.LADDER_CLIMBING);
      ladder = foundLadder;
      player.position = foundLadder.to;
      player.stats.laddersClimbed += 1;
      if (!player.snakeProtectionAvailable) player.consecutiveSnakeHits = 0;
      this.addLog(`Hore! ${player.name} naik tangga dari kotak ${foundLadder.from} ke ${foundLadder.to}.`);
    } else if (foundSnake) {
      // Priority 1: Perlindungan Pantang Menyerah (snake_pity_protection)
      if (pityEnabled && player.snakeProtectionAvailable) {
        player.snakeProtectionAvailable = false;
        player.consecutiveSnakeHits = 0;
        player.stats.snakeProtectionUsed = (player.stats.snakeProtectionUsed || 0) + 1;
        player.stats.shieldsBlocked += 1;
        shieldBlocked = true;
        shieldSource = 'snake_pity_protection';
        this.addLog(`PERISAI BERHASIL! ${player.name} terlindungi dari ular di kotak ${foundSnake.from} dan tidak turun!`);
      } else if (player.hasShield) {
        // Priority 2: Power Up Perisai aktif (powerup_shield)
        player.hasShield = false;
        player.stats.shieldsBlocked += 1;
        shieldBlocked = true;
        shieldSource = 'powerup_shield';
        this.addLog(`Perisai Power Up melindungi ${player.name} dari ular di kotak ${foundSnake.from}!`);
      } else {
        // Normal snake slide
        this.sm.transition(GAME_STATES.SNAKE_SLIDING);
        snake = foundSnake;
        player.position = foundSnake.to;
        player.stats.snakesHit += 1;
        this.addLog(`Oh tidak! ${player.name} terkena ular dari kotak ${foundSnake.from} ke ${foundSnake.to}.`);

        if (pityEnabled && !player.snakeProtectionAvailable) {
          player.consecutiveSnakeHits = (player.consecutiveSnakeHits || 0) + 1;
          if (player.consecutiveSnakeHits >= 3) {
            player.snakeProtectionAvailable = true;
            player.consecutiveSnakeHits = 0;
            player.stats.snakeProtectionEarned = (player.stats.snakeProtectionEarned || 0) + 1;
            snakeProtectionEarnedNow = true;
            this.addLog(`PERLINDUNGAN TERBUKA! ${player.name} memperoleh Perisai Anti Ular!`);
          }
        }
      }
    } else if (move.blocked) {
      if (!player.snakeProtectionAvailable) player.consecutiveSnakeHits = 0;
      this.addLog(`${player.name} melempar ${diceValue}, tetapi melebihi garis akhir (aturan tepat).`);
    } else {
      if (!player.snakeProtectionAvailable) player.consecutiveSnakeHits = 0;
      const bonusNote = bonus > 0 ? ` (+${bonus})` : '';
      this.addLog(`${player.name} melempar ${diceValue}${bonusNote} dan maju ke kotak ${player.position}.`);
    }

    // Check Power Up cell
    if (
      this.state.config.powerUpMode &&
      Array.isArray(this.state.board.powerUpCells) &&
      this.state.board.powerUpCells.includes(player.position) &&
      player.position < this.state.board.totalCells
    ) {
      gainedPowerUp = grantRandomPowerUp(player);
      if (gainedPowerUp) {
        this.addLog(`${player.name} mendapatkan Power Up: ${gainedPowerUp.name}!`);
      }
    }

    // Check finish
    let justFinished = false;
    let gameOver = false;
    if (player.position === this.state.board.totalCells && !player.finished) {
      player.finished = true;
      this.state.rankings.push(player.id);
      player.rank = this.state.rankings.length;
      justFinished = true;
      this.sm.transition(GAME_STATES.PLAYER_FINISHED);
      this.addLog(`Selamat! ${player.name} meraih peringkat #${player.rank}!`);

      const unfinished = this.state.players.filter(p => !p.finished);
      const isTeamMode = this.state.config.mode === 'team' && Boolean(player.teamId);
      if (isTeamMode) {
        const teamRule = this.state.config.teamVictoryRule || 'all';
        const teamMembers = this.state.players.filter(p => p.teamId === player.teamId);
        const teamWon = teamRule === 'first'
          ? true
          : teamMembers.every(m => m.finished);
        if (teamWon) {
          this.state.winningTeamId = player.teamId;
          this.state.winningTeamName = player.teamName || player.teamId;
          gameOver = true;
          this.sm.transition(GAME_STATES.GAME_OVER);
        }
      } else if (!this.state.config.determineAllRanks || unfinished.length <= 1) {
        // Assign last remaining player automatically
        if (unfinished.length === 1) {
          unfinished[0].finished = true;
          this.state.rankings.push(unfinished[0].id);
          unfinished[0].rank = this.state.rankings.length;
        }
        gameOver = true;
        this.sm.transition(GAME_STATES.GAME_OVER);
      }
    }

    let extraTurn = false;
    if (!gameOver) {
      const rolledSix = diceValue === 6 || (dicePair && dicePair.includes(6));
      extraTurn = shouldGrantExtraTurn(
        rolledSix ? 6 : diceValue,
        this.state.config.extraTurnOnSix,
        justFinished,
        this.state.consecutiveSixes
      );

      if (extraTurn) {
        this.state.consecutiveSixes += 1;
        this.state.extraTurnPending = true;
        this.sm.transition(GAME_STATES.EXTRA_TURN);
        this.sm.transition(GAME_STATES.PLAYER_TURN);
      } else {
        this.state.consecutiveSixes = 0;
        this.state.extraTurnPending = false;
        this.advanceTurn(true);
      }
    }

    this.bumpTransaction();

    return {
      ok: true,
      playerId: player.id,
      playerName: player.name,
      diceValue,
      dicePair,
      rollMeta: this.state.lastRollMeta,
      bonus,
      startPos,
      path: move.path,
      bounced: move.bounced,
      blocked: move.blocked,
      ladder,
      snake,
      shieldBlocked,
      shieldSource,
      snakeProtectionEarnedNow,
      gainedPowerUp,
      finalPos: player.position,
      justFinished,
      rank: player.rank,
      extraTurn,
      gameOver
    };
  }

  advanceTurn(transitionSm = true) {
    if (transitionSm && this.sm.current !== GAME_STATES.NEXT_PLAYER) {
      this.sm.transition(GAME_STATES.NEXT_PLAYER);
    }
    const total = this.state.players.length;
    let nextIdx = this.state.currentPlayerIndex;
    for (let i = 0; i < total; i++) {
      nextIdx = (nextIdx + 1) % total;
      if (!this.state.players[nextIdx].finished) {
        this.state.currentPlayerIndex = nextIdx;
        this.state.turnCount += 1;
        if (this.sm.current !== GAME_STATES.PLAYER_TURN) {
          this.sm.transition(GAME_STATES.PLAYER_TURN);
        }
        return;
      }
    }
    this.sm.transition(GAME_STATES.GAME_OVER);
  }
}
