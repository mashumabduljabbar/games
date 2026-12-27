# Arsitektur Multiplayer — Ular Tangga Nusantara v1.3.0

## Model & Topologi
- **Host-Authoritative Star Topology**: 1 Host + hingga 5 pemain jarak jauh + hingga 2 penonton (maks. 6 pemain aktif).
- **Transport**: WebRTC `RTCPeerConnection` + `RTCDataChannel` (`ordered: true`, reliable) dengan `iceServers: []` agar berjalan lokal pada Wi-Fi / hotspot tanpa server internet.
- **Signaling Manual**: Pertukaran Offer/Answer terenkode (salin-tempel atau ekspor/impor file koneksi) dengan masa berlaku 15 menit dan validasi `appId` + `protocolVersion`.

## Keamanan & Batasan Trust Model
- Host memvalidasi giliran, identitas pemain, ukuran payload (maks. 64 KB), deduplikasi pesan, dan menentukan hasil dadu resmi.
- Client tidak dapat mengirim hasil dadu sendiri atau mengubah posisi secara langsung.
- **Batasan**: Karena ini arsitektur peer-to-peer tanpa server pihak ketiga, host lokal yang memodifikasi source code browsernya secara teoritis tetap dapat memanipulasi state. Validasi server-authoritative penuh direncanakan pada **v1.4.0 Online Multiplayer**.
- **Batasan Host Migration**: Jika host terputus mendadak, sesi dijeda dan checkpoint disimpan untuk pemulihan; perpindahan host otomatis tanpa signaling server belum didukung agar mencegah split-brain.
