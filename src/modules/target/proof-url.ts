const LOOPBACK = new Set(["localhost", "127.0.0.1", "[::1]"]);

export const isLoopbackUrl = (url: URL) => (url.protocol === "http:" || url.protocol === "https:") && LOOPBACK.has(url.hostname);
export const isOnlineTarget = (baseUrl: string) => !isLoopbackUrl(new URL(baseUrl));

/** Tempat file bukti. Di Supabase, folder .well-known tidak bisa diisi, jadi dipakai bucket publik bernama ronda. */
export function proofUrl(baseUrl: string): string {
	const { origin, hostname } = new URL(baseUrl);
	return hostname.endsWith(".supabase.co") ? `${origin}/storage/v1/object/public/ronda/ronda.txt` : `${origin}/.well-known/ronda.txt`;
}
