import { prizeHtml } from "../two-sites";
import { accountPath, type Version } from "./sites";

/** Situs ini hanya bisa menghubungi toko contoh, dan melaporkan hasilnya ke halaman pelajaran. */
export function buildPrizePage(version: Version, shopOrigin: string) {
	return {
		csp: `default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; connect-src ${shopOrigin}; frame-ancestors ${shopOrigin}`,
		html: prizeHtml(`<script>
fetch(${JSON.stringify(shopOrigin + accountPath(version))}, { credentials: "include" })
	.then((response) => response.json())
	.then((account) => ({ account }), () => ({ account: null }))
	.then((result) => parent.postMessage(result, ${JSON.stringify(shopOrigin)}));
</script>`),
	};
}
