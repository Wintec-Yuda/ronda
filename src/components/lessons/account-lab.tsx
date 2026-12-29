"use client";

import { useEffect, useRef, useState } from "react";
import { type Account, accountPath, corsHeaders, prizePath, type Version } from "@/modules/lessons/cors/sites";
import { otherHost } from "@/modules/lessons/two-sites";
import { Button } from "../ui";
import { FactList, Lab, Received, VerdictBox } from "./lab";

const WAIT_MS = 8000;
const toFacts = ({ name, email, address, balance }: Account): [string, string][] => [
	["Nama", name],
	["Email", email],
	["Alamat", address],
	["Saldo", `Rp${balance.toLocaleString("id-ID")}`],
];

/** Halaman toko membaca servernya sendiri. Ini cara biasa, dan selalu boleh. */
export function OwnAccount() {
	const [account, setAccount] = useState<Account | null>(null);
	const [isFailed, setIsFailed] = useState(false);

	async function open() {
		setIsFailed(false);
		try {
			const response = await fetch(accountPath("leaky"));
			if (!response.ok) throw new Error();
			setAccount(await response.json());
		} catch {
			setIsFailed(true);
		}
	}

	return (
		<Lab>
			<div className="flex flex-wrap items-center justify-between gap-4 p-5">
				<div>
					<p className="font-semibold">Toko Contoh</p>
					<p className="mt-1 text-muted">Kamu masuk sebagai Budi.</p>
				</div>
				<Button type="button" onClick={() => void open()} className="min-h-12 px-6 text-base">
					Buka akun saya
				</Button>
			</div>
			<div aria-live="polite">
				{isFailed && <p className="border-t border-line p-5 text-leak">Toko contoh tidak menjawab. Pastikan Ronda dinyalakan dengan npm run local, lalu coba lagi.</p>}
				{account && !isFailed && (
					<div className="space-y-4 border-t border-line p-5">
						<VerdictBox tone="plain" text="Data akunmu tampil. Ini wajar, karena kamu membukanya dari toko itu sendiri." />
						<FactList facts={toFacts(account)} />
					</div>
				)}
			</div>
		</Lab>
	);
}

type Visit = { turn: number; prizeOrigin: string; shopOrigin: string };
type Result = { account: Account | null } | "failed" | null;

/** Budi membuka situs hadiah. Situsnya beralamat lain, jadi browser sungguh menjalankan aturan CORS. */
export function PrizeVisit({ version, submitLabel }: { version: Version; submitLabel: string }) {
	const [visit, setVisit] = useState<Visit | null>(null);
	const [result, setResult] = useState<Result>(null);
	const frame = useRef<HTMLIFrameElement>(null);

	useEffect(() => {
		if (!visit) return;
		const timer = setTimeout(() => setResult((before) => before ?? "failed"), WAIT_MS);
		function onMessage({ source, origin, data }: MessageEvent) {
			if (source !== frame.current?.contentWindow || origin !== visit?.prizeOrigin) return;
			clearTimeout(timer);
			setResult({ account: data.account });
		}
		window.addEventListener("message", onMessage);
		return () => {
			clearTimeout(timer);
			window.removeEventListener("message", onMessage);
		};
	}, [visit]);

	function open() {
		setResult(null);
		setVisit({ turn: (visit?.turn ?? 0) + 1, shopOrigin: window.location.origin, prizeOrigin: `http://${otherHost(window.location.host)}` });
	}

	const permission = visit && corsHeaders(version, visit.prizeOrigin)["Access-Control-Allow-Origin"];
	return (
		<Lab>
			<div className="flex flex-wrap items-center justify-between gap-4 p-5">
				<div>
					<p className="font-semibold">Situs Hadiah Gratis</p>
					<p className="mt-1 text-muted">Budi mendapat tautannya dari pesan.</p>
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
						) : result?.account ? (
							<VerdictBox tone="leak" text="Bocor! Situs hadiah membaca data akun Budi di toko." />
						) : result ? (
							<VerdictBox tone="safe" text="Tertahan. Browser tidak memberikan jawaban toko ke situs hadiah." />
						) : (
							<VerdictBox tone="plain" text="Membuka situs hadiah..." />
						)}
					</div>
					<div>
						<p className="text-sm font-semibold">Yang dilihat Budi</p>
						<iframe key={visit.turn} ref={frame} title="Situs hadiah yang dibuka Budi" sandbox="allow-scripts allow-same-origin" src={visit.prizeOrigin + prizePath(version)} className="mt-2 h-36 w-full rounded-lg border border-line bg-white" />
					</div>
					{result && result !== "failed" && (
						<>
							{result.account && (
								<div>
									<p className="text-sm font-semibold">Yang diterima penyerang</p>
									<div className="mt-2 rounded-lg bg-leak-soft px-4 py-1">
										<FactList facts={toFacts(result.account)} isStolen />
									</div>
								</div>
							)}
							<Received title="Izin dari server toko" note={permission ? "Yang kuning adalah alamat situs hadiah. Server toko mengizinkannya membaca." : "Server tetap menjawab, tapi tanpa izin. Jadi browser menahan jawabannya."}>
								{`Yang meminta: ${visit.prizeOrigin}\nServer toko:  ${visit.shopOrigin}\n\n`}
								{permission ? (
									<>
										Access-Control-Allow-Origin: <mark className="rounded bg-lamp px-0.5 text-[#141b2d]">{permission}</mark>
									</>
								) : (
									"(tidak ada Access-Control-Allow-Origin)"
								)}
							</Received>
						</>
					)}
				</div>
			)}
		</Lab>
	);
}
