"use client";

import Link from "next/link";
import { useState } from "react";
import { countVerdicts } from "@/modules/check/run-checks";
import { ACCESS_LABELS, type Account, type CheckResult, GUEST_ACCOUNT, type Persona, VERDICT_LABELS, type Verdict } from "@/modules/check/types";
import { buildReport } from "@/modules/findings/build-report";
import { getFinding, SEVERITIES, SEVERITY_LABELS, type Severity } from "@/modules/findings/findings";
import { CopyButton } from "./copy-button";

const VERDICT_STYLE: Record<Verdict, string> = {
	leaky: "bg-leak-soft text-leak",
	unclear: "bg-unclear-soft text-unclear",
	safe: "bg-safe-soft text-safe",
	not_checked: "bg-code text-muted",
};

const SEVERITY_STYLE: Record<Severity, string> = { critical: "bg-leak text-bg", high: "bg-leak-soft text-leak", medium: "bg-unclear-soft text-unclear" };
const ORDER: Verdict[] = ["leaky", "unclear", "safe", "not_checked"];
const FILTERS: { value: Verdict | "all"; label: string }[] = [{ value: "all", label: "Semua" }, { value: "leaky", label: "Bocor" }, { value: "unclear", label: "Belum jelas" }, { value: "safe", label: "Aman" }];

function worstOf(result: CheckResult): number {
	const levels = result.findings.map(({ slug }) => SEVERITIES.indexOf(getFinding(slug)?.severity ?? "medium"));
	return levels.length > 0 ? Math.min(...levels) : SEVERITIES.length;
}

function SeverityBadge({ severity }: { severity: Severity }) {
	return <span className={`inline-block rounded px-2 py-0.5 text-xs font-bold ${SEVERITY_STYLE[severity]}`}>{SEVERITY_LABELS[severity]}</span>;
}

function AccessMark({ result, persona }: { result: CheckResult; persona: Persona }) {
	const access = result.access[persona];
	if (!access) return <span className="text-muted">-</span>;
	const leaked = result.findings.some((finding) => finding.persona === persona);
	return <span className={leaked ? "font-bold text-leak" : access === "open" ? "text-fg" : "text-muted"}>{leaked ? "bisa, padahal tidak boleh" : ACCESS_LABELS[access]}</span>;
}

/** Satu susunan untuk demo dan versi laptop. Di ponsel tiap alamat menjadi satu blok. */
export function Results({ results, accounts, target }: { results: CheckResult[]; accounts: Account[]; target: string }) {
	const [filter, setFilter] = useState<Verdict | "all">("all");
	const people = [...accounts, GUEST_ACCOUNT];
	const counts = countVerdicts(results);
	const severities = results.flatMap(({ findings }) => findings.map(({ slug }) => getFinding(slug)?.severity));
	// Yang paling berbahaya di atas. Di dalam kelompok yang sama, urutannya tetap seperti daftar alamat.
	const sorted = [...results].sort((a, b) => ORDER.indexOf(a.verdict) - ORDER.indexOf(b.verdict) || worstOf(a) - worstOf(b));
	const shown = sorted.filter(({ verdict }) => filter === "all" || verdict === filter);
	const columns = { gridTemplateColumns: `minmax(0,2.2fr) repeat(${people.length}, minmax(0,1fr)) 7.5rem` };
	return (
		<section aria-labelledby="results-title">
			<div className="flex flex-wrap items-center justify-between gap-4">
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
				<CopyButton text={buildReport(target, results)} label="Salin laporan untuk AI" />
			</div>
			<div role="group" aria-label="Saring hasil" className="mt-5 flex flex-wrap gap-2">
				{FILTERS.map(({ value, label }) => (
					<button key={value} type="button" aria-pressed={filter === value} onClick={() => setFilter(value)} className="min-h-11 rounded-md border border-line bg-surface px-3 text-sm font-medium aria-pressed:border-accent aria-pressed:text-accent">
						{label} {value === "all" ? results.length : counts[value]}
					</button>
				))}
			</div>
			<div role="table" aria-label="Hasil per alamat" className="mt-3 overflow-hidden rounded-lg border border-line bg-surface">
				<div role="row" style={columns} className="hidden gap-3 border-b border-line px-4 py-2.5 text-sm text-muted md:grid">
					<span role="columnheader">Alamat</span>
					{people.map(({ id, name }) => (
						<span role="columnheader" key={id} className="truncate">
							{name}
						</span>
					))}
					<span role="columnheader">Hasil</span>
				</div>
				{shown.length === 0 && <p className="px-4 py-6 text-muted">Tidak ada yang cocok dengan saringan ini.</p>}
				{shown.map((result) => (
					<div role="rowgroup" key={`${result.endpointId ?? "login"}-${result.label}`} className="border-b border-line px-4 py-3.5 last:border-b-0">
						<div role="row" style={columns} className="flex flex-wrap items-baseline gap-x-4 gap-y-1.5 text-sm md:grid md:gap-3">
							<span role="cell" className="min-w-0 flex-1 basis-[calc(100%-9rem)] font-mono break-all">
								{result.label}
							</span>
							{people.map(({ id, name }) => (
								<span role="cell" key={id} className={result.access[id] ? "order-last md:order-none" : "hidden md:block"}>
									<span className="text-muted md:hidden">{name}: </span>
									<AccessMark result={result} persona={id} />
								</span>
							))}
							<span role="cell">
								<span className={`inline-block rounded px-2 py-0.5 font-semibold ${VERDICT_STYLE[result.verdict]}`}>{VERDICT_LABELS[result.verdict]}</span>
							</span>
						</div>
						{(result.findings.length > 0 || result.reason) && (
							<div role="row">
								<div role="cell" className="mt-2 space-y-1.5 text-sm">
									{result.findings.map(({ slug, detail, persona }) => (
										<p key={`${slug}-${persona ?? ""}`}>
											<SeverityBadge severity={getFinding(slug)?.severity ?? "medium"} />{" "}
											{detail}.{" "}
											<Link href={`/findings/${slug}`} className="inline-block py-0.5 font-medium text-accent underline underline-offset-4">
												{getFinding(slug)?.title}: sebab dan perbaikannya
											</Link>
										</p>
									))}
									{result.reason && <p className="text-muted">{result.reason}</p>}
								</div>
							</div>
						)}
					</div>
				))}
			</div>
			<p className="mt-3 text-sm text-muted">Hasil bersih berarti alamat di daftar ini sesuai aturannya, bukan berarti seluruh aplikasi aman.</p>
		</section>
	);
}
