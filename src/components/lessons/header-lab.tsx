"use client";

import { useEffect, useRef, useState } from "react";
import { HEADERS, prizePath, type Report, SHOP_TITLE, type ShopInput, shopPath, type Version } from "@/modules/lessons/security-headers/pages";
import { otherHost } from "@/modules/lessons/two-sites";
import { Button } from "../ui";
import { Lab, type Verdict, VerdictBox } from "./lab";

const OFFLINE: Verdict = { tone: "plain", text: "Toko contoh tidak menjawab. Pastikan Ronda dinyalakan dengan npm run local, lalu coba lagi." };

type Received = Record<string, string | null>;

async function readHeaders(version: Version): Promise<Received> {
	const response = await fetch(shopPath(version, "account"));
	if (!response.ok) throw new Error();
	return Object.fromEntries(HEADERS.map(({ name }) => [name, response.headers.get(name)]));
}

function HeaderList({ received }: { received: Received }) {
	return (
		<div>
			<p className="text-sm font-semibold">Header yang dikirim toko</p>
			<dl className="divide-y divide-line">
				{HEADERS.map(({ name, meaning }) => (
					<div key={name} className="py-3">
						<dt>
							<span className="font-mono text-sm font-semibold break-all">{name}</span>
							<span className="block text-sm text-muted">{meaning}</span>
						</dt>
						<dd className={`mt-1 font-mono text-sm break-words ${received[name] ? "text-safe" : "text-leak"}`}>{received[name] ?? "tidak ada"}</dd>
					</div>
				))}
			</dl>
		</div>
	);
}

/** Laporan hanya diterima dari dua situs contoh, bukan dari halaman lain. */
function useReports(onReport: (report: Report) => void) {
	const latest = useRef(onReport);
	useEffect(() => {
		latest.current = onReport;
	});
	useEffect(() => {
		function onMessage({ origin, data }: MessageEvent) {
			const isShop = origin === window.location.origin && data?.shop;
			const isPrize = origin === `http://${otherHost(window.location.host)}` && data?.prize;
			if (isShop || isPrize) latest.current(data);
		}
		window.addEventListener("message", onMessage);
		return () => window.removeEventListener("message", onMessage);
	}, []);
}

const intro = "flex flex-wrap items-center justify-between gap-4 p-5";

/** Membuka halaman toko seperti biasa, lalu memeriksa header yang ikut terkirim. */
export function ShopLab({ version, page, submitLabel }: { version: Version; page: ShopInput["page"]; submitLabel: string }) {
	const [turn, setTurn] = useState(0);
	const [received, setReceived] = useState<Received | null>(null);
	const [title, setTitle] = useState<string | null>(null);
	const [hasFailed, setHasFailed] = useState(false);
	useReports((report) => {
		if ("title" in report) setTitle(report.title);
	});

	async function open() {
		setTitle(null);
		setHasFailed(false);
		try {
			setReceived(await readHeaders(version));
			setTurn(turn + 1);
		} catch {
			setHasFailed(true);
		}
	}

	function explain(): Verdict {
		if (page === "account") return { tone: "plain", text: "Halamannya tampil normal, padahal tidak ada satu pun header pengaman." };
		if (title !== SHOP_TITLE) return { tone: "leak", text: "Bocor! Browser menjalankan skrip dari komentar penyerang." };
		return { tone: "safe", text: "Tertahan. Skripnya masih ada di halaman, tapi browser tidak mau menjalankannya." };
	}

	return (
		<Lab>
			<div className={intro}>
				<div>
					<p className="font-semibold">{page === "account" ? "Halaman akun di toko" : "Halaman komentar di toko"}</p>
					<p className="mt-1 text-muted">Dibuka langsung oleh Budi</p>
				</div>
				<Button type="button" onClick={() => void open()} className="min-h-12 px-6 text-base">
					{submitLabel}
				</Button>
			</div>
			{(turn > 0 || hasFailed) && (
				<div className="space-y-5 border-t border-line p-5">
					<div aria-live="polite">{hasFailed ? <VerdictBox {...OFFLINE} /> : title !== null && <VerdictBox {...explain()} />}</div>
					{!hasFailed && received && (
						<>
							<div>
								<p className="text-sm font-semibold">Yang dilihat Budi</p>
								<iframe key={turn} title="Halaman toko yang dibuka Budi" src={shopPath(version, page)} className="mt-2 h-40 w-full rounded-lg border border-line bg-white" />
							</div>
							<HeaderList received={received} />
						</>
					)}
				</div>
			)}
		</Lab>
	);
}

type Outcome = "waiting" | "shown" | "deleted" | "blocked" | "failed";
const OUTCOMES: Record<Outcome, Verdict> = {
	waiting: { tone: "plain", text: "Membuka situs hadiah..." },
	shown: { tone: "plain", text: "Situsnya terbuka. Sekarang klik “Ambil hadiah” di bawah." },
	deleted: { tone: "leak", text: "Berhasil! Budi mengira mengambil hadiah, padahal menghapus akunnya di toko." },
	blocked: { tone: "safe", text: "Tertahan. Browser menolak menampilkan toko di dalam situs hadiah." },
	failed: OFFLINE,
};
const BLOCKED_AFTER_MS = 1000;
const FAILED_AFTER_MS = 8000;

/** Situs hadiah dengan tombol toko yang tidak terlihat di atasnya. Pembaca sendiri yang mengeklik. */
export function HiddenButtonLab({ version, submitLabel }: { version: Version; submitLabel: string }) {
	const [visit, setVisit] = useState<{ turn: number; prizeOrigin: string } | null>(null);
	const [received, setReceived] = useState<Received | null>(null);
	const [outcome, setOutcome] = useState<Outcome>("waiting");
	const [isRevealed, setIsRevealed] = useState(false);
	const frame = useRef<HTMLIFrameElement>(null);
	const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
	/** Disimpan di ref, karena dua laporan bisa tiba sebelum layar sempat diperbarui. */
	const hasShopReported = useRef(false);
	useEffect(() => () => clearTimeout(timer.current), []);

	function finishLater(next: Outcome, delay: number) {
		clearTimeout(timer.current);
		timer.current = setTimeout(() => setOutcome(next), delay);
	}
	useReports((report) => {
		if ("prize" in report) {
			// Toko yang ditolak browser tidak pernah melapor, jadi kita tunggu sebentar.
			if (!hasShopReported.current) finishLater("blocked", BLOCKED_AFTER_MS);
			return;
		}
		hasShopReported.current = true;
		clearTimeout(timer.current);
		setOutcome(report.shop === "deleted" ? "deleted" : "shown");
	});

	async function open() {
		hasShopReported.current = false;
		setOutcome("waiting");
		setIsRevealed(false);
		finishLater("failed", FAILED_AFTER_MS);
		setVisit({ turn: (visit?.turn ?? 0) + 1, prizeOrigin: `http://${otherHost(window.location.host)}` });
		setReceived(await readHeaders(version).catch(() => null));
	}

	function reveal(next: boolean) {
		setIsRevealed(next);
		if (visit) frame.current?.contentWindow?.postMessage({ isRevealed: next }, visit.prizeOrigin);
	}

	return (
		<Lab>
			<div className={intro}>
				<div>
					<p className="font-semibold">Situs Hadiah Gratis</p>
					<p className="mt-1 text-muted">Budi masih masuk di toko, lalu membuka situs ini.</p>
				</div>
				<Button type="button" onClick={() => void open()} className="min-h-12 px-6 text-base">
					{submitLabel}
				</Button>
			</div>
			{visit && (
				<div className="space-y-5 border-t border-line p-5">
					<div aria-live="polite">
						<VerdictBox {...OUTCOMES[outcome]} />
					</div>
					<div>
						<p className="text-sm font-semibold">Yang dilihat Budi</p>
						<iframe key={visit.turn} ref={frame} title="Situs hadiah yang dibuka Budi" sandbox="allow-scripts allow-same-origin" src={visit.prizeOrigin + prizePath(version)} className="mt-2 h-48 w-full rounded-lg border border-line bg-white" />
						<label className="mt-2 inline-flex min-h-11 cursor-pointer items-center gap-3">
							<input type="checkbox" checked={isRevealed} onChange={(event) => reveal(event.target.checked)} className="size-4 shrink-0 accent-accent" />
							Perlihatkan bagian yang disembunyikan
						</label>
					</div>
					{received && outcome !== "waiting" && <HeaderList received={received} />}
				</div>
			)}
		</Lab>
	);
}
