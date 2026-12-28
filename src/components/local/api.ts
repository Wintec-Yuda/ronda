import type { Verdict } from "@/modules/check/types";
import type { RunState } from "@/modules/run/run.service";
import type { SecretStatus, Target } from "@/modules/target/target.schema";

export type TargetSummary = { id: string; name: string; baseUrl: string; endpointCount: number; last: { finishedAt: string; counts: Record<Verdict, number> } | null };
export type TargetDetail = Target & { secrets: SecretStatus };
export type { RunState };

export class ApiError extends Error {
	constructor(
		message: string,
		readonly code: string,
		readonly errors: Record<string, string> = {},
	) {
		super(message);
	}
}

export async function api<T>(path: string, method = "GET", body?: unknown): Promise<T> {
	let response: Response;
	try {
		response = await fetch(`/api/local/targets${path}`, { method, headers: body === undefined ? undefined : { "content-type": "application/json" }, body: body === undefined ? undefined : JSON.stringify(body) });
	} catch {
		throw new ApiError("Ronda tidak menjawab. Masih berjalan di terminal?", "offline");
	}
	if (response.status === 204) return undefined as T;
	const data = await response.json().catch(() => null);
	if (!response.ok) throw new ApiError(data?.title ?? "Ada kesalahan di Ronda", data?.code ?? "unknown", data?.errors);
	return data as T;
}

export const toApiError = (error: unknown) => (error instanceof ApiError ? error : new ApiError("Ada kesalahan di halaman ini", "unknown"));
