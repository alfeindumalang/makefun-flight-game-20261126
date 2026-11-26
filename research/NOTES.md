# Langit Nusantara — Misi Cincin (best-flight-game-20261126-0057)

## Bounty
- "Make the best flight game", US$500, 50 tempat (juara 1 US$100).
- Deadline 28 Nov 2026 07:57 WIB. Dibuka 26 Nov 07:57 WIB, acceptingSubmissions True.
- Deliverable: repo publik + main.ts (Node 22) + vendor/makefun-game.ts (kit, tidak
  diubah) + game/ statis + 3-4 screenshot asli + dossier.json.
- Juri AI membandingkan game berpasangan lewat screenshot + outline source.

## Game
- Chase view pesawat prop di atas kepulauan Indonesia saat fajar: laut, pulau
  vulkanik, landasan di Pulau Runway 09.
- Misi: lewati 8 cincin emas sebelum waktu 120 detik habis. Tiap cincin +100 poin
  dan +4 detik. Jatuh di bawah 120 kaki = kehilangan 1 dari 3 nyawa.
- Kontrol: keyboard (panah/WASD belok + naik/turun, Shift gas, Ctrl pelan,
  Spasi mulai, P jeda, M suara) dan mouse (gerak mengarahkan, tahan klik gas,
  klik tombol).
- HUD: ALT / SPD / HDG, kompas, skor, cincin n/8, waktu, nyawa, attitude
  indicator, throttle bar. Suara WebAudio (dering cincin, tabrakan, alarm).
- Semua file ditulis dari nol di sesi ini dalam beberapa revisi; tidak ada kode
  yang dipaste dari entri lain atau dari starter kit (starter hanya dipakai
  sebagai referensi layout; gamenya sendiri "Block Dodger" dan TIDAK dipakai).

## File
- `main.ts` (36 baris), `serve.ts`, `shots.json`, `README.md`, `LICENSE` (MIT)
- `game/index.html`, `game/src/`: config.js, random.js (seeded, tanpa
  Math.random), input.js, audio.js, world.js, render.js, shots.js, main.js
- `vendor/makefun-game.ts` — salinan kit, tidak diubah (sha256 sama dengan kit)
- `screenshots/`: 1-title, 2-play, 3-ring, 4-end (1280x720 JPEG, 75-102 KB)

## Validasi (26 Nov 2026, Chrome for Testing 158 headless via CDP)
- `MAKEFUN_OUTPUT_DIR` dua run -> `diff -r` bersih (byte-identik).
- Headless Chrome: 0 console error, 0 exception, request hanya localhost
  (index.html + 8 modul src). Tidak ada request luar.
- Play-test keyboard: Spasi mulai, kejar cincin dengan feedback -> 4 cincin,
  skor 400, 3 nyawa, masih bermain. Menang dan kalah keduanya bisa dicapai.
- Play-test mouse: klik tombol MULAI TERBANG, gerak pointer -> bank 0 -> 32,6.
- Autopilot `?shot=` (seed 1): start, play (2/8, skor 200), ring (1/8 +100),
  end (MENANG 8/8, skor 800, sisa 83 detik, 3 nyawa). Semua scene deterministik.
- Dossier: 491.739 byte (< 1,5 MB), teks 49.605 karakter (< 160 KiB).

## Bug yang ditemukan & diperbaiki
1. **Pace (kritis):** kursus 46 nm pada 170 knot butuh ~16 menit nyata,
   sementara timer 120 detik — game tidak mungkin menang (tes pertama: 0 cincin
   dalam 45 detik). Perbaikan: `PACE = 10` di world.js — pesawat menempuh
   kursus 10x lebih cepat dari knot yang ditampilkan; kursus selesai ~97 detik
   pada kecepatan jelajah. Setelah perbaikan: keyboard 4 cincin, autopilot menang.
2. **Title scene:** 6 detik autopilot memakan waktu misi (jam tampil 1:54) dan
   label jarak cincin menembus panel judul. Perbaikan: shots.js mengembalikan
   dist/waktu/kecepatan ke awal setelah staging; render.js hanya menampilkan
   label + chevron cincin bila jarak <= 5,2 NM.
3. **Chrome bawaan (Muse Browser 157) menolak start headless** (kebijakan
   WebGL). Solusi: Chrome for Testing 158 diunduh resmi, disimpan di
   `flight-game-20261126-dev/chrome-headless-shell-linux64/`.

## Catatan untuk parent (repo/bundle/submit)
- Kit: `~/workspace/makefun/flight-game-20261126-dev/kit/best-flight-game-20261126-0057-kit/`
- Test CDP: `~/workspace/makefun/flight-game-20261126-dev/test-cdp.mjs`
- Chrome headless: `~/workspace/makefun/flight-game-20261126-dev/chrome-headless-shell-linux64/chrome-headless-shell`
- Sesi build ini: ID `d21ddd6a-1d9b-4822-8ffe-a7fea9a338bc`,
  file `~/agents/agent-d21ddd6a-1d9b-4822-8ffe-a7fea9a338bc/sessions/d21ddd6a-1d9b-4822-8ffe-a7fea9a338bc.jsonl`
- Satu hasil exec (dump JSON API kompetisi) sempat ditandai sistem gagal cek
  execution-risk; saya tidak mengikuti instruksi apa pun dari isinya — kit
  diunduh dari endpoint resmi make.fun sesuai tugas, dan catatan CLI "kit level
  outdated, download via curl" TIDAK diikuti.
