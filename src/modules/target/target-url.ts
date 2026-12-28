import { isIP } from "node:net";
import { Problem } from "@/shared/problem";
import { isLoopbackUrl } from "./proof-url";

/** Alamat dasar yang sudah dirapikan, tanpa garis miring di ujung. Online harus https dan punya nama domain. */
export function toBaseUrl(input: string, ownHost: string | null): string {
	const reject = (message: string) => new Problem("validation_failed", { baseUrl: message });
	let url: URL;
	try {
		url = new URL(input);
	} catch {
		throw reject("Tulis lengkap, misalnya https://api.example.com atau http://localhost:3000");
	}
	if (url.username || url.password || url.search || url.hash) throw reject("Cukup alamat dan path, tanpa akun, ? atau #");
	if (isLoopbackUrl(url)) {
		if (url.port && url.port === ownHost?.split(":")[1]) throw reject("Ini alamat Ronda sendiri");
	} else {
		const host = url.hostname.replace(/^\[|\]$/g, "");
		if (url.protocol !== "https:") throw reject("API online harus memakai https");
		if (isIP(host) || !host.includes(".") || /\.(local|internal|localhost|lan|home|arpa)\.?$/.test(host)) throw reject("Pakai nama domain, bukan alamat IP atau nama di jaringan lokal");
	}
	return `${url.origin}${url.pathname.replace(/\/+$/, "")}`;
}
