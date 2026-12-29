"use client";

import { useEffect, useState } from "react";
import { prizePath, START_BALANCE, TRANSFER_PATH, type TransferState, type Version } from "@/modules/lessons/csrf/transfer";
import { otherHost } from "@/modules/lessons/two-sites";
import { Button } from "../ui";
import { FactList, Lab, LabForm, Received, Typed, VerdictBox } from "./lab";

const rupiah = (amount: number) => `Rp${amount.toLocaleString("id-ID")}`;

function TransferResult({ state: { balance, last }, version }: { state: TransferState; version: Version }) {
	if (!last) return null;
	const isOther = last.origin !== last.ownOrigin;
	return (
		<>
			<FactList
				isStolen={isOther && last.isAccepted}
				facts={[
					["Saldo Budi sebelumnya", rupiah(START_BALANCE)],
					["Saldo Budi sekarang", rupiah(balance)],
				]}
			/>
			<Received title="Yang diterima server toko" note={version === "leaky" ? "Asalnya tertulis di kiriman, tapi server tidak pernah melihatnya." : "Server mencocokkan asalnya dengan alamatnya sendiri, dan hanya menerima yang sama."}>
				{`Perintah: kirim ${rupiah(last.amount)} ke ${last.to}\nAsal:     `}
				<Typed>{last.origin}</Typed>
				{version === "safe" && `\nHarusnya: ${last.ownOrigin}`}
				{`\n\nJawaban:  ${last.isAccepted ? "200 terkirim" : "403 ditolak"}`}
			</Received>
		</>
	);
}

/** Budi mengirim saldo sendiri, dari halaman toko. */
export function OwnTransfer({ version }: { version: Version }) {
	const [state, setState] = useState<TransferState | null>(null);
	const [error, setError] = useState<string | null>(null);
	const [isBusy, setIsBusy] = useState(false);

	async function send(amount: string) {
		if (!/^\d+$/.test(amount.trim()) || Number(amount) < 1 || Number(amount) > START_BALANCE) return setError(`Isi angka saja, paling banyak ${START_BALANCE}.`);
		setError(null);
		setIsBusy(true);
		try {
			const response = await fetch(TRANSFER_PATH, { method: "POST", body: new URLSearchParams({ version, visit: crypto.randomUUID(), to: "Ani", amount: amount.trim() }) });
			if (!response.ok) throw new Error();
			setState(await response.json());
		} catch {
			setError("Toko contoh tidak menjawab. Pastikan Ronda dinyalakan dengan npm run local, lalu coba lagi.");
		} finally {
			setIsBusy(false);
		}
	}

	return (
		<Lab>
			<LabForm label="Kirim saldo Budi ke Ani, dalam rupiah" start="10000" submitLabel="Kirim" isBusy={isBusy} error={error} onSend={(amount) => void send(amount)} />
			<div aria-live="polite">
				{state?.last && (
					<div className="space-y-5 border-t border-line p-5">
						<VerdictBox tone="plain" text={`${rupiah(state.last.amount)} terkirim ke Ani. Budi sendiri yang menekan tombolnya.`} />
						<TransferResult state={state} version={version} />
					</div>
				)}
			</div>
		</Lab>
	);
}

const CHECK_MS = 300;
const MAX_CHECKS = 25;

/** Budi hanya membuka situs hadiah. Situs itu mengirim formulir tersembunyi ke toko, lewat browser Budi. */
export function PrizeTransfer({ version, submitLabel }: { version: Version; submitLabel: string }) {
	const [visit, setVisit] = useState<{ id: string; prizeOrigin: string } | null>(null);
	const [result, setResult] = useState<TransferState | "failed" | null>(null);

	// Situs hadiah tidak bisa membaca jawaban toko. Jadi halaman ini bertanya ke toko, sampai kirimannya tercatat.
	useEffect(() => {
		if (!visit) return;
		let checks = 0;
		let isChecking = false;
		const timer = setInterval(async () => {
			if (isChecking) return;
			isChecking = true;
			const state: TransferState | null = await fetch(`${TRANSFER_PATH}?visit=${visit.id}`)
				.then((response) => (response.ok ? response.json() : null))
				.catch(() => null);
			isChecking = false;
			if (isStopped) return;
			if (state?.last) stop(state);
			else if (++checks >= MAX_CHECKS) stop("failed");
		}, CHECK_MS);
		let isStopped = false;
		function stop(next: TransferState | "failed") {
			clearInterval(timer);
			setResult(next);
		}
		return () => {
			isStopped = true;
			clearInterval(timer);
		};
	}, [visit]);

	function open() {
		setResult(null);
		setVisit({ id: crypto.randomUUID(), prizeOrigin: `http://${otherHost(window.location.host)}` });
	}

	const last = result && result !== "failed" ? result.last : null;
	return (
		<Lab>
			<div className="flex flex-wrap items-center justify-between gap-4 p-5">
				<div>
					<p className="font-semibold">Situs Hadiah Gratis</p>
					<p className="mt-1 text-muted">Budi masih masuk di toko, lalu membuka situs ini.</p>
				</div>
				<Button type="button" onClick={open} className="min-h-12 px-6 text-base">
					{submitLabel}
				</Button>
			</div>
			{visit && (
				<div className="space-y-5 border-t border-line p-5">
					<div aria-live="polite">
						{result === "failed" ? (
							<VerdictBox tone="plain" text="Situs hadiahnya tidak terbuka. Pastikan Ronda masih menyala, lalu coba lagi." />
						) : !last ? (
							<VerdictBox tone="plain" text="Membuka situs hadiah..." />
						) : last.isAccepted ? (
							<VerdictBox tone="leak" text={`Berhasil! ${rupiah(last.amount)} pindah ke penyerang. Budi cuma membuka halaman.`} />
						) : (
							<VerdictBox tone="safe" text="Tertahan. Server menolak, karena perintahnya datang dari situs lain." />
						)}
					</div>
					<div>
						<p className="text-sm font-semibold">Yang dilihat Budi</p>
						<iframe key={visit.id} title="Situs hadiah yang dibuka Budi" sandbox="allow-scripts allow-same-origin allow-forms" src={visit.prizeOrigin + prizePath(version, visit.id)} className="mt-2 h-36 w-full rounded-lg border border-line bg-white" />
					</div>
					{result && result !== "failed" && <TransferResult state={result} version={version} />}
				</div>
			)}
		</Lab>
	);
}
