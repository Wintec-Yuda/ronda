import { setTimeout as wait } from "node:timers/promises";
import type { CheckRequest, Reply, Send } from "@/modules/check/types";
import { GUEST } from "@/modules/check/types";
import { pointsToInternet } from "@/modules/target/public-address";
import { isLoopbackUrl } from "@/modules/target/proof-url";
import type { Secrets } from "@/modules/target/target.schema";

export const LIMITS = { gapMs: 200, onlineGapMs: 500, timeoutMs: 10_000, maxBytes: 1024 * 1024 };

export class TargetUnreachable extends Error {}

/** Satu-satunya tempat Ronda memanggil jaringan. */
export function createHttpSender({ baseUrl, secrets, signal, limits = LIMITS }: { baseUrl: string; secrets: Secrets; signal: AbortSignal; limits?: typeof LIMITS }): Send {
	let lastCall = 0;
	let hasAnswered = false;

	return async function send({ persona, method, path, body, origin }: CheckRequest): Promise<Reply> {
		const url = new URL(`${baseUrl}${path}`);
		const isOnline = !isLoopbackUrl(url);
		if (url.origin !== new URL(baseUrl).origin) throw new Error("Tujuan di luar target");
		if (isOnline) {
			if (url.protocol !== "https:" || method !== "GET") throw new Error("API online hanya boleh dibaca lewat https");
			if (!(await pointsToInternet(url.hostname).catch(() => false))) throw new TargetUnreachable();
		}
		await wait(Math.max(0, lastCall + (isOnline ? limits.onlineGapMs : limits.gapMs) - Date.now()), undefined, { signal });
		lastCall = Date.now();

		const headers = new Headers({ accept: "application/json, */*;q=0.5", "user-agent": "ronda" });
		if (method === "POST") headers.set("content-type", "application/json");
		if (secrets.shared) headers.set(secrets.shared.header, secrets.shared.value);
		const credential = persona === GUEST ? undefined : secrets.accounts[persona];
		if (credential) headers.set(credential.header, credential.value);

		if (origin) headers.set("origin", origin);

		const timeout = AbortSignal.timeout(limits.timeoutMs);
		try {
			const response = await fetch(url, { method, headers, body: method === "POST" ? (body ?? "{}") : undefined, redirect: "manual", cache: "no-store", signal: AbortSignal.any([signal, timeout]) });
			hasAnswered = true;
			const base = { status: response.status, location: response.headers.get("location") ?? undefined, cors: readCors(response.headers) };
			const text = await readLimited(response, limits.maxBytes);
			return text === null ? { ...base, body: "", problem: "too_large" } : { ...base, body: text };
		} catch (error) {
			if (signal.aborted) throw error;
			if (timeout.aborted) return { status: 0, body: "", problem: "timeout" };
			if (!hasAnswered) throw new TargetUnreachable();
			return { status: 0, body: "", problem: "network" };
		}
	};
}

function readCors(headers: Headers): Reply["cors"] {
	const origin = headers.get("access-control-allow-origin");
	return origin === null ? undefined : { origin, credentials: headers.get("access-control-allow-credentials") === "true" };
}

async function readLimited(response: Response, maxBytes: number): Promise<string | null> {
	if (!response.body) return "";
	const chunks: Uint8Array[] = [];
	let size = 0;
	for await (const chunk of response.body as unknown as AsyncIterable<Uint8Array>) {
		size += chunk.byteLength;
		if (size > maxBytes) return null;
		chunks.push(chunk);
	}
	return Buffer.concat(chunks).toString("utf8");
}
