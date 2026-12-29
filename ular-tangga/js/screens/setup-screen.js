import { APP_CONFIG } from '../config.js';
import { loadLastSetup, saveLastSetup } from '../storage/settings.js';
import { createGameState } from '../core/game-state.js';
import { createTournament } from '../core/tournament.js';
import { saveActiveGame, saveActiveTournament } from '../storage/save-manager.js';
import { achievementManager } from '../services/achievement-manager.js';
import { audioManager } from '../services/audio-manager.js';
import { sanitizePlayerName } from '../utils/validators.js';

export async function renderSetupScreen(root, ctx) {
  const last = loadLastSetup();
  const mode = ctx.setupPresetMode || last.mode || 'bot';
  const unlockedMap = await achievementManager.getUnlockedMap();
  const unlockedChars = achievementManager.getUnlockedCharacterIds(unlockedMap);
  const unlockedThemes = achievementManager.getUnlockedThemeIds(unlockedMap);

  let state = {
    ...APP_CONFIG.DEFAULT_SETUP,
    ...last,
    mode
  };

  let players = Array.from({ length: state.playerCount }, (_, i) => ({
    name: i === 0 ? 'Pemain 1' : (state.mode === 'bot' ? `Komputer ${i}` : `Pemain ${i + 1}`),
    isBot: state.mode === 'bot' ? i > 0 : false,
    characterId: unlockedChars[i % unlockedChars.length] || 'harimau',
    color: APP_CONFIG.PLAYER_COLORS[i % APP_CONFIG.PLAYER_COLORS.length]
  }));

  function render() {
    root.innerHTML = `
      <section class="screen">
        <header class="topbar">
          <button class="btn btn--ghost" id="btn-back">← Kembali</button>
          <h1 class="topbar__title">Pengaturan Permainan</h1>
          <button class="btn btn--ghost" id="btn-reset">Reset</button>
        </header>

        <div class="card">
          <div class="form-grid">
            <div class="field">
              <label for="sel-mode">Mode Permainan</label>
              <select id="sel-mode">
                <option value="bot" ${state.mode === 'bot' ? 'selected' : ''}>Lawan Komputer</option>
                <option value="local" ${state.mode === 'local' ? 'selected' : ''}>Multiplayer Satu Perangkat</option>
                <option value="mixed" ${state.mode === 'mixed' ? 'selected' : ''}>Multiplayer Campuran</option>
                <option value="team" ${state.mode === 'team' ? 'selected' : ''}>Team Mode (2v2 / 3v3)</option>
                <option value="tournament" ${state.mode === 'tournament' ? 'selected' : ''}>Turnamen</option>
              </select>
            </div>

            <div class="field">
              <label for="sel-count">Jumlah Pemain</label>
              <select id="sel-count">
                ${[2, 3, 4, 5, 6].map(n => `<option value="${n}" ${state.playerCount === n ? 'selected' : ''}>${n} Pemain</option>`).join('')}
              </select>
            </div>

            <div class="field">
              <label for="sel-board">Ukuran Papan</label>
              <select id="sel-board">
                <option value="36" ${state.boardSize === 36 ? 'selected' : ''}>Cepat (6×6 — 36 Kotak)</option>
                <option value="64" ${state.boardSize === 64 ? 'selected' : ''}>Menengah (8×8 — 64 Kotak)</option>
                <option value="100" ${state.boardSize === 100 ? 'selected' : ''}>Klasik (10×10 — 100 Kotak)</option>
                <option value="144" ${state.boardSize === 144 ? 'selected' : ''}>Maraton (12×12 — 144 Kotak)</option>
              </select>
            </div>

            <div class="field">
              <label for="sel-boardtype">Jenis Papan</label>
              <select id="sel-boardtype">
                <option value="fixed" ${state.boardType === 'fixed' ? 'selected' : ''}>Papan Tetap</option>
                <option value="random" ${state.boardType === 'random' ? 'selected' : ''}>Papan Acak (Seed)</option>
              </select>
            </div>

            <div class="field">
              <label for="sel-theme">Tema Papan</label>
              <select id="sel-theme">
                ${ctx.data.themes.map(t => {
                  const ok = unlockedThemes.includes(t.id);
                  return `<option value="${t.id}" ${state.themeId === t.id ? 'selected' : ''} ${ok ? '' : 'disabled'}>${t.name}${ok ? '' : ' (Terkunci)'}</option>`;
                }).join('')}
              </select>
            </div>

            <div class="field">
              <label for="sel-finish">Aturan Kotak Terakhir</label>
              <select id="sel-finish">
                <option value="bounce" ${state.finishRule === 'bounce' ? 'selected' : ''}>Bounce Back (Memantul)</option>
                <option value="exact" ${state.finishRule === 'exact' ? 'selected' : ''}>Harus Tepat</option>
                <option value="direct" ${state.finishRule === 'direct' ? 'selected' : ''}>Langsung Mencapai Akhir</option>
              </select>
            </div>

            <div class="field">
              <label for="sel-speed">Kecepatan Animasi</label>
              <select id="sel-speed">
                ${Object.entries(APP_CONFIG.ANIMATION_SPEEDS).map(([k, v]) => `<option value="${k}" ${state.animationSpeed === k ? 'selected' : ''}>${v.label}</option>`).join('')}
              </select>
            </div>

            <div class="field">
              <label for="sel-botdiff">Tingkat Kesulitan Bot (Power Up)</label>
              <select id="sel-botdiff">
                <option value="mudah" ${state.botDifficulty === 'mudah' ? 'selected' : ''}>Mudah</option>
                <option value="sedang" ${state.botDifficulty === 'sedang' ? 'selected' : ''}>Sedang</option>
                <option value="sulit" ${state.botDifficulty === 'sulit' ? 'selected' : ''}>Sulit</option>
              </select>
            </div>

            ${state.mode === 'tournament' ? `
              <div class="field">
                <label for="sel-rounds">Jumlah Ronde Turnamen</label>
                <select id="sel-rounds">
                  ${APP_CONFIG.TOURNAMENT_ROUNDS.map(r => `<option value="${r}" ${state.tournamentRounds === r ? 'selected' : ''}>${r} Ronde</option>`).join('')}
                </select>
              </div>` : ''}
          </div>

          <div style="margin-top:14px;">
            <label class="toggle-row">
              <span><strong>Mode Power Up</strong> (7 kemampuan spesial)</span>
              <input type="checkbox" id="chk-powerup" ${state.powerUpMode ? 'checked' : ''} />
            </label>
            <label class="toggle-row">
              <span><strong>Lemparan Tambahan Angka 6</strong></span>
              <input type="checkbox" id="chk-six" ${state.extraTurnOnSix ? 'checked' : ''} />
            </label>
            <label class="toggle-row">
              <span><strong>Perlindungan Pantang Menyerah (Perisai Anti Ular 3×)</strong></span>
              <input type="checkbox" id="chk-pity" ${state.snakeProtectionEnabled !== false ? 'checked' : ''} />
            </label>
            <label class="toggle-row">
              <span><strong>Tentukan Seluruh Peringkat</strong></span>
              <input type="checkbox" id="chk-allranks" ${state.determineAllRanks ? 'checked' : ''} />
            </label>
            <label class="toggle-row">
              <span><strong>Acak Urutan Pemain</strong></span>
              <input type="checkbox" id="chk-shuffle" ${state.shuffleOrder ? 'checked' : ''} />
            </label>
          </div>
        </div>

        <div class="card">
          <h2 style="margin-bottom:12px;">Daftar Pemain</h2>
          <div class="form-grid" id="players-config">
            ${players.map((pl, idx) => `
              <div style="border:2px solid #E2E8F0;border-radius:14px;padding:12px;display:flex;flex-direction:column;gap:8px;">
                <div style="display:flex;justify-content:space-between;align-items:center;">
                  <strong>Slot ${idx + 1}</strong>
                  <span style="width:18px;height:18px;border-radius:50%;background:${pl.color};display:inline-block;"></span>
                </div>
                <input type="text" class="pl-name" data-idx="${idx}" value="${pl.name}" maxlength="20" aria-label="Nama pemain ${idx + 1}" />
                <select class="pl-type" data-idx="${idx}" ${state.mode === 'local' ? 'disabled' : ''}>
                  <option value="human" ${!pl.isBot ? 'selected' : ''}>Manusia</option>
                  <option value="bot" ${pl.isBot ? 'selected' : ''}>Komputer</option>
                </select>
                <select class="pl-char" data-idx="${idx}">
                  ${ctx.data.characters.map(c => {
                    const ok = unlockedChars.includes(c.id);
                    return `<option value="${c.id}" ${pl.characterId === c.id ? 'selected' : ''} ${ok ? '' : 'disabled'}>${c.emoji} ${c.name}${ok ? '' : ' (Terkunci)'}</option>`;
                  }).join('')}
                </select>
              </div>
            `).join('')}
          </div>
        </div>

        <div style="display:flex;gap:12px;justify-content:flex-end;flex-wrap:wrap;">
          <button class="btn btn--primary btn--lg" id="btn-start">🎲 Mulai Permainan</button>
        </div>
      </section>
    `;

    root.querySelector('#btn-back').addEventListener('click', () => ctx.router.navigate('home'));
    root.querySelector('#btn-reset').addEventListener('click', () => {
      state = { ...APP_CONFIG.DEFAULT_SETUP };
      syncPlayerSlots();
      render();
    });

    root.querySelector('#sel-mode').addEventListener('change', (e) => {
      state.mode = e.target.value;
      syncPlayerSlots();
      render();
    });
    root.querySelector('#sel-count').addEventListener('change', (e) => {
      state.playerCount = Number(e.target.value);
      syncPlayerSlots();
      render();
    });
    root.querySelector('#sel-board').addEventListener('change', (e) => { state.boardSize = Number(e.target.value); });
    root.querySelector('#sel-boardtype').addEventListener('change', (e) => { state.boardType = e.target.value; });
    root.querySelector('#sel-theme').addEventListener('change', (e) => { state.themeId = e.target.value; });
    root.querySelector('#sel-finish').addEventListener('change', (e) => { state.finishRule = e.target.value; });
    root.querySelector('#sel-speed').addEventListener('change', (e) => { state.animationSpeed = e.target.value; });
    root.querySelector('#sel-botdiff').addEventListener('change', (e) => { state.botDifficulty = e.target.value; });
    root.querySelector('#sel-rounds')?.addEventListener('change', (e) => { state.tournamentRounds = Number(e.target.value); });

    root.querySelector('#chk-powerup').addEventListener('change', (e) => { state.powerUpMode = e.target.checked; });
    root.querySelector('#chk-six').addEventListener('change', (e) => { state.extraTurnOnSix = e.target.checked; });
    root.querySelector('#chk-pity').addEventListener('change', (e) => { state.snakeProtectionEnabled = e.target.checked; });
    root.querySelector('#chk-allranks').addEventListener('change', (e) => { state.determineAllRanks = e.target.checked; });
    root.querySelector('#chk-shuffle').addEventListener('change', (e) => { state.shuffleOrder = e.target.checked; });

    root.querySelectorAll('.pl-name').forEach(inp => {
      inp.addEventListener('input', (e) => { players[Number(inp.dataset.idx)].name = e.target.value; });
    });
    root.querySelectorAll('.pl-type').forEach(sel => {
      sel.addEventListener('change', (e) => { players[Number(sel.dataset.idx)].isBot = e.target.value === 'bot'; });
    });
    root.querySelectorAll('.pl-char').forEach(sel => {
      sel.addEventListener('change', (e) => { players[Number(sel.dataset.idx)].characterId = e.target.value; });
    });

    root.querySelector('#btn-start').addEventListener('click', async () => {
      audioManager.ensureContext();
      audioManager.playSfx('click');
      saveLastSetup(state);

      const cleanPlayers = players.map((p, idx) => ({
        id: `p_${idx + 1}`,
        name: sanitizePlayerName(p.name, p.isBot ? `Komputer ${idx + 1}` : `Pemain ${idx + 1}`),
        isBot: state.mode === 'local' ? false : p.isBot,
        characterId: p.characterId,
        color: state.mode === 'team' ? (idx % 2 === 0 ? '#EF4444' : '#2563EB') : p.color,
        teamId: state.mode === 'team' ? (idx % 2 === 0 ? 'tim_merah' : 'tim_biru') : null,
        teamName: state.mode === 'team' ? (idx % 2 === 0 ? 'Tim Merah' : 'Tim Biru') : null
      }));

      let tournamentId = null;
      if (state.mode === 'tournament') {
        const trn = createTournament({
          totalRounds: state.tournamentRounds,
          players: cleanPlayers,
          config: { ...state }
        });
        tournamentId = trn.id;
        ctx.activeTournament = trn;
        await saveActiveTournament(trn);
      } else {
        ctx.activeTournament = null;
      }

      const gameState = createGameState({ config: state, playersConfig: cleanPlayers, tournamentId });
      ctx.activeState = gameState;
      await saveActiveGame(gameState);
      ctx.router.navigate('game');
    });
  }

  function syncPlayerSlots() {
    while (players.length < state.playerCount) {
      const i = players.length;
      players.push({
        name: state.mode === 'bot' ? `Komputer ${i}` : `Pemain ${i + 1}`,
        isBot: state.mode === 'bot' ? i > 0 : false,
        characterId: unlockedChars[i % unlockedChars.length] || 'harimau',
        color: APP_CONFIG.PLAYER_COLORS[i % APP_CONFIG.PLAYER_COLORS.length]
      });
    }
    players.length = state.playerCount;
    if (state.mode === 'bot') {
      players.forEach((p, i) => { p.isBot = i > 0; });
    } else if (state.mode === 'local') {
      players.forEach(p => { p.isBot = false; });
    }
  }

  render();
}
