"use client";

import { useState } from "react";
import { compareRuns, leakKey } from "@/modules/check/compare-runs";
import { countVerdicts } from "@/modules/check/run-checks";
import type { CheckResult, Verdict } from "@/modules/check/types";
import { buildHtmlReport, type RunView } from "@/modules/findings/build-html-report";
import { buildReport } from "@/modules/findings/build-report";
import { getFinding, SEVERITIES } from "@/modules/findings/findings";
import { SeverityBadge } from "./badges";
import { CopyButton } from "./copy-button";
import { FindingDetail } from "./finding-detail";
import { Legend, Matrix } from "./matrix";
import { Button } from "./ui";

const ORDER: Verdict[] = ["leaky", "unclear", "safe", "not_checked"];
const FILTERS: { value: Verdict | "all"; label: string }[] = [{ value: "all", label: "Semua" }, { value: "leaky", label: "Bocor" }, { value: "unclear", label: "Belum jelas" }, { value: "safe", label: "Aman" }];

function worstOf(result: CheckResult): number {
	const levels = result.findings.map(({ slug }) => SEVERITIES.indexOf(getFinding(slug)?.severity ?? "medium"));
	return levels.length > 0 ? Math.min(...levels) : SEVERITIES.length;
}

function download(view: RunView) {
	const url = URL.createObjectURL(new Blob([buildHtmlReport(view)], { type: "text/html" }));
	const link = document.createElement("a");
	link.href = url;
	link.download = `laporan-${view.target.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "api"}.html`;
	link.click();
	setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Dipakai demo dan mode laptop. */
export function Results({ advice, ...view }: RunView & { advice?: { label: string; cause: string; fix: string }[] }) {
	const { results, accounts, target, baseUrl, headers, previous } = view;
	const [chosen, setFilter] = useState<Verdict | "all">("all");
	const counts = countVerdicts(results);
	// Setelah diperiksa ulang, kelompok yang dipilih bisa jadi kosong.
	const filter = chosen !== "all" && counts[chosen] === 0 ? "all" : chosen;
	const severities = results.flatMap(({ findings }) => findings.map(({ slug }) => getFinding(slug)?.severity));
	const comparison = previous && compareRuns(previous, results);
	// Yang paling berbahaya di atas. Di dalam kelompok yang sama, urutannya tetap seperti daftar alamat.
	const sorted = [...results].sort((a, b) => ORDER.indexOf(a.verdict) - ORDER.indexOf(b.verdict) || worstOf(a) - worstOf(b));
	const shown = sorted.filter(({ verdict }) => filter === "all" || verdict === filter);
	const isNew = ({ label, findings }: CheckResult) => findings.some((finding) => comparison?.fresh.has(leakKey(label, finding)));
	return (
		<section aria-labelledby="results-title">
			<div className="flex flex-wrap items-end justify-between gap-4">
				<div>
					<h2 id="results-title" className="text-2xl font-bold tracking-tight" role="status">
						{counts.leaky} bocor, {counts.unclear} belum jelas, {counts.safe} aman
					</h2>
					{severities.length > 0 && (
						<ul aria-label="Tingkat bahaya" className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm">
							{SEVERITIES.filter((severity) => severities.includes(severity)).map((severity) => (
								<li key={severity} className="flex items-center gap-1.5">
									<SeverityBadge severity={severity} /> {severities.filter((item) => item === severity).length} temuan
								</li>
							))}
						</ul>
					)}
				</div>
				<div className="flex flex-wrap gap-2">
					<Button look="secondary" onClick={() => download(view)}>
						Unduh laporan
					</Button>
					<CopyButton text={buildReport(target, results)} label="Salin untuk AI" />
				</div>
			</div>

			{comparison && (comparison.fixed.length > 0 || comparison.fresh.size > 0) && (
				<div className="mt-5 rounded-lg border border-line bg-surface px-4 py-3 text-sm">
					<p className="font-semibold">
						Dibanding pemeriksaan sebelumnya: {comparison.fixed.length} beres, {comparison.fresh.size} baru
					</p>
					{comparison.fixed.length > 0 && (
						<ul className="mt-1.5 space-y-1">
							{comparison.fixed.map(({ label, slug, persona }) => (
								<li key={`${label}${slug}${persona}`} className="text-safe">
									Beres: <span className="font-mono">{label}</span>, {getFinding(slug)?.title.toLowerCase()}
								</li>
							))}
						</ul>
					)}
				</div>
			)}

			<div className="mt-6 mb-3 flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
				<div role="group" aria-label="Saring hasil" className="flex flex-wrap gap-2">
					{FILTERS.map(({ value, label }) => {
						const count = value === "all" ? results.length : counts[value];
						return (
							<button key={value} type="button" disabled={count === 0} aria-pressed={filter === value} onClick={() => setFilter(value)} className="min-h-11 rounded-md border border-line bg-surface px-3 text-sm font-medium disabled:opacity-50 aria-pressed:border-accent aria-pressed:text-accent">
								{label} {count}
							</button>
						);
					})}
				</div>
				<Legend />
			</div>
			<Matrix
				accounts={accounts}
				rows={shown.map((result) => ({
					result,
					mark: isNew(result) && <span className="ml-1 rounded bg-lamp px-1.5 py-0.5 font-sans text-xs font-bold text-[#141b2d]">Baru</span>,
					note: result.findings.map(({ slug }) => getFinding(slug)?.title).join(", "),
					detail: (result.findings.length > 0 || result.reason) && <FindingDetail result={result} accounts={accounts} baseUrl={baseUrl} headers={headers} advice={advice?.find(({ label }) => label === result.label)} />,
				}))}
			/>
			<p className="mt-3 text-sm text-muted">Klik baris untuk melihat buktinya. Hasil bersih berarti alamat di daftar ini sesuai aturannya, bukan berarti seluruh aplikasi aman.</p>
		</section>
	);
}
