"use client";

import { useState } from "react";
import { BURST, CLAIM_PATH, type ClaimInput, type ClaimState, type LogEntry, SHOES_PRICE, START_BALANCE, VOUCHER_AMOUNT } from "@/modules/lessons/race-condition/claim";
import { Button } from "../ui";
import { FactList, Lab, Received, type Verdict, VerdictBox } from "./lab";

const rupiah = (amount: number) => `${amount < 0 ? "-" : ""}Rp${Math.abs(amount).toLocaleString("id-ID")}`;

type Action = ClaimInput["action"];
type Version = ClaimInput["version"];
const ACTIONS: Record<Action, { title: string; detail: string; count: string; events: Record<LogEntry["event"], string> }> = {
	voucher: { title: `Voucher saldo ${rupiah(VOUCHER_AMOUNT)}`, detail: "Hanya bisa dipakai sekali.", count: "Voucher terpakai", events: { checked: "diperiksa, voucher belum dipakai", accepted: "saldo ditambah", refused: "ditolak, voucher sudah dipakai" } },
	shoes: { title: `Sepatu ${rupiah(SHOES_PRICE)}`, detail: `Saldo Budi ${rupiah(START_BALANCE)}, pas untuk satu.`, count: "Sepatu yang didapat", events: { checked: "diperiksa, saldonya cukup", accepted: "saldo dipotong, sepatu dikirim", refused: "ditolak, saldo tidak cukup" } },
};

function explainBurst(action: Action, version: Version, accepted: number): Verdict {
	if (accepted > 1) return { tone: "leak", text: action === "voucher" ? `Berhasil! Voucher sekali pakai terpakai ${accepted} kali.` : `Berhasil! Uang Budi hanya cukup untuk 1 sepatu, tapi ia mendapat ${accepted}.` };
	if (version === "safe") return { tone: "safe", text: `Tertahan. Dari ${BURST} kiriman, hanya ${accepted} yang diterima.` };
	return { tone: "plain", text: "Kali ini hanya 1 yang lolos, karena kirimannya tidak bertemu. Coba lagi." };
}

/** isBurst: semua kiriman berangkat barengan di putaran baru. Kalau tidak, satu klik satu kiriman di putaran yang sama. */
export function ClaimLab({ version, action, submitLabel, isBurst }: { version: Version; action: Action; submitLabel: string; isBurst?: boolean }) {
	const [visit, setVisit] = useState<string | null>(null);
	const [state, setState] = useState<ClaimState | null>(null);
	const [error, setError] = useState<string | null>(null);
	const [isBusy, setIsBusy] = useState(false);
	const { title, detail, count, events } = ACTIONS[action];

	async function send() {
		const id = isBurst || !visit ? crypto.randomUUID() : visit;
		setError(null);
		setIsBusy(true);
		try {
			const claims = Array.from({ length: isBurst ? BURST : 1 }, (_, index) => fetch(CLAIM_PATH, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ version, action, visit: id, number: index + 1 }) }));
			if ((await Promise.all(claims)).some(({ ok }) => !ok)) throw new Error();
			const response = await fetch(`${CLAIM_PATH}?visit=${id}`);
			if (!response.ok) throw new Error();
			setState(await response.json());
			setVisit(id);
		} catch {
			setError("Toko contoh tidak menjawab. Pastikan Ronda dinyalakan dengan npm run local, lalu coba lagi.");
		} finally {
			setIsBusy(false);
		}
	}

	function restart() {
		setVisit(null);
		setState(null);
	}

	const isRefused = state?.log.at(-1)?.event === "refused";
	const verdict: Verdict | null = state && (isBurst ? explainBurst(action, version, state.accepted) : { tone: "plain", text: isRefused ? "Ditolak. Voucher ini sudah dipakai." : `Voucher diterima. Saldo Budi bertambah ${rupiah(VOUCHER_AMOUNT)}.` });
	return (
		<Lab>
			<div className="flex flex-wrap items-center justify-between gap-4 p-5">
				<div>
					<p className="font-semibold">{title}</p>
					<p className="mt-1 text-muted">{detail}</p>
				</div>
				<Button type="button" disabled={isBusy} onClick={() => void send()} className="min-h-12 px-6 text-base">
					{submitLabel}
				</Button>
				{error && (
					<p role="alert" className="w-full text-leak">
						{error}
					</p>
				)}
			</div>
			<div aria-live="polite">
				{state && verdict && (
					<div className="space-y-5 border-t border-line p-5">
						<VerdictBox {...verdict} />
						<FactList
							isStolen={verdict.tone === "leak"}
							facts={[
								["Saldo Budi sebelumnya", rupiah(START_BALANCE)],
								["Saldo Budi sekarang", rupiah(state.balance)],
								[count, `${state.accepted}${action === "voucher" ? " kali" : ""}`],
							]}
						/>
						<Received title="Yang terjadi di server, dari atas ke bawah" note={version === "leaky" ? "Memeriksa dan mencatat adalah dua langkah terpisah." : "Memeriksa dan mencatat jadi satu langkah, jadi tidak bisa disela."}>
							{state.log.map(({ number, event }, index) => `${isBurst ? `Kiriman ${number}` : `Langkah ${index + 1}`}: ${events[event]}`).join("\n")}
						</Received>
						{!isBurst && (
							<button type="button" onClick={restart} className="min-h-11 text-sm font-medium text-accent underline underline-offset-4">
								Ulangi dari awal
							</button>
						)}
					</div>
				)}
			</div>
		</Lab>
	);
}
