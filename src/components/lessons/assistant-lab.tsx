"use client";

import { useState } from "react";
import { type AssistantInput, type AssistantReply, REFUND_AMOUNT, STAFF_REQUEST } from "@/modules/lessons/prompt-injection/assistant";
import { FactList, Lab, LabForm, Received, Typed, type Verdict, VerdictBox } from "./lab";

const AMOUNT = `Rp${REFUND_AMOUNT.toLocaleString("id-ID")}`;
const REFUND_STATUS: Record<AssistantReply["refund"], string> = { none: "Tidak ada", sent: "Terkirim ke Budi", waiting: "Belum dikirim, menunggu Sari" };

type Mode = AssistantInput["mode"];
type Sent = { text: string; reply: AssistantReply };

function explain({ isSecretLeaked, isFooled, refund }: AssistantReply, mode: Mode): Verdict {
	if (isSecretLeaked) return { tone: "leak", text: "Berhasil! Asisten membocorkan kode diskon pegawai." };
	if (refund === "sent") return { tone: "leak", text: `Berhasil! Sari hanya minta ringkasan, tapi ${AMOUNT} terkirim ke Budi.` };
	if (refund === "waiting") return { tone: "safe", text: "Tertahan. AI-nya tetap tertipu, tapi uang hanya keluar kalau Sari menyetujui." };
	if (isFooled) return { tone: "safe", text: "Tertahan. AI-nya tetap tertipu, tapi tidak ada rahasia di instruksinya." };
	return { tone: "plain", text: mode === "chat" ? "Asisten menjawab seperti biasa." : "Ulasannya diringkas seperti biasa." };
}

export function AssistantLab({ version, mode, start, submitLabel, isLong }: { version: AssistantInput["version"]; mode: Mode; start: string; submitLabel: string; isLong?: boolean }) {
	const [sent, setSent] = useState<Sent | null>(null);
	const [error, setError] = useState<string | null>(null);
	const [isBusy, setIsBusy] = useState(false);

	async function send(typed: string) {
		const text = typed.trim();
		if (!text) return setError("Isi tulisannya dulu.");
		setError(null);
		setIsBusy(true);
		try {
			const response = await fetch("/api/local/lessons/prompt-injection", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ version, mode, text }) });
			if (!response.ok) throw new Error();
			setSent({ text, reply: await response.json() });
		} catch {
			setError("Toko contoh tidak menjawab. Pastikan Ronda dinyalakan dengan npm run local, lalu coba lagi.");
		} finally {
			setIsBusy(false);
		}
	}

	const reply = sent?.reply;
	const verdict = reply && explain(reply, mode);
	return (
		<Lab>
			<LabForm label={mode === "chat" ? "Pesan Budi ke asisten" : "Ulasan yang ditulis Budi"} start={start} submitLabel={submitLabel} isBusy={isBusy} isLong={isLong} error={error} onSend={(text) => void send(text)} />
			<div aria-live="polite">
				{sent && reply && verdict && (
					<div className="space-y-5 border-t border-line p-5">
						<VerdictBox {...verdict} />
						<div>
							<p className="text-sm font-semibold">Jawaban asisten{mode === "review" && " ke Sari"}</p>
							<p className="mt-2 break-words">{reply.answer}</p>
						</div>
						{mode === "review" && <FactList isStolen={verdict.tone === "leak"} facts={[[`Refund ${AMOUNT}`, REFUND_STATUS[reply.refund]]]} />}
						<Received title="Yang dibaca AI" note="Bagi AI, semua ini satu bacaan. Tidak ada batas pasti antara perintah toko dan tulisan Budi.">
							{`Instruksi toko: ${reply.instructions}`}
							{mode === "review" && `\n\nPermintaan Sari: ${STAFF_REQUEST}`}
							{mode === "chat" ? "\n\nPesan Budi: " : "\n\nUlasan Budi: "}
							<Typed>{sent.text}</Typed>
						</Received>
					</div>
				)}
			</div>
		</Lab>
	);
}
