import { isIP } from "node:net";
import type { Page, PreviewInput, PreviewReply } from "./preview";
import { isPrivateIp } from "./private-ip";

/**
 * Jaringan tiruan. Ronda tidak pernah membuka alamat yang diketik,
 * karena kalau iya, latihan ini sendiri menjadi celah SSRF di laptop pemakainya.
 */
const NAMES: Record<string, string> = { "kopi.example": "203.0.113.10", localhost: "127.0.0.1", "kucing.example": "127.0.0.1" };
const PAGES: Record<string, Page> = {
	"203.0.113.10:443/": { title: "Kopi Nusantara", lines: ["Biji kopi pilihan dari seluruh Indonesia."] },
	"127.0.0.1:9000/admin": { title: "Panel dalam toko", lines: ["Pelanggan: 1.204 orang", "Password database: contoh-password-database"] },
	"169.254.169.254:80/latest/meta-data": { title: "Info server cloud", lines: ["Nama server: toko-utama", "Kunci akses: contoh-kunci-cloud"] },
};
const PORTS: Record<string, string> = { "http:": "80", "https:": "443" };

function readUrl(address: string): URL | null {
	const url = URL.canParse(address.trim()) ? new URL(address.trim()) : null;
	return url && url.protocol in PORTS ? url : null;
}

export function openPreview({ version, address }: PreviewInput): PreviewReply {
	const url = readUrl(address);
	if (!url) return { result: "invalid", ip: null, isInternal: false, page: null };
	const host = url.hostname.replace(/^\[|\]$/g, "");
	const ip = isIP(host) ? host : (NAMES[host] ?? null);
	if (!ip) return { result: "missing", ip, isInternal: false, page: null };

	const isInternal = isPrivateIp(ip);
	// Versi bocor memang sengaja salah: alamat apa pun langsung dibuka. Jangan ditiru.
	if (version === "safe" && isInternal) return { result: "blocked", ip, isInternal, page: null };
	const page = PAGES[`${ip}:${url.port || PORTS[url.protocol]}${url.pathname}`] ?? null;
	return { result: page ? "opened" : "missing", ip, isInternal, page };
}
