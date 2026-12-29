"use client";

import { useState } from "react";
import { GUESS, KNOWN_CODES, MAX_AGE_MINUTES, type ResetReply, type Ticket, type Version } from "@/modules/lessons/password-reset/reset";
import { FactList, Lab, LabForm, Received, Typed, type Verdict, VerdictBox } from "./lab";

/** own: link milik Budi sendiri. guess: menebak kode Sari. old: link lama Sari yang tertinggal. */
type Mode = "own" | "guess" | "old";
type Sent = { code: string; reply: ResetReply };

function explain({ result, ticket }: ResetReply): Verdict {
	if (result === "unknown") return { tone: "safe", text: "Tertahan. Tidak ada link dengan kode itu." };
	if (result === "used") return { tone: "safe", text: "Tertahan. Link ini sudah pernah dipakai." };
	if (result === "expired") return { tone: "safe", text: `Tertahan. Link hanya berlaku ${MAX_AGE_MINUTES} menit.` };
	if (ticket?.owner === "Budi") return { tone: "plain", text: "Berhasil. Budi mengganti password akunnya sendiri." };
	return { tone: "leak", text: "Berhasil! Budi mengganti password akun Sari, dan sekarang bisa masuk sebagai Sari." };
}

const describeAge = ({ ageMinutes }: Ticket) => (ageMinutes >= 24 * 60 ? "kemarin" : `${ageMinutes} menit lalu`);

function describeTicket(ticket: Ticket, version: Version): string {
	const unchecked = version === "leaky" ? ", tidak diperiksa" : "";
	return `\nMilik:   ${ticket.owner}\nDibuat:  ${describeAge(ticket)}${unchecked}\nDipakai: ${ticket.isUsed ? "sudah" : "belum"}${unchecked}`;
}

export function ResetLab({ version, mode, submitLabel }: { version: Version; mode: Mode; submitLabel: string }) {
	const [sent, setSent] = useState<Sent | null>(null);
	const [error, setError] = useState<string | null>(null);
	const [isBusy, setIsBusy] = useState(false);
	const codes = KNOWN_CODES[version];

	async function send(typed: string) {
		const code = typed.trim();
		if (!code) return setError("Isi kodenya dulu.");
		setError(null);
		setIsBusy(true);
		try {
			const response = await fetch("/api/local/lessons/password-reset", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ version, code }) });
			if (!response.ok) throw new Error();
			setSent({ code, reply: await response.json() });
		} catch {
			setError("Toko contoh tidak menjawab. Pastikan Ronda dinyalakan dengan npm run local, lalu coba lagi.");
		} finally {
			setIsBusy(false);
		}
	}

	const verdict = sent && explain(sent.reply);
	const ticket = sent?.reply.ticket;
	const isChanged = sent?.reply.result === "changed";
	return (
		<Lab>
			<div className="space-y-2 border-b border-line p-5">
				<p className="font-semibold">{mode === "old" ? "Riwayat browser di komputer bersama" : "Email untuk Budi"}</p>
				<p className="text-muted">{mode === "old" ? "Link reset milik Sari, dibuka dan dipakai kemarin:" : "Buka link ini untuk membuat password baru:"}</p>
				<p className="font-mono text-sm break-all">
					https://toko.test/reset?code=<strong className="text-accent">{mode === "old" ? codes.old : codes.own}</strong>
				</p>
			</div>
			<LabForm label="Kode di link yang dibuka Budi" start={mode === "guess" ? GUESS : codes[mode]} submitLabel={submitLabel} isBusy={isBusy} isLong={version === "safe"} error={error} onSend={(text) => void send(text)} />
			<div aria-live="polite">
				{sent && verdict && (
					<div className="space-y-5 border-t border-line p-5">
						<VerdictBox {...verdict} />
						{ticket && (
							<FactList
								isStolen={verdict.tone === "leak"}
								facts={[
									["Akun", ticket.owner],
									["Password", isChanged ? "Diganti oleh Budi" : "Tidak berubah"],
								]}
							/>
						)}
						<Received title="Yang dilihat toko" note={version === "leaky" ? "Asal kodenya ada di daftar, passwordnya boleh diganti." : `Kodenya acak, hanya sekali pakai, dan berlaku ${MAX_AGE_MINUTES} menit.`}>
							{"Kode:    "}
							<Typed>{sent.code}</Typed>
							{ticket ? describeTicket(ticket, version) : "\nMilik:   tidak ada"}
						</Received>
					</div>
				)}
			</div>
		</Lab>
	);
}
