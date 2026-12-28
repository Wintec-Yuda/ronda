import { headers } from "next/headers";

/** Versi laptop hanya hidup kalau dinyalakan dengan sengaja. Di Vercel selalu mati, walau env-nya terisi. */
export const isLocalEnabled = () => process.env.RONDA_LOCAL === "1" && !process.env.VERCEL;

export function isLoopbackHost(host: string | null): boolean {
	return host !== null && /^(localhost|127\.0\.0\.1)(:\d{1,5})?$/.test(host);
}

export async function isLocalRequest(): Promise<boolean> {
	// headers() dibaca lebih dulu, supaya halamannya tidak dibekukan saat build.
	const host = (await headers()).get("host");
	return isLocalEnabled() && isLoopbackHost(host);
}
