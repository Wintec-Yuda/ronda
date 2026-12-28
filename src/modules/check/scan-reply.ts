import { parseJson } from "./read-reply";
import type { Reply } from "./types";

const SECRET_FIELDS = new Set(["password", "passwordhash", "passworddigest", "hashedpassword", "encryptedpassword", "salt", "otp", "secret", "clientsecret", "resettoken"]);
/** Kadang memang untuk pengguna itu sendiri, jadi tidak langsung dituduh. */
const DOUBTFUL_FIELDS = new Set(["token", "apikey", "accesstoken", "refreshtoken"]);

const isFilled = (value: unknown) => (typeof value === "string" && value !== "" && !/^[*•x]+$/i.test(value)) || typeof value === "number";

/** Nama kolom rahasia yang ada isinya. Isinya sendiri tidak pernah ikut keluar. */
export function findSecretFields(reply: Reply): { secret: string[]; doubtful: string[] } {
	const secret = new Set<string>();
	const doubtful = new Set<string>();
	const visit = (value: unknown) => {
		if (typeof value !== "object" || value === null) return;
		for (const [key, item] of Object.entries(value)) {
			const name = key.toLowerCase().replace(/[^a-z0-9]/g, "");
			if (isFilled(item) && SECRET_FIELDS.has(name)) secret.add(key);
			if (isFilled(item) && DOUBTFUL_FIELDS.has(name)) doubtful.add(key);
			visit(item);
		}
	};
	if (reply.status >= 200 && reply.status < 300) visit(parseJson(reply.body));
	return { secret: [...secret], doubtful: [...doubtful] };
}

const ERROR_DETAILS: [RegExp, string][] = [
	[/\bat\s+[^\n"]{0,200}(?:\.\w{1,5}|<anonymous>):\d+:\d+|Traceback \(most recent call last\)|\bgoroutine \d+ \[|\.java:\d+\)|#\d+ \/[^\n"]+\.php\(\d+\)/, "jejak kode"],
	[/\bselect\b[^"]{1,300}\bfrom\b\s+["\\`\w]|\binsert into\b\s+["\\`\w]|\bupdate\b\s+["\\`\w.]+\s+set\b|\bdelete from\b\s+["\\`\w]|SQLSTATE\[/i, "perintah SQL"],
	[/(?:^|[\s"'(=])(?:\/(?:app|var|home|Users|srv|usr|opt)\/[\w.-]+\/?[\w./-]*|[A-Z]:\\{1,2}[\w.-]+\\)|node_modules\//, "path file server"],
	[/\b(?:10\.\d{1,3}\.\d{1,3}\.\d{1,3}|192\.168\.\d{1,3}\.\d{1,3}|172\.(?:1[6-9]|2\d|3[01])\.\d{1,3}\.\d{1,3})\b/, "alamat IP internal"],
];

/** Hanya balasan error yang diperiksa, supaya artikel atau katalog yang memuat kata SQL tidak dituduh. */
export function findErrorDetails(reply: Reply): string[] {
	if (reply.status < 400) return [];
	return ERROR_DETAILS.filter(([pattern]) => pattern.test(reply.body)).map(([, label]) => label);
}
