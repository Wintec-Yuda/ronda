/** localhost dan 127.0.0.1 sama-sama laptop ini, tapi bagi browser keduanya situs yang berbeda. */
export const otherHost = (host: string) => (host.startsWith("localhost") ? host.replace("localhost", "127.0.0.1") : host.replace("127.0.0.1", "localhost"));

/** Situs hadiah milik penyerang. hidden: bagian yang tidak terlihat oleh Budi. */
export const prizeHtml = (hidden: string) => `<!doctype html>
<html lang="id"><head><meta charset="utf-8"><title>Hadiah Gratis</title>
<style>body{margin:0;padding:24px 16px;font:16px/1.5 system-ui,sans-serif;text-align:center;color:#141b2d;background:#fff4d6}h1{margin:0;font-size:24px}p{margin:8px 0 0}iframe{display:none}</style></head>
<body><h1>Selamat, kamu menang!</h1><p>Hadiahmu sedang disiapkan...</p>
${hidden}</body></html>`;
