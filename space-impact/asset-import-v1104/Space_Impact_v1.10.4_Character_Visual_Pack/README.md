# Space Impact: Reborn — Character Visual Pack
Paket penggantian ilustrasi enam slot karakter existing dengan sprite full-body menghadap kanan dan transparan. Sprite statis, bukan animasi frame-by-frame. Aset adalah desain fiksi orisinal yang berbeda dari karakter resmi pada referensi. Percobaan menghasilkan kemiripan langsung tidak berhasil. Paket ini alternatif, bukan aset resmi atau replika, dan bukan aset yang diekstrak dari game. Nama target pengguna tetap dicatat sebagai pemetaan slot. Hak dan izin distribusi nama, karakter, kostum, serta kemiripan pihak ketiga belum diverifikasi.

## Cara memasang
1. Ekstrak ZIP ke staging `space-impact/asset-import-v1104/Space_Impact_v1.10.4_Character_Visual_Pack/`.
2. Berikan prompt v1.10.4_prompt.md kepada AI Agent. Baca manifest.json (hash, dimensi, target slot), PREVIEW.jpg dan file PNG di sprites/.
3. Agent harus menyamakan slot dengan ID aktual, mempertahankan save dan unlock. Jangan membuat unit baru atau mengganti Kang maupun pesawat.
4. Salin sprite ke lokasi aset repo sesuai arsitektur aktual, update path registry, renderer, precache dan test. Tidak perlu Nano Banana lagi.
5. Paket hanya aset dan prompt; integrasi runtime, QA perangkat nyata dan izin publikasi belum dilakukan. Jangan push sebelum persetujuan.

## Perubahan
- Slot Iron Man Mark 85 (target Mark 46) → Copper Flight Ace (alternatif orisinal).
- Slot Thor → Storm Knight; Captain Marvel → Stellar Pilot; God Emperor Doom → Ivory Arcanist (alternatif orisinal).
- Slot Void Guardian (target Sentry) → Golden Voyager (alternatif orisinal).
- Slot Eternal Ascendant (target Stan Lee — Spider Suit) → Thread Inventor (alternatif tokoh fiksi orisinal, tanpa potret Stan Lee).
- Kang the Conqueror tetap.
- Seluruh statistik, skill mekanik dan progres/ID lama tetap.

## Jika pengguna menghendaki kemiripan persis
Paket ini tidak memenuhi kemiripan persis enam tokoh referensi. Jangan menggunakannya sebagai pengganti diam-diam tanpa approval pengguna. Bila pengguna menyediakan PNG full-body yang mereka miliki hak pakainya, Agent dapat mengganti file sprite pada slot yang sama dengan nama/label yang pengguna inginkan, mempertahankan ID lama, hash baru, metadata dan cache. Tidak perlu mengganti game atau mereset progres.

Catatan visual: beberapa ujung efek cahaya/kain sangat dekat dengan batas atlas asli; terdapat kemungkinan tepi glow sedikit terpotong. Seluruh sprite dikemas dengan padding transparan. Tinjau PREVIEW sebelum integrasi.
