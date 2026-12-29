import { type CellState, cellState } from "@/modules/check/cell-state";
import { compareRuns, type PreviousRun } from "@/modules/check/compare-runs";
import { countVerdicts } from "@/modules/check/run-checks";
import { ACCESS_LABELS, type Account, type CheckResult, GUEST_ACCOUNT, nameOf, VERDICT_LABELS } from "@/modules/check/types";
import { buildCurl, type HeaderNames } from "./build-curl";
import { getFinding, SEVERITIES, SEVERITY_LABELS } from "./findings";

export type RunView = { target: string; results: CheckResult[]; accounts: Account[]; baseUrl?: string; headers?: HeaderNames; finishedAt?: string; previous?: PreviousRun };

const escape = (text: string) => text.replace(/[&<>"']/g, (letter) => `&#${letter.charCodeAt(0)};`);
const MARKS: Record<CellState, string> = { leak: "✕ ", doubt: "? ", ok: "", none: "" };

const STYLE = `body{font:15px/1.55 system-ui,sans-serif;color:#141b2d;max-width:60rem;margin:2.5rem auto;padding:0 1.25rem}
h1{font-size:1.9rem;margin:0}h2{font-size:1.25rem;margin:2.25rem 0 .75rem}h3{font-size:1rem;margin:0}
.muted{color:#56607a}code,pre{font-family:ui-monospace,Menlo,monospace;font-size:.85em}
table{border-collapse:collapse;width:100%}th,td{border:1px solid #d9dfeb;padding:.45rem .6rem;text-align:left;vertical-align:top}th{background:#edf0f7;font-weight:600}
td:first-child{font-family:ui-monospace,Menlo,monospace;font-size:.85em;word-break:break-all}
.leak{background:#fdeceb;color:#b3261e;font-weight:600}.doubt{background:#fbf2d8;color:#6b5310}
article{border:1px solid #d9dfeb;border-radius:8px;padding:1rem;margin:.75rem 0;break-inside:avoid}article p{margin:.4rem 0}
pre{background:#edf0f7;border-radius:6px;padding:.75rem;white-space:pre-wrap;word-break:break-all}
@media print{body{margin:0;max-width:none}*{print-color-adjust:exact;-webkit-print-color-adjust:exact}}`;

/** Satu file HTML yang berdiri sendiri: bisa dikirim, dibuka tanpa internet, atau dicetak menjadi PDF. */
export function buildHtmlReport({ target, results, accounts, baseUrl, headers, finishedAt, previous }: RunView): string {
	const people = [...accounts, GUEST_ACCOUNT];
	const counts = countVerdicts(results);
	const comparison = previous && compareRuns(previous, results);
	const leaks = results
		.flatMap(({ label, findings }) => findings.map((finding) => ({ label, finding, guide: getFinding(finding.slug) })))
		.sort((a, b) => SEVERITIES.indexOf(a.guide?.severity ?? "medium") - SEVERITIES.indexOf(b.guide?.severity ?? "medium"));
	const unclear = results.filter(({ verdict, reason }) => verdict === "unclear" && reason);

	const rows = results.map((result) => {
		const cells = people.map(({ id }) => {
			const access = result.access[id];
			const state = cellState(result, id);
			return `<td class="${state}">${access ? MARKS[state] + ACCESS_LABELS[access] : "-"}</td>`;
		});
		const tone = result.verdict === "leaky" ? "leak" : result.verdict === "unclear" ? "doubt" : "";
		return `<tr><td>${escape(result.label)}</td>${cells.join("")}<td class="${tone}">${VERDICT_LABELS[result.verdict]}</td></tr>`;
	});
	const details = leaks.map(({ label, finding, guide }) => {
		const proof = finding.proof;
		const shown = proof && `<p>${proof.method} <code>${escape(proof.path)}</code> sebagai ${escape(nameOf(accounts, proof.persona))} dibalas ${proof.status}.</p>`;
		const command = proof && baseUrl && headers ? `<pre>${escape(buildCurl(proof, baseUrl, headers).command)}</pre>` : "";
		return `<article><h3>${SEVERITY_LABELS[guide?.severity ?? "medium"]}: ${escape(guide?.title ?? finding.slug)}</h3><p><code>${escape(label)}</code></p><p>${escape(finding.detail)}.</p>${shown ?? ""}${command}<p><b>Penyebab umum.</b> ${escape(guide?.cause ?? "")}</p><p><b>Seharusnya.</b> ${escape(guide?.good.note ?? "")}</p></article>`;
	});
	const time = finishedAt ? new Date(finishedAt).toLocaleString("id-ID", { dateStyle: "long", timeStyle: "short" }) : "";

	return `<!doctype html>
<html lang="id"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Laporan akses API: ${escape(target)}</title><style>${STYLE}</style></head><body>
<h1>Laporan akses API: ${escape(target)}</h1>
<p class="muted">${[baseUrl ? escape(baseUrl) : "", time].filter(Boolean).join(" · ")}</p>
<p><b>${counts.leaky} bocor, ${counts.unclear} belum jelas, ${counts.safe} aman.</b>${comparison ? ` Dibanding pemeriksaan sebelumnya: ${comparison.fixed.length} beres, ${comparison.fresh.size} baru.` : ""}</p>
<h2>Siapa bisa membuka apa</h2>
<table><thead><tr><th>Alamat</th>${people.map(({ name }) => `<th>${escape(name)}</th>`).join("")}<th>Hasil</th></tr></thead><tbody>${rows.join("")}</tbody></table>
<p class="muted">Merah berarti melihat yang bukan haknya. Kuning berarti belum bisa dipastikan.</p>
${details.length > 0 ? `<h2>Temuan</h2>${details.join("")}` : ""}
${unclear.length > 0 ? `<h2>Belum bisa dinilai</h2><ul>${unclear.map(({ label, reason }) => `<li><code>${escape(label)}</code>: ${escape(reason ?? "")}</li>`).join("")}</ul>` : ""}
<p class="muted">Laporan ini berlaku untuk alamat di tabel saja, bukan seluruh aplikasi. Token dan isi data tidak dicantumkan. Dibuat dengan Ronda.</p>
</body></html>`;
}
