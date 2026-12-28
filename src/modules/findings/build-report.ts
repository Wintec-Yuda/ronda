import type { CheckResult } from "@/modules/check/types";
import { getFinding, SEVERITY_LABELS } from "./findings";

/** Laporan untuk ditempel ke AI. Hanya alamat dan jenis temuan, tanpa isi data atau token. */
export function buildReport(target: string, results: CheckResult[]): string {
	const leaks = results.filter(({ verdict }) => verdict === "leaky");
	const unclear = results.filter(({ verdict }) => verdict === "unclear");
	const lines = [`Hasil pemeriksaan akses API: ${target}`, ""];
	if (leaks.length > 0) {
		lines.push("Bocor, perbaiki semuanya:");
		for (const { label, findings } of leaks) for (const { slug, detail } of findings) {
			const guide = getFinding(slug);
			lines.push(`- [${SEVERITY_LABELS[guide?.severity ?? "medium"]}] ${label}: ${guide?.title}. ${detail}.`);
		}
		lines.push("");
	}
	if (unclear.length > 0) {
		lines.push("Belum bisa dinilai:");
		for (const { label, reason } of unclear) lines.push(`- ${label}: ${reason}`);
		lines.push("");
	}
	if (leaks.length === 0) lines.push("Tidak ada kebocoran di alamat yang diperiksa.", "");
	else lines.push("Cari penyebab tiap temuan di kode, jelaskan singkat, lalu perbaiki di server. Tambahkan tes yang gagal sebelum perbaikan dan lolos sesudahnya.");
	return lines.join("\n").trim();
}
