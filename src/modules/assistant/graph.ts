import { Annotation, type BaseCheckpointSaver, END, interrupt, START, StateGraph } from "@langchain/langgraph";
import type { Account, CheckResult } from "@/modules/check/types";
import type { DraftEndpoint } from "@/modules/target/draft";
import type { Ask } from "./ask-gemini";
import { describeResults, explainAnswer, type Explanation, hideSecrets, planAnswer, toDrafts } from "./assistant.schema";
import { explainPrompt, planPrompt } from "./prompts";

const MAX_ROUNDS = 2;

export const AssistantGraphState = Annotation.Root({
	text: Annotation<string>,
	accounts: Annotation<Account[]>,
	isOnline: Annotation<boolean>,
	rows: Annotation<DraftEndpoint[]>,
	results: Annotation<CheckResult[]>,
	explanation: Annotation<Explanation | null>,
	round: Annotation<number>,
});

type Tools = { ask: Ask; check: () => Promise<CheckResult[]>; onStep: (stage: "planning" | "checking" | "explaining") => void };

/**
 * plan (AI) -> review (manusia) -> check (kode biasa) -> explain (AI) -> selesai, atau review lagi kalau ada tes lanjutan.
 * Bocor atau aman hanya diputuskan di check. AI tidak pernah menyentuh hasilnya.
 */
export function buildAssistantGraph({ ask, check, onStep }: Tools, checkpointer: BaseCheckpointSaver) {
	return new StateGraph(AssistantGraphState)
		.addNode("plan", async ({ text, accounts, isOnline }, { signal }) => {
			onStep("planning");
			const { endpoints } = await ask(planAnswer, planPrompt(accounts, isOnline), hideSecrets(text), signal);
			return { rows: toDrafts(endpoints, accounts, isOnline), round: 1, explanation: null };
		})
		.addNode("review", ({ rows }) => {
			// Berhenti di sini sampai pemakainya menyetujui. Penyimpanannya sudah divalidasi sebelum dilanjutkan.
			interrupt({ count: rows.length });
			return { rows: [] };
		})
		.addNode("check", async () => {
			onStep("checking");
			return { results: await check() };
		})
		.addNode("explain", async ({ text, accounts, isOnline, results, round }, { signal }) => {
			onStep("explaining");
			const answer = await ask(explainAnswer, explainPrompt(accounts, isOnline), `Hasil:\n${describeResults(results, accounts)}\n\nDokumen:\n${hideSecrets(text)}`, signal);
			// Penjelasan untuk alamat yang tidak ada di hasil berarti karangan.
			const labels = new Set(results.filter(({ verdict }) => verdict === "leaky" || verdict === "unclear").map(({ label }) => label));
			const checked = new Set(results.map(({ label }) => label));
			const followUps = round < MAX_ROUNDS ? toDrafts(answer.followUps, accounts, isOnline).filter(({ method, path, sampleId }) => !checked.has(`${method} ${path.replaceAll("{id}", sampleId ?? "{id}")}`)) : [];
			return { explanation: { summary: answer.summary, items: answer.items.filter(({ label }) => labels.has(label)) }, rows: followUps, round: round + 1 };
		})
		.addEdge(START, "plan")
		.addConditionalEdges("plan", ({ rows }) => (rows.length > 0 ? "review" : END), ["review", END])
		.addEdge("review", "check")
		.addEdge("check", "explain")
		.addConditionalEdges("explain", ({ rows }) => (rows.length > 0 ? "review" : END), ["review", END])
		.compile({ checkpointer });
}
