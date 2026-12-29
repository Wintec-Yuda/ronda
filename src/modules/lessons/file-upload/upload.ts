import { z } from "zod";

/** data: isi file dalam base64. Batasnya kecil, karena yang dikirim hanya file contoh. */
export const uploadInput = z.object({ version: z.enum(["leaky", "safe"]), name: z.string().min(1).max(100), data: z.base64().max(4000) });
export type UploadInput = z.infer<typeof uploadInput>;

/** opensAs: cara browser membuka file itu nanti, ditentukan dari akhiran namanya. path null berarti tidak disimpan. */
export type UploadReply = { path: string | null; opensAs: "photo" | "page" | "other"; isPhoto: boolean; isReplaced: boolean };

const CAT_PHOTO = "iVBORw0KGgoAAAANSUhEUgAAAAwAAAAMCAMAAABhq6zVAAAADFBMVEX/9NbokjoUGy3///9VLHCfAAAALElEQVR42mNgQAGMyAxGKI8RwoEBTA4TiMWEXRkzM4LDzMTEjEWGAUkLMgAAGuoAZRHhYBcAAAAASUVORK5CYII=";
const attackPage = (before: string, after: string) => btoa(`<h1 id="t">${before}</h1><script>document.getElementById("t").textContent = "${after}"</script>`);
const SCRIPT_PAGE = attackPage("Memuat foto...", "Skrip penyerang jalan di alamat toko");

export type Sample = { label: string; name: string; data: string };
export const SAMPLES = {
	photo: { label: "Foto kucing asli", name: "kucing.png", data: CAT_PHOTO },
	page: { label: "Halaman web, bukan foto", name: "kucing.html", data: SCRIPT_PAGE },
	disguised: { label: "Halaman web yang menyamar jadi .png", name: "kucing.png", data: SCRIPT_PAGE },
	replace: { label: "File yang menimpa halaman depan", name: "../beranda.html", data: attackPage("Toko Contoh", "Toko ini diambil alih") },
} satisfies Record<string, Sample>;
export type SampleId = keyof typeof SAMPLES;

/** Yang tampil saat alamat file dibuka. Dipasang di bingkai terkurung, dan CSP-nya menutup semua jalur ke internet. */
export const buildOpenedPage = ({ data }: Sample, opensAs: UploadReply["opensAs"]) => `<!doctype html>
<html lang="id"><head><meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src data:; script-src 'unsafe-inline'; style-src 'unsafe-inline'">
<style>body{display:grid;place-items:center;min-height:100vh;margin:0;font:16px/1.4 system-ui,sans-serif;text-align:center;color:#141b2d;background:#fff}h1{margin:0;padding:0 16px;font-size:22px}img{width:120px;image-rendering:pixelated}</style></head>
<body>${opensAs === "photo" ? `<img alt="Foto kucing" src="data:image/png;base64,${data}">` : atob(data)}</body></html>`;
