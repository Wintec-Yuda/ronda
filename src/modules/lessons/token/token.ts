import { z } from "zod";

/** exp dihitung dalam detik, sesuai aturan JWT. */
const payloadSchema = z.object({ name: z.string(), exp: z.number() });
export type Payload = z.infer<typeof payloadSchema>;

export const openInput = z.object({ version: z.enum(["leaky", "safe"]), token: z.string().max(2000, "Token terlalu panjang") });
export type OpenInput = z.infer<typeof openInput>;

export type Account = { name: string; email: string; balance: number };
export type OpenReply = { account: Account; reason: null } | { account: null; reason: "signature" | "expired" | "unknown" };

export function encodePart(value: unknown): string {
	const bytes = new TextEncoder().encode(JSON.stringify(value));
	return btoa(String.fromCharCode(...bytes)).replaceAll("+", "-").replaceAll("/", "_").replaceAll("=", "");
}

/** Membaca isi token tidak butuh kunci apa pun. Siapa saja bisa melakukannya. */
export function readPayload(token: string): Payload | null {
	try {
		const text = atob(token.split(".")[1].replaceAll("-", "+").replaceAll("_", "/"));
		return payloadSchema.parse(JSON.parse(new TextDecoder().decode(Uint8Array.from(text, (letter) => letter.charCodeAt(0)))));
	} catch {
		return null;
	}
}

/** Yang dilakukan penyerang: isinya diganti, tanda tangan lama dibiarkan. */
export function changeName(token: string, name: string): string {
	const [header, , signature] = token.split(".");
	return [header, encodePart({ ...readPayload(token), name }), signature].join(".");
}
