# Pemetaan VFX ke 20 slot boss Modern
Pemetaan usulan, bukan hasil audit runtime. Cocokkan **level dan stable bossId** dengan registry aktual. Nama slot lama hanya identifikasi, desain VFX generic original tidak mengambil senjata spesifik franchise. Gunakan tiga attack yang berbeda secara mekanik per boss. Jangan mengubah Standard Boss Rush; scope Advanced Original dan Advanced Expanded. Pertahankan phase registry aktual.

| Slot | Tema | Attack A | Attack B | Attack C |
|---:|---|---|---|---|
|1|Es|ice_crystal — fan kristal|energy_spear — tombak es dengan target lock|energy_shockwave — frost pulse dengan celah|
|2|Arena mekanis|combat_drone — reinforcement|energy_mine — ranjau telegraph|cosmic_beam — laser jalur acak|
|3|Laboratorium evolusi|energy_tentacle — tendril menyapu|cosmic_orb — orb berbelok|gravity_singularity — zona tarik|
|4|Energi berat|energy_spear — rentetan berat|energy_shockwave — pulse jarak|cosmic_beam — lance besar|
|5|Pedang|flying_sword — horizontal barrage|flying_sword — sword rain rotasi|flying_sword + shadow_blade — fan dengan celah|
|6|Api|flaming_meteor — meteor telegraph|fireball — fan api|flying_sword + fireball trail — bilah panas|
|7|Planet hidup|energy_tentacle — tendril melengkung|crystal_shard — batuan tajam|energy_shockwave — ledakan area|
|8|Bayangan|shadow_blade — fan bayangan|dimensional_portal — portal summons|shadow_blade — serangan tertunda multi-lane|
|9|Kosmik|cosmic_beam — giant beam|gravity_singularity — tarikan bounded|cosmic_orb — orb barrage|
|10|Raksasa energi|cosmic_orb — cluster|energy_shockwave — ledakan bintang|cosmic_beam — sweeping (telegraph)|
|11|Energi multi-fase|energy_spear — strength lane|gravity_singularity — zona ruang|temporal_rift + cosmic_orb — serangan tertunda|
|12|Dimensi|dimensional_portal — spawn arah berbeda|cosmic_orb — gelombang energi|energy_shockwave — zoned pulse|
|13|Robot|combat_drone — reinforcement|mechanical_missile — homing bounded|cosmic_beam — laser berlapis|
|14|Waktu|temporal_rift — time echo|mechanical_missile — speed shift|dimensional_portal — delay portal|
|15|Realitas|dimensional_portal — portal lane|lightning_bolt — discharge|temporal_rift + energy_shockwave — distorsi|
|16|Kristal|crystal_shard — fan|dimensional_portal — retakan|energy_spear — targeted lance|
|17|Mesin|mechanical_missile — barrage|combat_drone — summon|cosmic_beam — sweep|
|18|Temporal|temporal_rift — time zone|cosmic_orb — delayed strike|lightning_bolt — echo discharge|
|19|Void|gravity_singularity — pull|shadow_blade — void barrage|energy_shockwave — ring pulse|
|20|Origin|cosmic_beam + lightning_bolt — final discharge|flaming_meteor + cosmic_orb — storm|temporal_rift + dimensional_portal — arena fragmentation|

## Integrasi teknis
- ID sprite di tabel sesuai manifest.json; satu sprite boleh dipakai pada beberapa serangan dengan variasi pola, rotasi dan efek. 18 ilustrasi bukan 60 sprite terpisah, namun >60 definisi mekanik dapat memakai aset reusable.
- Projectile base orientation LEFT; rotasi dari arah kiri ke velocity (sudut target - PI), bukan memutar semua sprite agar menghadap kanan. Sprite square/ring pusat; beam texture stretch **sepanjang sumbu panjang saja** untuk area hazard, pertahankan lebar sesuai collision. Telegraph dan hazard berbeda.
- Pusat visual glow/halo bukan ukuran hitbox. Data registry hazard mengatur collision actual; jangan mendeteksi hit dari transparansi. Aset shockwave/portal/rift visual saja sampai active state.
- Sprite PNG statis. Animasi flight, rotate, scale/pulse, sprite trail, particle, impact, opacity, charging dan telegraph dilakukan runtime. Jangan klaim spritesheet beranimasi jika hanya ada satu frame.
- Aset yang ada boleh digunakan untuk impact tambahan jika original/berizin. Gunakan reduced flash, dampak strobing minimum.
