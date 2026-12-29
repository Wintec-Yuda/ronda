import Link from "next/link";
import { ACCESS_LABELS, type Account, type CheckResult, type Finding, nameOf } from "@/modules/check/types";
import { buildCurl, type HeaderNames } from "@/modules/findings/build-curl";
import { getFinding } from "@/modules/findings/findings";
import { SeverityBadge } from "./badges";
import { CopyButton } from "./copy-button";

type Props = { result: CheckResult; accounts: Account[]; baseUrl?: string; headers?: HeaderNames; advice?: { cause: string; fix: string } };

export function FindingDetail({ result, accounts, baseUrl, headers, advice }: Props) {
	return (
		<div className="max-w-3xl space-y-6">
			{result.reason && <p>{result.reason}</p>}
			{result.findings.map((finding) => (
				<Evidence key={`${finding.slug}-${finding.persona ?? ""}`} finding={finding} result={result} accounts={accounts} baseUrl={baseUrl} headers={headers} />
			))}
			{advice && (
				<div className="border-l-2 border-accent pl-4 text-sm">
					<p className="font-semibold">Penjelasan AI</p>
					<p className="mt-1">{advice.cause}</p>
					<p className="mt-1">{advice.fix}</p>
					<p className="mt-1 text-muted">Bisa keliru. Cocokkan dengan kodemu.</p>
				</div>
			)}
		</div>
	);
}

function Evidence({ finding, result, accounts, baseUrl, headers }: Props & { finding: Finding }) {
	const guide = getFinding(finding.slug);
	const { proof, persona } = finding;
	const curl = proof && baseUrl && headers ? buildCurl(proof, baseUrl, headers) : null;
	const owner = persona && result.allowed.find((id) => result.access[id] === "open");
	return (
		<section>
			<h3 className="flex flex-wrap items-center gap-x-3 gap-y-1 text-base font-bold">
				<SeverityBadge severity={guide?.severity ?? "medium"} />
				{guide?.title}
			</h3>
			<p className="mt-2">{finding.detail}.</p>
			{proof && (
				<dl className="mt-3 grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-1 text-sm">
					<dt className="text-muted">Dikirim</dt>
					<dd className="font-mono break-all">
						{proof.method} {proof.path}
					</dd>
					<dt className="text-muted">Sebagai</dt>
					<dd>{nameOf(accounts, proof.persona)}</dd>
					<dt className="text-muted">Dibalas</dt>
					<dd>
						{proof.status}
						{persona && result.access[persona] && `, ${ACCESS_LABELS[result.access[persona]]} dibuka${owner ? ` seperti ${nameOf(accounts, owner)}` : ""}. Seharusnya ditolak.`}
					</dd>
				</dl>
			)}
			{curl && (
				<div className="mt-4">
					<div className="flex flex-wrap items-center justify-between gap-2">
						<p className="text-sm font-semibold">Ulangi sendiri di terminal</p>
						<CopyButton text={curl.command} label="Salin perintah" />
					</div>
					<pre tabIndex={0} className="mt-2 overflow-x-auto rounded-md border border-line bg-code p-3 font-mono text-[0.8125rem] leading-relaxed">
						{curl.command}
					</pre>
					{curl.variables.length > 0 && <p className="mt-1.5 text-sm text-muted">Isi {curl.variables.join(" dan ")} di terminalmu dengan isi header akun itu. Tokennya sengaja tidak ditulis di sini.</p>}
				</div>
			)}
			{guide && (
				<p className="mt-4 text-sm">
					<span className="font-semibold">Seharusnya: </span>
					{guide.good.note}{" "}
					<Link href={`/findings/${finding.slug}`} className="inline-block py-0.5 font-medium text-accent underline underline-offset-4">
						Contoh kode dan prompt perbaikan
					</Link>
				</p>
			)}
		</section>
	);
}
