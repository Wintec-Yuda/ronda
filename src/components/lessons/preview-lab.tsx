"use client";

import { useState } from "react";
import type { PreviewInput, PreviewReply } from "@/modules/lessons/ssrf/preview";
import { Lab, LabForm, Received, Typed, type Verdict, VerdictBox } from "./lab";

type Sent = { address: string; reply: PreviewReply };

const ANSWERS: Record<PreviewReply["result"], string> = { opened: "halamannya dibuka", blocked: "tidak jadi dibuka", missing: "tidak ada halaman di sana", invalid: "bukan alamat web" };

function explain({ reply: { result, isInternal } }: Sent): Verdict {
	if (result === "blocked") return { tone: "safe", text: "Tertahan. Alamat itu ada di jaringan dalam, bukan di internet umum." };
	if (result === "opened") return isInternal ? { tone: "leak", text: "Bocor! Server membuka halaman di jaringan dalamnya, lalu menunjukkannya kepadamu." } : { tone: "plain", text: "Pratinjau berhasil. Ini situs umum, jadi wajar." };
	if (result === "invalid") return { tone: "plain", text: "Itu bukan alamat web. Awali dengan http:// atau https://." };
	return { tone: "plain", text: "Tidak ada halaman di alamat itu. Jaringannya tiruan, jadi pakai isian contoh." };
}

/** Pembaca mengetik alamat, tapi yang membukanya adalah server toko. */
export function PreviewLab({ version, start, submitLabel }: { version: PreviewInput["version"]; start: string; submitLabel: string }) {
	const [sent, setSent] = useState<Sent | null>(null);
	const [error, setError] = useState<string | null>(null);
	const [isBusy, setIsBusy] = useState(false);

	async function open(address: string) {
		setError(null);
		setIsBusy(true);
		try {
			const response = await fetch("/api/local/lessons/ssrf", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ version, address }) });
			if (!response.ok) throw new Error();
			setSent({ address, reply: await response.json() });
		} catch {
			setError("Toko contoh tidak menjawab. Pastikan Ronda dinyalakan dengan npm run local, lalu coba lagi.");
		} finally {
			setIsBusy(false);
		}
	}

	const reply = sent?.reply;
	return (
		<Lab>
			<LabForm label="Tautan yang mau ditampilkan" start={start} submitLabel={submitLabel} isBusy={isBusy} error={error} onSend={(address) => void open(address)} />
			<div aria-live="polite">
				{sent && reply && (
					<div className="space-y-5 border-t border-line p-5">
						<VerdictBox {...explain(sent)} />
						{reply.page && (
							<div>
								<p className="text-sm font-semibold">Pratinjau yang tampil di layarmu</p>
								<div className={`mt-2 rounded-lg border p-4 ${reply.isInternal ? "border-leak text-leak" : "border-line"}`}>
									<p className="font-semibold">{reply.page.title}</p>
									{reply.page.lines.map((line) => (
										<p key={line} className="mt-1 break-words">
											{line}
										</p>
									))}
								</div>
							</div>
						)}
						<Received title="Yang dilakukan server" note={version === "leaky" ? "Yang kuning adalah isianmu. Server membukanya tanpa bertanya itu di mana." : "Server mencari dulu letak alamatnya, dan hanya membuka yang ada di internet umum."}>
							Diminta: <Typed>{sent.address || " "}</Typed>
							{reply.ip && `\nLetak:   ${reply.ip} ${reply.isInternal ? "(jaringan dalam)" : "(internet umum)"}`}
							{`\nHasil:   ${ANSWERS[reply.result]}`}
						</Received>
					</div>
				)}
			</div>
		</Lab>
	);
}
