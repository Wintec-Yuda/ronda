import { setTimeout as wait } from "node:timers/promises";
import type { CheckRequest, Reply, Send } from "@/modules/check/types";
import { isLoopbackUrl } from "@/modules/target/local-url";
import type { Secrets } from "@/modules/target/target.schema";

export const LIMITS = { gapMs: 200, timeoutMs: 10_000, maxBytes: 1024 * 1024 };

export class TargetUnreachable extends Error {}

/** Satu-satunya tempat Ronda memanggil jaringan. */
export function createHttpSender({ baseUrl, secrets, signal, limits = LIMITS }: { baseUrl: string; secrets: Secrets; signal: AbortSignal; limits?: typeof LIMITS }): Send {
	let lastCall = 0;
	let hasAnswered = false;

	return async function send({ persona, method, path, body }: CheckRequest): Promise<Reply> {
		const url = new URL(`${baseUrl}${path}`);
		if (!isLoopbackUrl(url)) throw new Error("Tujuan bukan server di laptop ini");
		await wait(Math.max(0, lastCall + limits.gapMs - Date.now()), undefined, { signal });
		lastCall = Date.now();

		const headers = new Headers({ accept: "application/json, */*;q=0.5", "user-agent": "ronda" });
		if (method === "POST") headers.set("content-type", "application/json");
		if (secrets.shared) headers.set(secrets.shared.header, secrets.shared.value);
		const credential = persona === "guest" ? undefined : secrets[persona];
		if (credential) headers.set(credential.header, credential.value);

		const timeout = AbortSignal.timeout(limits.timeoutMs);
		try {
			const response = await fetch(url, { method, headers, body: method === "POST" ? (body ?? "{}") : undefined, redirect: "manual", cache: "no-store", signal: AbortSignal.any([signal, timeout]) });
			hasAnswered = true;
			const base = { status: response.status, location: response.headers.get("location") ?? undefined };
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
