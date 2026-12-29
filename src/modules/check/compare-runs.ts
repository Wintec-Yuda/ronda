import type { CheckResult, Finding } from "./types";

export type Leak = Pick<Finding, "slug" | "detail" | "persona"> & { label: string };
export type PreviousRun = { finishedAt: string; leaks: Leak[] };

export const leakKey = (label: string, { slug, persona }: Pick<Finding, "slug" | "persona">) => `${label} ${slug} ${persona ?? ""}`;
export const listLeaks = (results: CheckResult[]): Leak[] => results.flatMap(({ label, findings }) => findings.map(({ slug, detail, persona }) => ({ label, slug, detail, persona })));

/**
 * Beres hanya kalau alamat yang sama sekarang terbukti aman dengan aturan yang sama.
 * Alamat yang dihapus, belum jelas, atau aturannya dilonggarkan tidak dihitung beres.
 */
export function compareRuns(previous: PreviousRun, results: CheckResult[]): { fixed: Leak[]; fresh: Set<string> } {
	const before = new Set(previous.leaks.map((leak) => leakKey(leak.label, leak)));
	const now = listLeaks(results).map((leak) => leakKey(leak.label, leak));
	const fixed = previous.leaks.filter(({ label, persona }) => {
		// Dua POST ke path yang sama punya label yang sama, jadi semuanya harus aman.
		const matches = results.filter((item) => item.label === label);
		return matches.length > 0 && matches.every(({ verdict, access, allowed }) => verdict === "safe" && (persona === undefined || (access[persona] !== undefined && !allowed.includes(persona))));
	});
	return { fixed, fresh: new Set(now.filter((key) => !before.has(key))) };
}
