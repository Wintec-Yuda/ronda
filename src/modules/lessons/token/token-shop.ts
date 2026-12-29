import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { type Account, encodePart, type OpenInput, type OpenReply, readPayload } from "./token";

const ACCOUNTS: Account[] = [
	{ name: "Ani", email: "ani@example.com", balance: 900000 },
	{ name: "Budi", email: "budi@example.com", balance: 250000 },
];
const HOUR = 3600;

export function createTokenShop(now: () => number = Date.now, secret = randomBytes(32)) {
	const seconds = () => Math.floor(now() / 1000);
	const sign = (content: string) => createHmac("sha256", secret).update(content).digest("base64url");

	function isSigned(token: string): boolean {
		const [header, payload, signature = ""] = token.split(".");
		const expected = Buffer.from(sign(`${header}.${payload}`));
		const received = Buffer.from(signature);
		return expected.length === received.length && timingSafeEqual(expected, received);
	}

	return {
		/** Budi masuk. Token kedaluwarsa dibuat untuk contoh: habis kemarin. */
		issue(isExpired: boolean): string {
			const content = `${encodePart({ alg: "HS256", typ: "JWT" })}.${encodePart({ name: "Budi", exp: seconds() + (isExpired ? -24 * HOUR : HOUR) })}`;
			return `${content}.${sign(content)}`;
		},
		open({ version, token }: OpenInput): OpenReply {
			// Versi bocor memang sengaja salah: isi token langsung dipercaya. Jangan ditiru.
			if (version === "safe" && !isSigned(token)) return { account: null, reason: "signature" };
			const payload = readPayload(token);
			if (version === "safe" && payload && payload.exp <= seconds()) return { account: null, reason: "expired" };
			const account = ACCOUNTS.find(({ name }) => name === payload?.name);
			return account ? { account, reason: null } : { account: null, reason: "unknown" };
		},
	};
}

export const tokenShop = createTokenShop();
