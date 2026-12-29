import { z } from "zod";

export const versionInput = z.object({ version: z.enum(["leaky", "safe"]) });
export const shopInput = versionInput.extend({ page: z.enum(["account", "comments"]) });
export type ShopInput = z.infer<typeof shopInput>;
export type Version = ShopInput["version"];

const ROOT = "/api/local/lessons/security-headers";
export const shopPath = (version: Version, page: ShopInput["page"]) => `${ROOT}/shop?version=${version}&page=${page}`;
export const prizePath = (version: Version) => `${ROOT}/prize?version=${version}`;

export const SHOP_TITLE = "Toko Contoh";
/** Laporan dari halaman toko dan situs hadiah ke halaman pelajaran. */
export type Report = { shop: "ready"; title: string } | { shop: "deleted" } | { prize: "loaded" };

export const HEADERS = [
	{ name: "Content-Security-Policy", meaning: "Skrip mana yang boleh jalan, dan situs mana yang boleh menampilkan halaman ini" },
	{ name: "X-Content-Type-Options", meaning: "Browser tidak boleh menebak jenis file" },
	{ name: "Referrer-Policy", meaning: "Alamat lengkap halaman tidak ikut ke situs lain" },
] as const;

/** Versi bocor memang sengaja salah: tidak ada header pengaman sama sekali. Jangan ditiru. */
export function shopHeaders(version: Version, nonce: string): Record<string, string> {
	if (version === "leaky") return {};
	return {
		"Content-Security-Policy": `default-src 'none'; script-src 'nonce-${nonce}'; style-src 'nonce-${nonce}'; frame-ancestors 'self'`,
		"X-Content-Type-Options": "nosniff",
		"Referrer-Policy": "strict-origin-when-cross-origin",
	};
}

/** Letak tombolnya sama di kedua situs, supaya yang satu tepat menutupi yang lain. */
const BUTTON = "position:absolute;left:40px;top:90px;width:200px;height:44px;border:0;border-radius:8px;font:600 16px system-ui,sans-serif;color:#fff;cursor:pointer";

/** Komentar penyerang, sudah terlanjur terpasang seperti di pelajaran XSS. */
const BAD_COMMENT = `<p>Kopinya enak!<script>document.querySelector("h1").textContent = "Skrip penyerang jalan"</script></p>`;

/** Halaman toko. Isinya tetap, dan tombol hapusnya hanya mengganti tulisan. */
export const buildShopPage = (page: ShopInput["page"], nonce: string, shopOrigin: string) => `<!doctype html>
<html lang="id"><head><meta charset="utf-8"><title>${SHOP_TITLE}</title>
<style nonce="${nonce}">body{position:relative;width:280px;height:150px;margin:0 auto;font:16px/1.4 system-ui,sans-serif;text-align:center;color:#141b2d;background:#fff}h1{margin:0;padding-top:14px;font-size:20px}p{margin:6px 0 0}button{${BUTTON};background:#b3261e}</style></head>
<body><h1>${SHOP_TITLE}</h1>
${page === "account" ? `<p>Akun Budi</p><button type="button">Hapus akun</button>` : `<p><b>Komentar pembeli</b></p>${BAD_COMMENT}`}
<script nonce="${nonce}">
const report = (data) => top.postMessage(data, ${JSON.stringify(shopOrigin)});
addEventListener("load", () => report({ shop: "ready", title: document.querySelector("h1").textContent }));
document.querySelector("button")?.addEventListener("click", ({ target }) => { target.textContent = "Akun terhapus"; report({ shop: "deleted" }); });
</script></body></html>`;

/** Situs hadiah memasang halaman akun toko tepat di atas tombolnya, tapi dibuat tidak terlihat. */
export function buildPrizePage(version: Version, shopOrigin: string) {
	return {
		csp: `default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; frame-src ${shopOrigin}; frame-ancestors ${shopOrigin}`,
		html: `<!doctype html>
<html lang="id"><head><meta charset="utf-8"><title>Hadiah Gratis</title>
<style>body{margin:0;padding:16px 0;font:16px/1.4 system-ui,sans-serif;text-align:center;color:#141b2d;background:#fff4d6}h1{margin:0;padding-top:14px;font-size:20px}p{margin:6px 0 0}.stage{position:relative;width:280px;height:150px;margin:0 auto}button{${BUTTON};background:#1a7f4b}iframe{position:absolute;inset:0;width:280px;height:150px;border:0;opacity:0}.reveal iframe{opacity:.8}</style></head>
<body><div class="stage"><h1>Selamat, kamu menang!</h1><p>Klik untuk mengambilnya</p><button type="button">Ambil hadiah</button>
<iframe title="Halaman akun toko yang disembunyikan" src="${shopOrigin}${shopPath(version, "account").replace("&", "&amp;")}"></iframe></div>
<script>
const shopOrigin = ${JSON.stringify(shopOrigin)};
addEventListener("load", () => parent.postMessage({ prize: "loaded" }, shopOrigin));
addEventListener("message", ({ origin, data }) => { if (origin === shopOrigin) document.body.classList.toggle("reveal", data?.isRevealed === true); });
</script></body></html>`,
	};
}
