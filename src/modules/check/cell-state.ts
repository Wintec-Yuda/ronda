import type { CheckResult, Persona } from "./types";

/** Warna kotak menjawab "sesuai aturan atau tidak", bukan "bisa atau ditolak". */
export type CellState = "leak" | "doubt" | "ok" | "none";

export function cellState({ access, allowed, findings, verdict }: CheckResult, persona: Persona): CellState {
	const seen = access[persona];
	if (!seen) return "none";
	if (findings.some((finding) => finding.persona === persona)) return "leak";
	if (seen === "unclear") return "doubt";
	const isAllowed = allowed.includes(persona);
	if (isAllowed) return seen === "denied" || (seen === "empty" && verdict === "unclear") ? "doubt" : "ok";
	return seen === "open" && verdict === "unclear" ? "doubt" : "ok";
}
