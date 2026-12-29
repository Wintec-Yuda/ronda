"use client";

import { useState } from "react";
import { type FlatBody, readBody } from "@/modules/lessons/flat-body";
import { isEditable, PROFILE, type ProfileInput, type ProfileKey, type ProfileReply } from "@/modules/lessons/mass-assignment/profile";
import { Lab, LabForm, Received, Typed, type Verdict, VerdictBox } from "./lab";

const LABELS: Record<ProfileKey, string> = { name: "Nama", address: "Alamat", role: "Peran", balance: "Saldo" };
const KEYS = Object.keys(PROFILE) as ProfileKey[];
const show = (key: ProfileKey, value: FlatBody[string]) => (key === "balance" && typeof value === "number" ? `Rp${value.toLocaleString("id-ID")}` : String(value));

type Sent = { text: string; reply: ProfileReply };

function explain({ reply: { profile, ignored } }: Sent): Verdict {
	if (profile.role !== PROFILE.role) return { tone: "leak", text: profile.role === "admin" ? "Bocor! Budi mengangkat dirinya sendiri menjadi admin." : `Bocor! Budi mengganti perannya sendiri menjadi “${profile.role}”.` };
	if (profile.balance !== PROFILE.balance) return { tone: "leak", text: `Bocor! Budi mengubah saldonya sendiri menjadi ${show("balance", profile.balance)}.` };
	if (ignored.length > 0) return { tone: "safe", text: `Tertahan. Kolom ${ignored.join(", ")} diabaikan, karena tidak boleh diubah.` };
	return { tone: "plain", text: "Profil tersimpan. Yang berubah hanya yang memang boleh diubah." };
}

/** isRaw: pembaca menulis kirimannya sendiri. Kalau tidak, ia hanya mengisi alamat seperti di formulir biasa. */
export function ProfileLab({ version, start, submitLabel, isRaw }: { version: ProfileInput["version"]; start: string; submitLabel: string; isRaw?: boolean }) {
	const [sent, setSent] = useState<Sent | null>(null);
	const [error, setError] = useState<string | null>(null);
	const [isBusy, setIsBusy] = useState(false);

	async function send(typed: string) {
		const text = isRaw ? typed : `{ "address": ${JSON.stringify(typed)} }`;
		const body = readBody(text);
		if (!body) return setError("Bentuknya belum pas. Cek tanda kutip dan komanya, atau pakai isian contoh.");
		setError(null);
		setIsBusy(true);
		try {
			const response = await fetch("/api/local/lessons/mass-assignment", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ version, body }) });
			if (response.status === 422) return setError("Toko menolak isian itu. Nama dan alamat harus berupa tulisan.");
			if (!response.ok) throw new Error();
			setSent({ text, reply: await response.json() });
		} catch {
			setError("Toko contoh tidak menjawab. Pastikan Ronda dinyalakan dengan npm run local, lalu coba lagi.");
		} finally {
			setIsBusy(false);
		}
	}

	const reply = sent?.reply;
	return (
		<Lab>
			<LabForm label={isRaw ? "Kiriman Budi ke server" : "Alamat baru Budi"} start={start} submitLabel={submitLabel} isBusy={isBusy} isLong={isRaw} error={error} onSend={(text) => void send(text)} />
			<div aria-live="polite">
				{sent && reply && (
					<div className="space-y-5 border-t border-line p-5">
						<VerdictBox {...explain(sent)} />
						<div>
							<p className="text-sm font-semibold">Profil Budi sekarang</p>
							<dl className="divide-y divide-line">
								{KEYS.map((key) => {
									const isChanged = reply.profile[key] !== PROFILE[key];
									return (
										<div key={key} className={`flex flex-wrap justify-between gap-x-4 py-2.5 ${isChanged && !isEditable(key) ? "text-leak" : ""}`}>
											<dt className={isChanged && !isEditable(key) ? "" : "text-muted"}>
												{LABELS[key]} <span className="font-mono text-sm">({key})</span>
											</dt>
											<dd className="font-medium break-all">
												{isChanged && <span className="font-normal opacity-75">{show(key, PROFILE[key])} menjadi </span>}
												{show(key, reply.profile[key])}
											</dd>
										</div>
									);
								})}
							</dl>
						</div>
						<Received title="Yang diterima dan disimpan server" note={version === "leaky" ? "Apa pun yang dikirim ikut disimpan, tanpa dipilih." : "Server punya daftar kolom yang boleh diubah: name dan address. Selain itu dibuang."}>
							Diterima: <Typed>{sent.text}</Typed>
							{`\n\nDisimpan: ${reply.saved.join(", ") || "tidak ada"}`}
							{reply.ignored.length > 0 && `\nDibuang:  ${reply.ignored.join(", ")}`}
						</Received>
					</div>
				)}
			</div>
		</Lab>
	);
}
