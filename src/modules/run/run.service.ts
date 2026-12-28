import { runChecks } from "@/modules/check/run-checks";
import { type CheckResult, type Persona, PERSONAS } from "@/modules/check/types";
import { getTarget, readSecretsForRun } from "@/modules/target/target.service";
import { readJsonFile, updateJsonFile } from "@/shared/json-file";
import { Problem } from "@/shared/problem";
import { createHttpSender, TargetUnreachable } from "./http-sender";

const RUNS = "runs.json";
const MAX_DURATION = 5 * 60_000;

export type LastRun = { id: string; startedAt: string; finishedAt: string; personas: Persona[]; results: CheckResult[] };
export type RunState = { active: { done: number; total: number } | null; attempt: { status: "stopped" | "failed"; message: string } | null; last: LastRun | null };
type Active = { done: number; total: number; controller: AbortController; finished: Promise<void> };

// Next.js bisa memuat modul ini lebih dari sekali, jadi yang berjalan disimpan di globalThis.
const memory = globalThis as typeof globalThis & { rondaActive?: Map<string, Active>; rondaAttempts?: Map<string, RunState["attempt"]> };
const active = (memory.rondaActive ??= new Map());
const attempts = (memory.rondaAttempts ??= new Map());

export const readLastRuns = () => readJsonFile<Record<string, LastRun>>(RUNS, {});

export async function getRunState(targetId: string): Promise<RunState> {
	await getTarget(targetId);
	const running = active.get(targetId);
	return { active: running ? { done: running.done, total: running.total } : null, attempt: attempts.get(targetId) ?? null, last: (await readLastRuns())[targetId] ?? null };
}

export function assertNotRunning(targetId: string): void {
	if (active.has(targetId)) throw new Problem("run_in_progress");
}

export async function startRun(targetId: string): Promise<RunState> {
	const target = await getTarget(targetId);
	const secrets = await readSecretsForRun(targetId);
	if (!secrets.ani || !secrets.budi || target.endpoints.length === 0) throw new Problem("not_ready");
	if (!secrets.admin && target.endpoints.some(({ allowed }) => allowed.includes("admin"))) throw new Problem("not_ready", undefined, "Ada alamat yang boleh dilihat admin, tapi token admin belum diisi");
	// Tidak ada await antara pengecekan dan pendaftaran, supaya klik ganda tidak lolos.
	assertNotRunning(targetId);

	const personas = PERSONAS.filter((persona) => persona !== "admin" || secrets.admin);
	const controller = new AbortController();
	const startedAt = new Date().toISOString();
	const entry: Active = { done: 0, total: target.endpoints.length + (target.login ? 1 : 0), controller, finished: Promise.resolve() };
	active.set(targetId, entry);
	attempts.delete(targetId);
	const timer = setTimeout(() => controller.abort("timeout"), MAX_DURATION);

	entry.finished = (async () => {
		try {
			const results = await runChecks(
				{ endpoints: target.endpoints, login: target.login ?? undefined, personas },
				{ send: createHttpSender({ baseUrl: target.baseUrl, secrets, signal: controller.signal }), onProgress: (done) => void (entry.done = done), signal: controller.signal },
			);
			const run: LastRun = { id: crypto.randomUUID(), startedAt, finishedAt: new Date().toISOString(), personas, results };
			await updateJsonFile<Record<string, LastRun>, void>(RUNS, {}, (runs) => void (runs[targetId] = run));
		} catch (error) {
			attempts.set(targetId, explain(error, controller.signal));
		} finally {
			clearTimeout(timer);
			active.delete(targetId);
		}
	})();
	return getRunState(targetId);
}

function explain(error: unknown, signal: AbortSignal): RunState["attempt"] {
	if (signal.aborted) return { status: "stopped", message: signal.reason === "timeout" ? "Dihentikan karena lebih dari 5 menit. Kurangi alamatnya." : "Pemeriksaan dihentikan." };
	if (error instanceof TargetUnreachable) return { status: "failed", message: "Server di alamat ini tidak menjawab. Sudah dijalankan?" };
	console.error(error);
	return { status: "failed", message: "Pemeriksaan gagal. Rinciannya ada di terminal." };
}

export async function stopRun(targetId: string): Promise<void> {
	await getTarget(targetId);
	const running = active.get(targetId);
	if (!running) throw new Problem("no_run");
	running.controller.abort("user");
	await running.finished;
}

export async function forgetRuns(targetId: string): Promise<void> {
	attempts.delete(targetId);
	await updateJsonFile<Record<string, LastRun>, void>(RUNS, {}, (runs) => void delete runs[targetId]);
}
