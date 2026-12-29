# Ronda

## Perintah
- Demo: `npm run dev`. Versi laptop: `npm run local`, lalu buka /local. Keduanya di port 3600.
- Cek sebelum bilang selesai: `npm run typecheck && npm run lint && npm test && npm run build`
- Jangan menjalankan build saat server dev menyala di folder yang sama.

## Dokumen yang berlaku
Kalau kode dan dokumen berbeda, tanya dulu.
- Cara menilai, batas panggilan, rahasia: docs/rules.md
- Toko Contoh dan angka yang harus keluar: docs/api.md
- Bentuk data: docs/schema.md. Batas antar modul: docs/architecture.md

## Keputusan
- Pelajaran dibuat satu per satu, menunggu pemilik memahami yang sebelumnya. Susunannya selalu empat langkah lewat src/components/lessons/lesson-steps.tsx.
- Latihan yang sengaja bocor hanya memakai data karangan di memori, dan route-nya selalu lewat localRoute. acceptsOtherSites hanya untuk latihan CSRF. Latihan SSRF memakai jaringan tiruan, dan tidak boleh membuka alamat yang diketik pembaca. Latihan unggah file tidak menulis ke disk. Hanya toko contoh di latihan header yang dikecualikan dari header di next.config.ts. Skrip dari pembaca hanya berjalan di iframe sandbox tanpa allow-same-origin, dengan CSP yang menutup internet.
- Salah tuduh lebih buruk daripada "belum jelas". Kalau ragu, hasilnya "belum jelas" dengan alasannya.
- Target: server di laptop, atau API online yang sudah dibuktikan milik pemakainya dan hanya dibaca. Jangan melonggarkan ini tanpa persetujuan pemilik.
- Target hanya dipanggil dari src/modules/run/http-sender.ts, dan AI hanya dari src/modules/assistant/ask-gemini.ts.
- AI tidak pernah menentukan bocor atau aman. Jawabannya selalu disaring kode, dan rencananya selalu menunggu persetujuan.
- Token dan isi respons tidak pernah masuk hasil, log, atau balasan API.
- Nama di kode berbahasa Inggris. Komentar dan teks tampilan berbahasa Indonesia, tanpa jargon.

## Jebakan
- src/modules/sample-shop/shop.ts juga dijalankan langsung oleh Node, jadi hanya boleh mengimpor tipe.
- Setiap aturan baru di judge-access.ts butuh satu baris di judge-access.test.ts, dan versi aman harus tetap 0 temuan.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
