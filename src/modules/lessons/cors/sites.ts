import { z } from "zod";

export const versionInput = z.object({ version: z.enum(["leaky", "safe"]) });
export type Version = z.infer<typeof versionInput>["version"];

/** Data karangan. Di latihan ini server menganggap yang membuka selalu Budi yang sudah masuk. */
export const ACCOUNT = { name: "Budi", email: "budi@example.com", address: "Jalan Contoh 12", balance: 250000 };
export type Account = typeof ACCOUNT;

const ROUTE = "/api/local/lessons/cors";
export const accountPath = (version: Version) => `${ROUTE}/account?version=${version}`;
export const prizePath = (version: Version) => `${ROUTE}/prize?version=${version}`;

/** Dipakai server untuk menjawab, dan halaman untuk menampilkan. */
export function corsHeaders(version: Version, origin: string | null): Record<string, string> {
	// Versi bocor memang sengaja salah: siapa pun yang meminta, diizinkan. Jangan ditiru.
	if (version === "leaky" && origin) return { "Access-Control-Allow-Origin": origin, "Access-Control-Allow-Credentials": "true" };
	// Halaman toko satu alamat dengan servernya, jadi tidak ada situs lain yang perlu diizinkan.
	return {};
}
