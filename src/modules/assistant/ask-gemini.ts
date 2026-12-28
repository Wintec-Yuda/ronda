import { setTimeout as sleep } from "node:timers/promises";
import { ChatGoogleGenerativeAI } from "@langchain/google-genai";
import type { z } from "zod";

export type Ask = <T>(schema: z.ZodType<T>, system: string, input: string, signal?: AbortSignal) => Promise<T>;

export const hasGeminiKey = () => Boolean(process.env.GEMINI_API_KEY?.trim());

// Model ringan duluan: jawabannya cukup baik dan jauh lebih cepat, sedangkan model besar di paket gratis sering penuh.
// Penuhnya sering hanya sesaat, jadi dicoba dua kali sebelum pindah.
const MODELS = ["gemini-3.5-flash-lite", "gemini-3.5-flash-lite", "gemini-3.8-flash"];
const ATTEMPT_MS = 20_000;
export const RETRY = { pauseMs: 2000 };

/** Satu-satunya tempat Ronda memanggil AI. */
export const askGemini: Ask = async (schema, system, input, signal) => {
	const chosen = process.env.GEMINI_MODEL?.trim();
	return tryModels(chosen ? [chosen, ...MODELS] : MODELS, async (name) => {
		const model = new ChatGoogleGenerativeAI({ model: name, apiKey: process.env.GEMINI_API_KEY?.trim(), maxRetries: 0 });
		const limits = [AbortSignal.timeout(ATTEMPT_MS), ...(signal ? [signal] : [])];
		const messages: [string, string][] = [["system", system], ["human", input]];
		return schema.parse(await model.withStructuredOutput(schema as z.ZodType<Record<string, unknown>>, { method: "jsonSchema" }).invoke(messages, { signal: AbortSignal.any(limits) }));
	}, signal);
};

/** Key yang salah tidak akan membaik di model lain, jadi langsung dilaporkan. */
export async function tryModels<T>(models: string[], attempt: (model: string) => Promise<T>, signal?: AbortSignal): Promise<T> {
	let last: unknown;
	for (const [index, model] of models.entries()) {
		if (index > 0) await sleep(RETRY.pauseMs, undefined, { signal });
		const startedAt = Date.now();
		try {
			return await attempt(model);
		} catch (error) {
			const status = (error as { status?: number }).status;
			if (signal?.aborted || status === 400 || status === 401 || status === 403) throw error;
			console.warn(`${model} gagal setelah ${Math.round((Date.now() - startedAt) / 1000)} detik (${status ?? "tidak menjawab"})`);
			last = error;
		}
	}
	throw last;
}

export function explainAiError(error: unknown): string {
	const status = (error as { status?: number }).status;
	if (status === 400 || status === 401 || status === 403) return "Gemini menolak permintaannya. Cek GEMINI_API_KEY di .env.local.";
	if (status === 404) return "Model Gemini ini tidak tersedia. Cek GEMINI_MODEL di .env.local.";
	if (status === 429) return "Kuota Gemini sedang habis. Coba lagi nanti.";
	if (status && status >= 500) return "Gemini sedang sibuk. Coba lagi sebentar.";
	if ((error as Error).name === "TimeoutError" || (error as Error).name === "AbortError") return "Gemini tidak menjawab. Mungkin sedang ramai, coba lagi sebentar.";
	return "AI gagal menjawab dengan benar. Coba lagi.";
}
