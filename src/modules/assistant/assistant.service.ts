import { randomUUID } from "node:crypto";
import { Command, MemorySaver } from "@langchain/langgraph";
import { startRun, waitForRun } from "@/modules/run/run.service";
import { isOnlineTarget } from "@/modules/target/proof-url";
import { getTarget, importEndpoints } from "@/modules/target/target.service";
import { Problem } from "@/shared/problem";
import { askGemini, type Ask, explainAiError, hasGeminiKey } from "./ask-gemini";
import type { AssistantState } from "./assistant.schema";
import { buildAssistantGraph } from "./graph";

type Session = Omit<AssistantState, "isAvailable"> & { threadId: string; controller: AbortController; failedStage?: AssistantState["stage"] };

// Rencana hanya diingat selama Ronda menyala. Alamat dan hasilnya sendiri tersimpan seperti biasa.
const memory = globalThis as typeof globalThis & { rondaAssistant?: Map<string, Session>; rondaCheckpoints?: MemorySaver };
const sessions = (memory.rondaAssistant ??= new Map());
const checkpointer = (memory.rondaCheckpoints ??= new MemorySaver());
const TIMEOUT = 15 * 60_000;

class RunFailed extends Error {}

export const aiProvider: { ask: Ask; isAvailable: () => boolean } = { ask: askGemini, isAvailable: hasGeminiKey };

export async function getAssistant(targetId: string): Promise<AssistantState> {
	await getTarget(targetId);
	const { stage = "idle", rows = [], isFollowUp = false, explanation = null, message = null, canRetry = false } = sessions.get(targetId) ?? {};
	return { isAvailable: aiProvider.isAvailable(), stage, rows, isFollowUp, explanation, message, canRetry };
}

const isBusy = (session?: Session) => session !== undefined && ["planning", "checking", "explaining"].includes(session.stage);

function advance(targetId: string, session: Session, input: Parameters<ReturnType<typeof buildAssistantGraph>["invoke"]>[0]) {
	const graph = buildAssistantGraph(
		{
			ask: aiProvider.ask,
			onStep: (stage) => void (session.stage = stage),
			check: async () => {
				await startRun(targetId);
				const { attempt, last } = await waitForRun(targetId);
				if (attempt || !last) throw new RunFailed(attempt?.message ?? "Pemeriksaan gagal.");
				return last.results;
			},
		},
		checkpointer,
	);
	void (async () => {
		try {
			const state = await graph.invoke(input, { configurable: { thread_id: session.threadId }, signal: AbortSignal.any([session.controller.signal, AbortSignal.timeout(TIMEOUT)]) });
			session.rows = state.rows;
			session.explanation = state.explanation;
			session.isFollowUp = state.explanation !== null && state.rows.length > 0;
			if (state.rows.length > 0) session.stage = "review";
			else if (state.explanation) session.stage = "done";
			else Object.assign(session, { stage: "failed", message: "AI tidak menemukan alamat yang bisa diperiksa di teks itu." });
		} catch (error) {
			const message = error instanceof RunFailed ? error.message : error instanceof Problem ? (error.detail ?? "Pemeriksaan tidak bisa dimulai.") : explainAiError(error);
			Object.assign(session, { stage: "failed", message, canRetry: true, failedStage: session.stage });
		}
	})();
}

export async function startPlan(targetId: string, text: string): Promise<AssistantState> {
	const target = await getTarget(targetId);
	if (!aiProvider.isAvailable()) throw new Problem("ai_not_ready");
	if (target.accounts.length === 0) throw new Problem("not_ready", undefined, "Tambah akun uji dulu, supaya AI tahu siapa saja yang dibandingkan");
	const old = sessions.get(targetId);
	if (isBusy(old)) throw new Problem("ai_busy");
	if (old) await checkpointer.deleteThread(old.threadId);
	const session: Session = { stage: "planning", rows: [], isFollowUp: false, explanation: null, message: null, canRetry: false, threadId: randomUUID(), controller: new AbortController() };
	sessions.set(targetId, session);
	advance(targetId, session, { text, accounts: target.accounts, isOnline: isOnlineTarget(target.baseUrl) });
	return getAssistant(targetId);
}

/** Baris yang disetujui disimpan lewat jalur impor biasa, dengan semua pengecekannya. Baru setelah itu alurnya dilanjutkan. */
export async function approvePlan(targetId: string, endpoints: unknown[], confirmedSafe: boolean): Promise<AssistantState> {
	const session = sessions.get(targetId);
	if (session?.stage !== "review") throw new Problem("ai_no_plan");
	session.stage = "checking";
	try {
		await importEndpoints(targetId, endpoints, confirmedSafe);
	} catch (error) {
		session.stage = "review";
		throw error;
	}
	advance(targetId, session, new Command({ resume: true }));
	return getAssistant(targetId);
}

/** Dilanjutkan dari langkah yang gagal, jadi pemeriksaan yang sudah selesai tidak diulang. */
export async function retryAssistant(targetId: string): Promise<AssistantState> {
	const session = sessions.get(targetId);
	if (!session?.canRetry) throw new Problem("ai_no_plan");
	Object.assign(session, { stage: session.failedStage ?? "planning", message: null, canRetry: false });
	advance(targetId, session, null);
	return getAssistant(targetId);
}

/** Menutup usulan tes lanjutan tidak menghapus penjelasan yang sudah ada. */
export async function closeAssistant(targetId: string): Promise<AssistantState> {
	const session = sessions.get(targetId);
	if (session) {
		session.controller.abort();
		await checkpointer.deleteThread(session.threadId);
		if (session.stage === "review" && session.explanation) sessions.set(targetId, { ...session, stage: "done", rows: [], isFollowUp: false });
		else sessions.delete(targetId);
	}
	return getAssistant(targetId);
}
