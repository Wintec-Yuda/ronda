"use client";

import { useState } from "react";
import { readBody } from "@/modules/lessons/flat-body";
import { BALANCE, MAX_QUANTITY, normalOrder, type OrderReply, PRODUCT, type Version } from "@/modules/lessons/price-tampering/order";
import { FactList, Lab, LabForm, Received, Typed, type Verdict, VerdictBox } from "./lab";

const number = (value: number) => value.toLocaleString("id-ID");
const rupiah = (value: number) => `${value < 0 ? "-" : ""}Rp${number(Math.abs(value))}`;

type Sent = { text: string; reply: OrderReply };

function explain({ reply: { result, quantity, unitPrice, sentPrice, total, balance } }: Sent): Verdict {
	const fairTotal = PRODUCT.price * quantity;
	if (result === "bad_quantity") return { tone: "safe", text: `Tertahan. Jumlahnya harus angka bulat, dari 1 sampai ${MAX_QUANTITY}.` };
	if (result === "low_balance") return { tone: "plain", text: `Saldo Budi tidak cukup untuk membayar ${rupiah(total)}.` };
	if (result === "no_product") return { tone: "plain", text: "Produk itu tidak ada. Toko contoh hanya menjual kopi." };
	if (total < 0) return { tone: "leak", text: `Berhasil! Budi “membeli” ${number(quantity)} kopi, dan saldonya malah naik ${rupiah(balance - BALANCE)}.` };
	if (quantity < 1 || !Number.isInteger(quantity)) return { tone: "leak", text: `Berhasil! Toko menerima pembelian ${number(quantity)} kopi, dan Budi hanya membayar ${rupiah(total)}.` };
	if (unitPrice < PRODUCT.price) return { tone: "leak", text: `Berhasil! Kopi seharga ${rupiah(fairTotal)} dibayar ${rupiah(total)}.` };
	if (unitPrice === PRODUCT.price && sentPrice !== null && sentPrice !== PRODUCT.price) return { tone: "safe", text: `Tertahan. Harga dari pengirim diabaikan, Budi tetap membayar ${rupiah(total)}.` };
	return { tone: "plain", text: `Pembelian berhasil. Budi membayar ${rupiah(total)}, sesuai harganya.` };
}

/** isRaw: pembaca menulis kirimannya sendiri. Kalau tidak, ia hanya mengisi jumlah seperti di formulir biasa. */
export function CartLab({ version, start, submitLabel, isRaw }: { version: Version; start: string; submitLabel: string; isRaw?: boolean }) {
	const [sent, setSent] = useState<Sent | null>(null);
	const [error, setError] = useState<string | null>(null);
	const [isBusy, setIsBusy] = useState(false);

	async function send(typed: string) {
		if (!isRaw && !/^[1-9]\d?$/.test(typed.trim())) return setError("Isi jumlahnya dengan angka, misalnya 2.");
		const text = isRaw ? typed : normalOrder(Number(typed));
		const body = readBody(text);
		if (!body) return setError("Bentuknya belum pas. Cek tanda kutip dan komanya, atau pakai isian contoh.");
		setError(null);
		setIsBusy(true);
		try {
			const response = await fetch("/api/local/lessons/price-tampering", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ version, body }) });
			if (response.status === 422) return setError("Toko tidak mengerti kiriman itu. Isi product dengan tulisan, lalu quantity dan price dengan angka tanpa tanda kutip.");
			if (!response.ok) throw new Error();
			setSent({ text, reply: await response.json() });
		} catch {
			setError("Toko contoh tidak menjawab. Pastikan Ronda dinyalakan dengan npm run local, lalu coba lagi.");
		} finally {
			setIsBusy(false);
		}
	}

	const reply = sent?.reply;
	const verdict = sent && explain(sent);
	return (
		<Lab>
			<div className="flex flex-wrap justify-between gap-x-4 border-b border-line px-5 py-4">
				<p className="font-semibold">{PRODUCT.name}</p>
				<p className="text-muted">{rupiah(PRODUCT.price)} per bungkus</p>
			</div>
			<LabForm label={isRaw ? "Kiriman Budi ke server" : "Jumlah yang dibeli"} start={start} submitLabel={submitLabel} isBusy={isBusy} isLong={isRaw} error={error} onSend={(text) => void send(text)} />
			<div aria-live="polite">
				{sent && reply && verdict && (
					<div className="space-y-5 border-t border-line p-5">
						<VerdictBox {...verdict} />
						<FactList
							isStolen={verdict.tone === "leak"}
							facts={[
								["Saldo Budi sebelumnya", rupiah(BALANCE)],
								["Saldo Budi sekarang", rupiah(reply.balance)],
							]}
						/>
						<Received title="Yang dihitung server" note={version === "leaky" ? "Yang kuning adalah kiriman dari Budi. Server menghitung dengan angka-angka itu." : "Harga diambil dari database toko, dan jumlahnya diperiksa dulu."}>
							Diterima: <Typed>{sent.text}</Typed>
							{`\n\nHarga:    ${rupiah(reply.unitPrice)}, dari ${version === "leaky" && reply.sentPrice !== null ? "kiriman Budi" : "database toko"}`}
							{`\nJumlah:   ${number(reply.quantity)}${reply.result === "bad_quantity" ? ", ditolak" : ""}`}
							{reply.result !== "bad_quantity" && `\nTotal:    ${rupiah(reply.total)}`}
						</Received>
					</div>
				)}
			</div>
		</Lab>
	);
}
