"use client";

import { useState } from "react";
import { readBody } from "@/modules/lessons/flat-body";
import { API, buildBody, CHEAP, type Notification, type NotifyReply, type NotifyInput, ORDERS, TARGET } from "@/modules/lessons/payment-webhook/notification";
import { Button } from "../ui";
import { FactList, Lab, LabForm, Received, Typed, type Verdict, VerdictBox } from "./lab";

/** pay: dibayar sungguhan. forge: ditulis sendiri tanpa tanda tangan. alter: notifikasi asli pesanan murah, isinya diubah. */
type Mode = "pay" | "forge" | "alter";
type Sent = Notification & { reply: NotifyReply };

const rupiah = (amount: number) => `Rp${amount.toLocaleString("id-ID")}`;

async function post<T>(path: string, data: unknown): Promise<T> {
	const response = await fetch(`${API}/${path}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(data) });
	if (!response.ok) throw new Error();
	return response.json();
}

function explain({ signature, reply: { result, order, isSigned } }: Sent): Verdict {
	if (result === "bad_signature") return { tone: "safe", text: signature ? "Tertahan. Isinya sudah diubah, jadi tanda tangannya tidak cocok lagi." : "Tertahan. Tidak ada tanda tangan dari layanan pembayaran." };
	if (result === "wrong_amount") return { tone: "safe", text: "Tertahan. Nominalnya tidak sama dengan harga pesanan." };
	if (result === "no_order" || !order) return { tone: "plain", text: "Pesanan itu tidak ada. Coba nomor 41." };
	if (result === "not_paid") return { tone: "plain", text: "Statusnya bukan paid, jadi pesanannya belum lunas." };
	if (isSigned) return { tone: "plain", text: `Pesanan ${order} lunas. Notifikasinya memang dari layanan pembayaran.` };
	return { tone: "leak", text: `Berhasil! Pesanan ${order} seharga ${rupiah(ORDERS[order].amount)} dianggap lunas, padahal tidak pernah dibayar.` };
}

const describeSignature = ({ signature, reply }: Sent, version: NotifyInput["version"]) => `${signature ? `${signature.slice(0, 16)}...` : "tidak ada"}${version === "leaky" ? ", tidak diperiksa" : signature ? (reply.isSigned ? ", cocok" : ", tidak cocok") : ", ditolak"}`;

export function NotifyLab({ version, mode, submitLabel }: { version: NotifyInput["version"]; mode: Mode; submitLabel: string }) {
	const [sent, setSent] = useState<Sent | null>(null);
	const [error, setError] = useState<string | null>(null);
	const [isBusy, setIsBusy] = useState(false);

	async function send(text: string) {
		if (!readBody(text)) return setError("Bentuknya belum pas. Cek tanda kutip dan komanya, atau pakai isian contoh.");
		setError(null);
		setIsBusy(true);
		try {
			const real = mode === "forge" ? null : await post<Notification>("pay", { order: mode === "pay" ? TARGET : CHEAP });
			const notification: Notification = { body: text.trim(), signature: real?.signature ?? null };
			setSent({ ...notification, reply: await post<NotifyReply>("notify", { version, ...notification }) });
		} catch {
			setError("Toko contoh tidak menjawab. Pastikan Ronda dinyalakan dengan npm run local, lalu coba lagi.");
		} finally {
			setIsBusy(false);
		}
	}

	const verdict = sent && explain(sent);
	const { name, amount } = ORDERS[TARGET];
	return (
		<Lab>
			<div className={`flex flex-wrap items-center justify-between gap-4 p-5 ${mode === "pay" ? "" : "border-b border-line"}`}>
				<div>
					<p className="font-semibold">
						Pesanan {TARGET}: {name}
					</p>
					<p className="mt-1 text-muted">{rupiah(amount)}, menunggu pembayaran</p>
				</div>
				{mode === "pay" && (
					<Button type="button" disabled={isBusy} onClick={() => void send(buildBody(TARGET))} className="min-h-12 px-6 text-base">
						{submitLabel}
					</Button>
				)}
				{mode === "pay" && error && (
					<p role="alert" className="w-full text-leak">
						{error}
					</p>
				)}
			</div>
			{mode !== "pay" && <LabForm label="Notifikasi yang dikirim Budi ke toko" start={buildBody(TARGET)} submitLabel={submitLabel} isBusy={isBusy} isLong error={error} onSend={(text) => void send(text)} />}
			<div aria-live="polite">
				{sent && verdict && (
					<div className="space-y-5 border-t border-line p-5">
						<VerdictBox {...verdict} />
						{sent.reply.order && (
							<FactList
								isStolen={verdict.tone === "leak"}
								facts={[
									["Pesanan", `${sent.reply.order}, ${ORDERS[sent.reply.order].name}`],
									["Status sekarang", sent.reply.result === "paid" ? "Lunas, siap dikirim" : "Menunggu pembayaran"],
								]}
							/>
						)}
						<Received title="Yang diterima toko" note={version === "leaky" ? "Toko percaya pada isinya, tanpa bertanya siapa pengirimnya." : "Toko menghitung ulang tanda tangannya dari isi yang datang, dengan kunci yang tidak diketahui Budi."}>
							{"Isi:          "}
							{mode === "pay" ? sent.body : <Typed>{sent.body}</Typed>}
							{`\nTanda tangan: ${describeSignature(sent, version)}`}
						</Received>
					</div>
				)}
			</div>
		</Lab>
	);
}
