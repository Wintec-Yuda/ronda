export type Version = "leaky" | "safe";

export const SHOP_TITLE = "Toko Contoh";
export const VISITOR_CODE = "contoh-kode-masuk-budi";
export const COMMENT_HTML = { before: "<p>", after: "</p>" };

const ESCAPES: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };

/** Versi bocor memang sengaja salah: komentar dipasang apa adanya. Jangan ditiru. */
export const renderComment = (version: Version, comment: string) => (version === "leaky" ? comment : comment.replace(/[&<>"']/g, (letter) => ESCAPES[letter]));

/** Setelah halaman selesai dimuat, judulnya dilaporkan, supaya pelajaran tahu apakah halamannya berubah. */
const REPORT = `addEventListener("load", () => parent.postMessage({ title: document.getElementById("judul")?.innerText ?? "" }, "*"))`;

/** Halaman toko seperti yang dibuka Budi. CSP-nya menutup semua jalur ke internet. */
export const buildShopPage = (version: Version, comment: string) => `<!doctype html>
<html lang="id"><head><meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'">
<style>body{margin:0;padding:16px;font:16px/1.5 system-ui,sans-serif;color:#141b2d;background:#fff}h1{margin:0;font-size:22px}small{color:#56607a}h2{margin:16px 0 0;font-size:16px}p{margin:4px 0;overflow-wrap:anywhere}</style>
<script>${REPORT}</script></head>
<body><h1 id="judul">${SHOP_TITLE}</h1>
<small>Masuk sebagai Budi. Kode masuk: <span id="kode">${VISITOR_CODE}</span></small>
<h2>Komentar</h2>
${COMMENT_HTML.before}${renderComment(version, comment)}${COMMENT_HTML.after}
</body></html>`;
