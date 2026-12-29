import { runChecks } from "@/modules/check/run-checks";
import { listLeaks, type PreviousRun } from "@/modules/check/compare-runs";
import { type Account, type CheckResult, nameOf } from "@/modules/check/types";
import type { HeaderNames } from "@/modules/findings/build-curl";
import { getTarget, readSecretsForRun } from "@/modules/target/target.service";
import { readJsonFile, updateJsonFile } from "@/shared/json-file";
import { Problem } from "@/shared/problem";
import { createHttpSender, TargetUnreachable } from "./http-sender";
import { assertProven } from "./proof.service";

const RUNS = "runs.json";
const MAX_DURATION = 10 * 60_000;

export type LastRun = {
	id: string;
	startedAt: string;
	finishedAt: string;
	accounts: Account[];
	results: CheckResult[];
	/** Kosong di hasil versi lama. */
	baseUrl?: string;
	/** Nama header tiap akun, tanpa isinya. Dipakai menulis perintah pembuktian. */
	headers?: HeaderNames;
	/** Kebocoran di pemeriksaan sebelum ini, kalau alamat servernya sama. */
	previous?: PreviousRun;
};
export type RunState = { active: { done: number; total: number } | null; attempt: { status: "stopped" | "failed"; message: string } | null; last: LastRun | null };
type Active = { done: number; total: number; controller: AbortController; finished: Promise<void> };

// Next.js bisa memuat modul ini lebih dari sekali, jadi yang berjalan disimpan di globalThis.
const memory = globalThis as typeof globalThis & { rondaActive?: Map<string, Active>; rondaAttempts?: Map<string, RunState["attempt"]> };
const active = (memory.rondaActive ??= new Map());
const attempts = (memory.rondaAttempts ??= new Map());

type OldRun = Omit<LastRun, "accounts"> & { accounts?: Account[]; personas?: string[] };
const OLD_ACCOUNTS: Account[] = [{ id: "ani", name: "Ani" }, { id: "budi", name: "Budi" }, { id: "admin", name: "Admin" }];
/** Hasil dari versi pertama menyimpan id akunnya saja. */
const upgradeRun = ({ personas = [], ...run }: OldRun): LastRun => ({ ...run, accounts: run.accounts ?? personas.filter((id) => id !== "guest").map((id) => ({ id, name: nameOf(OLD_ACCOUNTS, id) })) });

export async function readLastRuns(): Promise<Record<string, LastRun>> {
	return Object.fromEntries(Object.entries(await readJsonFile<Record<string, OldRun>>(RUNS, {})).map(([id, run]) => [id, upgradeRun(run)]));
}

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
	const { accounts } = target;
	if (accounts.length === 0 || target.endpoints.length === 0) throw new Problem("not_ready");
	const missing = accounts.filter(({ id }) => !secrets.accounts[id]);
	if (missing.length > 0) throw new Problem("not_ready", undefined, `Token ${missing.map(({ name }) => name).join(", ")} belum diisi`);
	assertNotRunning(targetId);
	await assertProven(target);
	// Tidak ada await antara pengecekan dan pendaftaran, supaya klik ganda tidak lolos.
	assertNotRunning(targetId);

	const controller = new AbortController();
	const startedAt = new Date().toISOString();
	const entry: Active = { done: 0, total: target.endpoints.length + 1 + (target.login ? 1 : 0), controller, finished: Promise.resolve() };
	active.set(targetId, entry);
	attempts.delete(targetId);
	const timer = setTimeout(() => controller.abort("timeout"), MAX_DURATION);

	entry.finished = (async () => {
		try {
			const results = await runChecks(
				{ endpoints: target.endpoints, login: target.login ?? undefined, accounts, cors: true },
				{ send: createHttpSender({ baseUrl: target.baseUrl, secrets, signal: controller.signal }), onProgress: (done) => void (entry.done = done), signal: controller.signal },
			);
			const headers = { shared: secrets.shared?.header, accounts: Object.fromEntries(accounts.map(({ id }) => [id, secrets.accounts[id].header])) };
			const run: LastRun = { id: crypto.randomUUID(), startedAt, finishedAt: new Date().toISOString(), accounts, results, baseUrl: target.baseUrl, headers };
			await updateJsonFile<Record<string, LastRun>, void>(RUNS, {}, (runs) => {
				const old = runs[targetId];
				const previous = old?.baseUrl === target.baseUrl ? { finishedAt: old.finishedAt, leaks: listLeaks(old.results) } : undefined;
				runs[targetId] = { ...run, previous };
			});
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
	if (signal.aborted) return { status: "stopped", message: signal.reason === "timeout" ? "Dihentikan karena lebih dari 10 menit. Kurangi alamatnya." : "Pemeriksaan dihentikan." };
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

export async function waitForRun(targetId: string): Promise<RunState> {
	await active.get(targetId)?.finished;
	return getRunState(targetId);
}

export async function forgetRuns(targetId: string): Promise<void> {
	attempts.delete(targetId);
	await updateJsonFile<Record<string, LastRun>, void>(RUNS, {}, (runs) => void delete runs[targetId]);
}
