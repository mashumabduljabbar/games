# Space Impact: Reborn — Boss VFX Asset Pack v1.10.3

Paket 18 ilustrasi sprite efek serangan original dibuat dengan ChatGPT image generation; bukan reproduksi aset dari film/game tertentu. File PNG RGBA individual dengan background transparan; tidak memiliki animasi frame-by-frame. Pengembang memanfaatkan renderer dan animasi existing untuk efek dinamis. Tidak berisi gambar boss/karakter baru, tidak mengganti ikon HP/1UP/Shield yang telah tersedia.

## Cara memasukkan
1. Ekstrak ZIP ke staging: `space-impact/asset-import-v1103/Space_Impact_v1.10.3_Boss_VFX_Pack/`.
2. Serahkan `v1.10.3_prompt.md` kepada AI Agent. Agent harus membaca manifest.json dan BOSS_VFX_MAPPING.md, mencocokkan actual attackId/asset path di repo, menyalin sprite PNG, dan mendaftarkan aset lokal untuk offline PWA. Jangan menimpa assets dengan ZIP secara langsung.
3. PREVIEW.jpg menunjukkan 18 aset di atas background gelap untuk inspeksi. PNG individual di sprites/ adalah material integrasi; jangan gunakan preview sebagai sprite.
4. Uji visual serangan aktif (tidak hanya garis telegraph), item recovery natural, transisi boss, Life Overflow dan mobile/desktop. Tidak perlu Nano Banana lagi untuk 18 aset ini.
5. Jika integrasi berhasil, perbarui docs dan cache namespace sesuai prompt. Jangan push/deploy sebelum persetujuan.

## Status
File aset telah dibuat dan divalidasi sebagai PNG transparan. Repository tidak diakses atau diubah dalam pembuatan paket. Integrasi runtime, balancing, visual QA game dan physical UAT belum dilaksanakan. Aset desain orisinal; tidak ada klaim izin atas karakter/nama/asset franchise existing.
