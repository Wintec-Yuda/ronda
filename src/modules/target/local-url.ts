import { Problem } from "@/shared/problem";

const LOOPBACK = new Set(["localhost", "127.0.0.1", "[::1]"]);

export const isLoopbackUrl = (url: URL) => (url.protocol === "http:" || url.protocol === "https:") && LOOPBACK.has(url.hostname);

/** Alamat dasar yang sudah dirapikan, tanpa garis miring di ujung. */
export function toLocalBaseUrl(input: string, ownHost: string | null): string {
	let url: URL;
	try {
		url = new URL(input);
	} catch {
		throw new Problem("validation_failed", { baseUrl: "Tulis lengkap, misalnya http://localhost:3000" });
	}
	if (!isLoopbackUrl(url)) throw new Problem("target_not_local", { baseUrl: "Hanya server di laptop ini: localhost atau 127.0.0.1" });
	if (url.username || url.password || url.search || url.hash) throw new Problem("validation_failed", { baseUrl: "Cukup alamat dan path, tanpa akun, ? atau #" });
	if (url.port && url.port === ownHost?.split(":")[1]) throw new Problem("validation_failed", { baseUrl: "Ini alamat Ronda sendiri" });
	return `${url.origin}${url.pathname.replace(/\/+$/, "")}`;
}
