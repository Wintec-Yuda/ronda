import Link from "next/link";
import { countVerdicts } from "@/modules/check/run-checks";
import { ACCESS_LABELS, type CheckResult, type Persona, PERSONA_LABELS, VERDICT_LABELS, type Verdict } from "@/modules/check/types";
import { buildReport } from "@/modules/findings/build-report";
import { getFinding } from "@/modules/findings/findings";
import { CopyButton } from "./copy-button";

const VERDICT_STYLE: Record<Verdict, string> = {
	leaky: "bg-leak-soft text-leak",
	unclear: "bg-unclear-soft text-unclear",
	safe: "bg-safe-soft text-safe",
	not_checked: "bg-code text-muted",
};

const ORDER: Verdict[] = ["leaky", "unclear", "safe", "not_checked"];

function AccessMark({ result, persona }: { result: CheckResult; persona: Persona }) {
	const access = result.access[persona];
	if (!access) return <span className="text-muted">-</span>;
	const leaked = result.findings.some((finding) => finding.persona === persona);
	return <span className={leaked ? "font-bold text-leak" : access === "open" ? "text-fg" : "text-muted"}>{leaked ? "bisa, padahal tidak boleh" : ACCESS_LABELS[access]}</span>;
}

/** Satu susunan untuk demo dan versi laptop. Di ponsel tiap alamat menjadi satu blok. */
export function Results({ results, personas, target }: { results: CheckResult[]; personas: Persona[]; target: string }) {
	const counts = countVerdicts(results);
	// Yang bocor di atas. Di dalam kelompok yang sama, urutannya tetap seperti daftar alamat.
	const sorted = [...results].sort((a, b) => ORDER.indexOf(a.verdict) - ORDER.indexOf(b.verdict));
	const columns = { gridTemplateColumns: `minmax(0,2.2fr) repeat(${personas.length}, minmax(0,1fr)) 7.5rem` };
	return (
		<section aria-labelledby="results-title">
			<div className="flex flex-wrap items-center justify-between gap-4">
				<h2 id="results-title" className="text-2xl font-bold tracking-tight" role="status">
					{counts.leaky} bocor, {counts.unclear} belum jelas, {counts.safe} aman
				</h2>
				<CopyButton text={buildReport(target, results)} label="Salin laporan untuk AI" />
			</div>
			<div role="table" aria-label="Hasil per alamat" className="mt-5 overflow-hidden rounded-lg border border-line bg-surface">
				<div role="row" style={columns} className="hidden gap-3 border-b border-line px-4 py-2.5 text-sm text-muted md:grid">
					<span role="columnheader">Alamat</span>
					{personas.map((persona) => (
						<span role="columnheader" key={persona}>
							{PERSONA_LABELS[persona]}
						</span>
					))}
					<span role="columnheader">Hasil</span>
				</div>
				{sorted.map((result) => (
					<div role="rowgroup" key={`${result.endpointId ?? "login"}-${result.label}`} className="border-b border-line px-4 py-3.5 last:border-b-0">
						<div role="row" style={columns} className="flex flex-wrap items-baseline gap-x-4 gap-y-1.5 text-sm md:grid md:gap-3">
							<span role="cell" className="min-w-0 flex-1 basis-3/5 font-mono break-all">
								{result.label}
							</span>
							{personas.map((persona) => (
								<span role="cell" key={persona} className={result.access[persona] ? "order-last md:order-none" : "hidden md:block"}>
									<span className="text-muted md:hidden">{PERSONA_LABELS[persona]}: </span>
									<AccessMark result={result} persona={persona} />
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
