import { loadDailyState, claimDailyChallengeReward } from '../core/daily-challenge.js';
import { getActiveProfile } from '../storage/profiles.js';
import { notificationManager } from '../services/notification-manager.js';
import { audioManager } from '../services/audio-manager.js';

export function renderDailyChallengeScreen(root, ctx) {
  function render() {
    const daily = loadDailyState();
    const profile = getActiveProfile();

    root.innerHTML = `
      <section class="screen">
        <header class="topbar">
          <button class="btn btn--ghost" id="btn-back">← Kembali</button>
          <h1 class="topbar__title">Tantangan Harian</h1>
          <span class="badge badge--warn">🪙 ${profile.coins} Koin</span>
        </header>

        <div class="card">
          <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:12px;">
            <h2>📅 Tanggal: ${daily.dateKey}</h2>
            <span class="badge" style="background:#E2E8F0;color:#1E293B;">Berjalan 100% Offline</span>
          </div>

          <div style="display:flex;flex-direction:column;gap:12px;">
            ${daily.challenges.map(ch => {
              const pct = Math.min(100, Math.round((ch.progress / ch.target) * 100));
              return `
                <div style="border:2px solid ${ch.completed ? '#16A34A' : '#E2E8F0'};border-radius:16px;padding:14px;">
                  <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
                    <strong>${ch.completed ? '✅' : '🎯'} ${ch.title}</strong>
                    <span class="badge badge--warn">+${ch.coins} Koin • +${ch.xp} XP</span>
                  </div>
                  <p style="font-size:0.86rem;color:#475569;margin:6px 0 8px;">${ch.desc}</p>
                  <div style="height:10px;background:#E2E8F0;border-radius:99px;overflow:hidden;margin-bottom:8px;">
                    <div style="height:100%;width:${pct}%;background:${ch.completed ? '#16A34A' : '#F59E0B'};"></div>
                  </div>
                  <div style="display:flex;justify-content:space-between;align-items:center;">
                    <span style="font-size:0.82rem;color:#475569;">Progres: ${ch.progress} / ${ch.target}</span>
                    ${ch.claimed
                      ? '<span class="badge badge--ok">✓ Sudah Diklaim</span>'
                      : ch.completed
                        ? `<button class="btn btn--success btn-claim" data-id="${ch.challengeId}">🎁 Klaim Hadiah</button>`
                        : '<span style="font-size:0.8rem;color:#94A3B8;">Belum selesai</span>'}
                  </div>
                </div>
              `;
            }).join('')}
          </div>
        </div>
      </section>
    `;

    root.querySelector('#btn-back').addEventListener('click', () => ctx.router.navigate('home'));
    root.querySelectorAll('.btn-claim').forEach(b => {
      b.addEventListener('click', () => {
        const res = claimDailyChallengeReward(b.dataset.id);
        if (res.ok) {
          audioManager.playSfx('achievement');
          notificationManager.show(`Hadiah diklaim! +${res.challenge.coins} Koin & +${res.challenge.xp} XP`, 'success');
          if (res.leveledUp) notificationManager.show(`🎉 Level Naik! Sekarang Level ${res.profile.level}!`, 'success');
          render();
        }
      });
    });
  }

  render();
}
