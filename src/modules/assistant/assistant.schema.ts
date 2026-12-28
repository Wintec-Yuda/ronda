import { z } from "zod";
import { type Account, type CheckResult, GUEST, nameOf, whoMaySee } from "@/modules/check/types";
import type { DraftEndpoint } from "@/modules/target/draft";
import { MAX_ENDPOINTS } from "@/modules/target/target.schema";

// Bentuk jawaban AI. Tanpa kolom opsional, karena tidak semua model patuh pada kolom opsional. Kosong ditulis "".
const plannedEndpoint = z.object({
	method: z.enum(["GET", "POST"]),
	path: z.string(),
	body: z.string(),
	sampleId: z.string(),
	allowed: z.array(z.string()),
	markers: z.array(z.object({ account: z.string(), text: z.string() })),
	note: z.string(),
});
export const planAnswer = z.object({ endpoints: z.array(plannedEndpoint) });
export const explainAnswer = z.object({ summary: z.string(), items: z.array(z.object({ label: z.string(), cause: z.string(), fix: z.string() })), followUps: z.array(plannedEndpoint) });

export type Explanation = Pick<z.infer<typeof explainAnswer>, "summary" | "items">;
export type AssistantStage = "idle" | "planning" | "review" | "checking" | "explaining" | "done" | "failed";
export type AssistantState = { isAvailable: boolean; stage: AssistantStage; rows: DraftEndpoint[]; isFollowUp: boolean; explanation: Explanation | null; message: string | null; canRetry: boolean };

export const planInput = z.object({ text: z.string("Wajib diisi").trim().min(20, "Terlalu pendek. Tempel dokumentasi atau daftar alamat API-mu").max(200_000, "Terlalu panjang, maksimal 200.000 huruf") });

/** Usulan AI disaring dulu: akun yang tidak dikenal dibuang, dan server online hanya mendapat GET. */
export function toDrafts(planned: z.infer<typeof planAnswer>["endpoints"], accounts: Account[], isOnline: boolean): DraftEndpoint[] {
	const toId = (name: string) => {
		const wanted = name.trim().toLowerCase();
		return wanted === GUEST || wanted === "tamu" ? GUEST : accounts.find((account) => account.name.toLowerCase() === wanted)?.id;
	};
	return planned
		.filter(({ method, path }) => /^\/(?!\/)/.test(path) && !(isOnline && method === "POST"))
		.slice(0, MAX_ENDPOINTS)
		.map(({ method, path, body, sampleId, allowed, markers, note }) => ({
			method,
			path,
			body: method === "POST" && body ? body : undefined,
			sampleId: sampleId || undefined,
			allowed: whoMaySee([...new Set(allowed.flatMap((name) => toId(name) ?? []))], accounts),
			markers: Object.fromEntries(markers.flatMap(({ account, text }) => (toId(account) && toId(account) !== GUEST && text.trim().length >= 4 ? [[toId(account), text.trim()]] : []))),
			note: note.slice(0, 200) || undefined,
		}));
}

/** Jaga-jaga kalau dokumen yang ditempel memuat rahasia sungguhan. */
export function hideSecrets(text: string): string {
	return text
		.replace(/eyJ[\w-]{8,}\.[\w-]+\.[\w-]*/g, "[disembunyikan]")
		.replace(/\b(Bearer|Basic)\s+[\w.~+/=-]{8,}/gi, "$1 [disembunyikan]")
		.replace(/((?:password|passwd|secret|token|api[_-]?key)["']?\s*[:=]\s*["']?)(?=[^\s"',]*\d)[^\s"',]{8,}/gi, "$1[disembunyikan]")
		.replace(/\b(?:sk|pk|rk|ghp|gho|AIza|sb_secret|xox[bp])[-_]?[\w-]{16,}/g, "[disembunyikan]");
}

/** Yang dikirim ke AI: alamat, hasil, dan nama kolom. Tidak ada token atau isi data. */
export function describeResults(results: CheckResult[], accounts: Account[]): string {
	return JSON.stringify(results.map(({ label, verdict, allowed, findings, reason }) => ({ label, verdict, allowed: allowed.map((id) => nameOf(accounts, id)), findings: findings.map(({ slug, detail }) => ({ slug, detail })), reason })));
}
