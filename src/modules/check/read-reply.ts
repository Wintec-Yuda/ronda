import type { Access, Reply } from "./types";

const LOGIN_PAGE = /(^|[/_-])(log-?in|sign-?in|masuk)([/?#_-]|$)/i;

export function parseJson(text: string): unknown {
	try {
		return JSON.parse(text);
	} catch {
		return undefined;
	}
}

const isObject = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null && !Array.isArray(value);

/** Kosong termasuk {"data": [], "total": 0}: angka nol diabaikan kalau di sebelahnya ada daftar kosong. */
export function isEmpty(value: unknown): boolean {
	if (value === null || value === "") return true;
	if (Array.isArray(value)) return value.length === 0;
	if (!isObject(value)) return false;
	const values = Object.values(value);
	const hasEmptyList = values.some((item) => Array.isArray(item) && item.length === 0);
	return values.every((item) => isEmpty(item) || (item === 0 && hasEmptyList));
}

/** Sebagian API membalas 200 untuk penolakan, misalnya {"success": false}. */
function saysNo(value: unknown): boolean {
	if (!isObject(value)) return false;
	if (value.success === false || value.ok === false) return true;
	return ["error", "errors"].some((key) => key in value && value[key] !== false && !isEmpty(value[key]));
}

export function readReply(reply: Reply): Access {
	const { status, body, location, problem } = reply;
	if (problem || status === 429 || status >= 500) return "unclear";
	if (status >= 400) return "denied";
	if (status >= 300) return location && LOGIN_PAGE.test(location) ? "denied" : "unclear";
	if (status < 200) return "unclear";
	const text = body.trim();
	if (text === "") return "empty";
	const json = parseJson(text);
	if (json === undefined) return "open";
	if (saysNo(json)) return "denied";
	return isEmpty(json) ? "empty" : "open";
}

function sortKeys(value: unknown): unknown {
	if (Array.isArray(value)) return value.map(sortKeys);
	if (!isObject(value)) return value;
	return Object.fromEntries(
		Object.keys(value)
			.sort()
			.map((key) => [key, sortKeys(value[key])]),
	);
}

/** Urutan kolom di JSON tidak dianggap perbedaan. */
export function hasSameContent(a: Reply, b: Reply): boolean {
	if (a.body === b.body) return true;
	const [left, right] = [parseJson(a.body), parseJson(b.body)];
	return left !== undefined && right !== undefined && JSON.stringify(sortKeys(left)) === JSON.stringify(sortKeys(right));
}

/** Mencari di teks asli dan di hasil baca JSON, karena sebagian server menulis huruf khusus sebagai \u00e9. */
export function containsMarker(reply: Reply, marker: string): boolean {
	if (reply.body.includes(marker)) return true;
	const json = parseJson(reply.body);
	return json !== undefined && JSON.stringify(json).includes(JSON.stringify(marker).slice(1, -1));
}
