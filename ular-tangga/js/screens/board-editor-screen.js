import { APP_CONFIG } from '../config.js';
import { validateBoardConfig } from '../core/board-generator.js';
import { createGameState } from '../core/game-state.js';
import { saveActiveGame } from '../storage/save-manager.js';
import { notificationManager } from '../services/notification-manager.js';
import { generateId, escapeText } from '../utils/helpers.js';

const CUSTOM_BOARDS_KEY = `${APP_CONFIG.STORAGE_PREFIX}custom_boards`;

export function loadCustomBoards() {
  try {
    const raw = typeof localStorage !== 'undefined' ? localStorage.getItem(CUSTOM_BOARDS_KEY) : null;
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function saveCustomBoards(list) {
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(CUSTOM_BOARDS_KEY, JSON.stringify(list));
    }
  } catch { /* ignore */ }
}

export function renderBoardEditorScreen(root, ctx) {
  let boardName = 'Papan Kustom Saya';
  let totalCells = 36;
  let tool = 'ladder'; // 'ladder' | 'snake'
  let firstCell = null;
  let ladders = [{ from: 3, to: 14 }];
  let snakes = [{ from: 17, to: 5 }];
  let undoStack = [];
  let redoStack = [];

  function snapshot() {
    undoStack.push(JSON.stringify({ ladders, snakes }));
    if (undoStack.length > 30) undoStack.shift();
    redoStack = [];
  }

  function render() {
    const size = Math.sqrt(totalCells);
    const savedList = loadCustomBoards();

    root.innerHTML = `
      <section class="screen">
        <header class="topbar">
          <button class="btn btn--ghost" id="btn-back">← Kembali</button>
          <h1 class="topbar__title">Editor Papan Kustom</h1>
          <span></span>
        </header>

        <div class="card">
          <div class="form-grid" style="margin-bottom:12px;">
            <div class="field">
              <label for="cb-name">Nama Papan</label>
              <input type="text" id="cb-name" value="${escapeText(boardName)}" maxlength="30" />
            </div>
            <div class="field">
              <label for="cb-size">Ukuran Papan</label>
              <select id="cb-size">
                <option value="36" ${totalCells === 36 ? 'selected' : ''}>6×6 (36 Kotak)</option>
                <option value="64" ${totalCells === 64 ? 'selected' : ''}>8×8 (64 Kotak)</option>
                <option value="100" ${totalCells === 100 ? 'selected' : ''}>10×10 (100 Kotak)</option>
                <option value="144" ${totalCells === 144 ? 'selected' : ''}>12×12 (144 Kotak)</option>
              </select>
            </div>
          </div>

          <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px;">
            <button class="btn ${tool === 'ladder' ? 'btn--success' : 'btn--secondary'}" id="tool-ladder">🪜 Tambah Tangga</button>
            <button class="btn ${tool === 'snake' ? 'btn--danger' : 'btn--secondary'}" id="tool-snake">🐍 Tambah Ular</button>
            <button class="btn btn--secondary" id="btn-undo" ${undoStack.length === 0 ? 'disabled' : ''}>↩️ Undo</button>
            <button class="btn btn--secondary" id="btn-redo" ${redoStack.length === 0 ? 'disabled' : ''}>↪️ Redo</button>
            <button class="btn btn--secondary" id="btn-clear">🗑️ Kosongkan</button>
          </div>

          <p style="font-size:0.86rem;color:#475569;margin-bottom:10px;">
            ${firstCell === null
              ? `Ketuk kotak awal untuk ${tool === 'ladder' ? 'pangkal Tangga' : 'kepala Ular'}.`
              : `Kotak awal dipilih: <strong>${firstCell}</strong>. Sekarang ketuk kotak tujuan.`}
          </p>

          <div style="display:grid;grid-template-columns:repeat(${size},1fr);gap:3px;max-width:460px;margin:0 auto 14px;">
            ${Array.from({ length: totalCells }, (_, i) => {
              const num = totalCells - i;
              const isStart = firstCell === num;
              const hasL = ladders.some(l => l.from === num || l.to === num);
              const hasS = snakes.some(s => s.from === num || s.to === num);
              const bg = isStart ? '#F59E0B' : hasL ? '#BBF7D0' : hasS ? '#FECACA' : '#F8FAFC';
              return `<button class="cb-cell" data-num="${num}" style="aspect-ratio:1/1;border:1px solid #CBD5E1;border-radius:6px;background:${bg};font-size:0.7rem;font-weight:800;cursor:pointer;">${num}</button>`;
            }).join('')}
          </div>

          <div style="font-size:0.85rem;margin-bottom:12px;">
            <strong>Tangga (${ladders.length}):</strong> ${ladders.map((l, i) => `<span class="badge badge--ok" style="margin:2px;">${l.from}→${l.to} <button data-del-l="${i}" style="border:none;background:none;color:#fff;cursor:pointer;">×</button></span>`).join('') || '-'}<br/>
            <strong>Ular (${snakes.length}):</strong> ${snakes.map((s, i) => `<span class="badge" style="background:#DC2626;color:#fff;margin:2px;">${s.from}→${s.to} <button data-del-s="${i}" style="border:none;background:none;color:#fff;cursor:pointer;">×</button></span>`).join('') || '-'}
          </div>

          <div style="display:flex;gap:10px;flex-wrap:wrap;">
            <button class="btn btn--primary" id="btn-save-cb">💾 Simpan Papan</button>
            <button class="btn btn--success" id="btn-play-cb">🎲 Uji Coba Main</button>
          </div>
        </div>

        ${savedList.length > 0 ? `
          <div class="card">
            <h2 style="margin-bottom:10px;">Papan Kustom Tersimpan (${savedList.length})</h2>
            <div style="display:flex;flex-direction:column;gap:8px;">
              ${savedList.map(b => `
                <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;padding:10px;background:#F8FAFC;border-radius:10px;">
                  <div><strong>${escapeText(b.name)}</strong> (${b.totalCells} kotak • 🪜${b.ladders.length} 🐍${b.snakes.length})</div>
                  <div style="display:flex;gap:6px;">
                    <button class="btn btn--success btn-use-cb" data-id="${b.id}">Mainkan</button>
                    <button class="btn btn--danger btn-del-cb" data-id="${b.id}">Hapus</button>
                  </div>
                </div>
              `).join('')}
            </div>
          </div>
        ` : ''}
      </section>
    `;

    root.querySelector('#btn-back').addEventListener('click', () => ctx.router.navigate('home'));
    root.querySelector('#cb-name').addEventListener('input', (e) => { boardName = e.target.value; });
    root.querySelector('#cb-size').addEventListener('change', (e) => {
      totalCells = Number(e.target.value);
      ladders = [];
      snakes = [];
      firstCell = null;
      render();
    });
    root.querySelector('#tool-ladder').addEventListener('click', () => { tool = 'ladder'; firstCell = null; render(); });
    root.querySelector('#tool-snake').addEventListener('click', () => { tool = 'snake'; firstCell = null; render(); });
    root.querySelector('#btn-undo').addEventListener('click', () => {
      if (!undoStack.length) return;
      redoStack.push(JSON.stringify({ ladders, snakes }));
      const prev = JSON.parse(undoStack.pop());
      ladders = prev.ladders;
      snakes = prev.snakes;
      render();
    });
    root.querySelector('#btn-redo').addEventListener('click', () => {
      if (!redoStack.length) return;
      undoStack.push(JSON.stringify({ ladders, snakes }));
      const next = JSON.parse(redoStack.pop());
      ladders = next.ladders;
      snakes = next.snakes;
      render();
    });
    root.querySelector('#btn-clear').addEventListener('click', () => {
      snapshot();
      ladders = [];
      snakes = [];
      firstCell = null;
      render();
    });

    root.querySelectorAll('.cb-cell').forEach(btn => {
      btn.addEventListener('click', () => {
        const num = Number(btn.dataset.num);
        if (num <= 1 || num >= totalCells) {
          notificationManager.show('Kotak 1 dan kotak akhir tidak dapat dipakai.', 'warn');
          return;
        }
        if (firstCell === null) {
          firstCell = num;
          render();
          return;
        }
        if (firstCell === num) {
          firstCell = null;
          render();
          return;
        }
        const candLadders = [...ladders];
        const candSnakes = [...snakes];
        if (tool === 'ladder') {
          if (num <= firstCell) {
            notificationManager.show('Ujung tangga harus lebih tinggi dari pangkal!', 'warn');
            firstCell = null;
            render();
            return;
          }
          candLadders.push({ from: firstCell, to: num });
        } else {
          if (num >= firstCell) {
            notificationManager.show('Ekor ular harus lebih rendah dari kepala!', 'warn');
            firstCell = null;
            render();
            return;
          }
          candSnakes.push({ from: firstCell, to: num });
        }

        if (!validateBoardConfig({ totalCells, ladders: candLadders, snakes: candSnakes })) {
          notificationManager.show('Konfigurasi bertabrakan atau tidak valid!', 'danger');
          firstCell = null;
          render();
          return;
        }

        snapshot();
        ladders = candLadders;
        snakes = candSnakes;
        firstCell = null;
        render();
      });
    });

    root.querySelectorAll('[data-del-l]').forEach(b => {
      b.addEventListener('click', () => { snapshot(); ladders.splice(Number(b.dataset.delL), 1); render(); });
    });
    root.querySelectorAll('[data-del-s]').forEach(b => {
      b.addEventListener('click', () => { snapshot(); snakes.splice(Number(b.dataset.delS), 1); render(); });
    });

    root.querySelector('#btn-save-cb').addEventListener('click', () => {
      const boardObj = { id: generateId('cb'), name: boardName.trim() || 'Papan Kustom', totalCells, ladders, snakes, updatedAt: Date.now() };
      if (!validateBoardConfig(boardObj)) {
        notificationManager.show('Papan tidak valid!', 'danger');
        return;
      }
      const list = loadCustomBoards();
      list.unshift(boardObj);
      saveCustomBoards(list);
      notificationManager.show('Papan kustom berhasil disimpan!', 'success');
      render();
    });

    const launchCustom = async (boardObj) => {
      const gs = createGameState({
        config: { ...APP_CONFIG.DEFAULT_SETUP, boardSize: boardObj.totalCells, boardType: 'custom' },
        playersConfig: [
          { id: 'p_1', name: 'Pemain 1', isBot: false, characterId: 'harimau', color: APP_CONFIG.PLAYER_COLORS[0] },
          { id: 'p_2', name: 'Komputer 1', isBot: true, characterId: 'panda', color: APP_CONFIG.PLAYER_COLORS[1] }
        ],
        customBoard: boardObj
      });
      ctx.activeState = gs;
      await saveActiveGame(gs);
      ctx.router.navigate('game');
    };

    root.querySelector('#btn-play-cb').addEventListener('click', () => {
      const boardObj = { totalCells, ladders, snakes };
      if (!validateBoardConfig(boardObj)) {
        notificationManager.show('Papan tidak valid!', 'danger');
        return;
      }
      launchCustom(boardObj);
    });

    root.querySelectorAll('.btn-use-cb').forEach(b => {
      b.addEventListener('click', () => {
        const found = loadCustomBoards().find(x => x.id === b.dataset.id);
        if (found) launchCustom(found);
      });
    });
    root.querySelectorAll('.btn-del-cb').forEach(b => {
      b.addEventListener('click', () => {
        saveCustomBoards(loadCustomBoards().filter(x => x.id !== b.dataset.id));
        render();
      });
    });
  }

  render();
}
