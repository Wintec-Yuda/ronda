"use client";

import { useState } from "react";
import { type InstallReply, MIN_AGE_DAYS, type Version } from "@/modules/lessons/malicious-package/install";
import { FactList, Lab, LabForm, Received, Typed, type Verdict, VerdictBox } from "./lab";

type Sent = { command: string; reply: InstallReply };

const SCRIPT: Record<InstallReply["script"], string> = { none: "tidak ada", ran: "dijalankan otomatis", blocked: "ada, tapi tidak dijalankan" };

function explain({ result, picked, skippedVersion, script, stolen }: InstallReply): Verdict {
	if (result === "bad_command") return { tone: "plain", text: "Latihan ini hanya mengenali npm install dan nama paketnya." };
	if (result === "too_new") return { tone: "safe", text: `Tertahan. Versi ${skippedVersion} belum berumur ${MIN_AGE_DAYS} hari.` };
	if (result === "unknown" || !picked) return { tone: "plain", text: "Paket itu tidak ada di latihan ini." };
	if (stolen) return { tone: "leak", text: "Berhasil! Isi .env terkirim ke Budi, padahal Sari baru memasang paketnya." };
	if (script === "blocked") return { tone: "safe", text: "Tertahan. Paketnya terpasang, tapi skripnya tidak jalan. Tetap harus dihapus." };
	if (skippedVersion) return { tone: "safe", text: `Tertahan. Versi ${skippedVersion} terlalu baru, jadi yang dipasang ${picked.version}.` };
	return { tone: "plain", text: "Paket terpasang, dan tidak ada yang aneh." };
}

function describePackage({ picked, script }: InstallReply): string {
	if (!picked) return "\nPaket:    tidak ada yang dipasang";
	return `\nPaket:    ${picked.name} versi ${picked.version}\nDirilis:  ${picked.ageDays === 0 ? "3 jam lalu" : `${picked.ageDays} hari lalu`}\nSkrip:    ${SCRIPT[script]}`;
}

export function InstallLab({ version, start, submitLabel }: { version: Version; start: string; submitLabel: string }) {
	const [sent, setSent] = useState<Sent | null>(null);
	const [error, setError] = useState<string | null>(null);
	const [isBusy, setIsBusy] = useState(false);

	async function send(typed: string) {
		const command = typed.trim();
		if (!command) return setError("Isi perintahnya dulu.");
		setError(null);
		setIsBusy(true);
		try {
			const response = await fetch("/api/local/lessons/malicious-package", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ version, command }) });
			if (!response.ok) throw new Error();
			setSent({ command, reply: await response.json() });
		} catch {
			setError("Latihan tidak menjawab. Pastikan Ronda dinyalakan dengan npm run local, lalu coba lagi.");
		} finally {
			setIsBusy(false);
		}
	}

	const reply = sent?.reply;
	const verdict = reply && explain(reply);
	return (
		<Lab>
			<LabForm label="Perintah di terminal Sari" start={start} submitLabel={submitLabel} isBusy={isBusy} error={error} onSend={(text) => void send(text)} />
			<div aria-live="polite">
				{sent && reply && verdict && (
					<div className="space-y-5 border-t border-line p-5">
						<VerdictBox {...verdict} />
						{reply.picked && <FactList isStolen={verdict.tone === "leak"} facts={[["Isi .env Sari", reply.stolen ? "Terkirim ke Budi" : "Tidak tersentuh"], ...(reply.stolen ? [["Yang terbaca", reply.stolen] as [string, string]] : [])]} />}
						<Received title="Yang terjadi di laptop Sari" note={version === "leaky" ? "Skrip dari paket berjalan dengan izin yang sama seperti Sari, jadi bisa membaca semua filenya." : `Skrip dari paket dimatikan, dan versi yang umurnya di bawah ${MIN_AGE_DAYS} hari dilewati.`}>
							{"Perintah: "}
							<Typed>{sent.command}</Typed>
							{describePackage(reply)}
						</Received>
					</div>
				)}
			</div>
		</Lab>
	);
}
