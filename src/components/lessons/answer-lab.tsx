"use client";

import { useState } from "react";
import { ADDRESSES, isSecretLine, openPath, type Review, type Version } from "@/modules/lessons/data-exposure/address";
import { Button } from "../ui";
import { Lab, LabForm, type Verdict, VerdictBox } from "./lab";

const OFFLINE = "Toko contoh tidak menjawab. Pastikan Ronda dinyalakan dengan npm run local, lalu coba lagi.";

/** Halaman produk seperti yang dilihat pembeli. Yang tidak ditampilkan sengaja tidak disebut di sini. */
export function ReviewPage() {
	const [reviews, setReviews] = useState<Review[] | null>(null);
	const [error, setError] = useState<string | null>(null);

	async function show() {
		setError(null);
		try {
			const response = await fetch(openPath("leaky", ADDRESSES.reviews));
			if (!response.ok) throw new Error();
			setReviews(await response.json());
		} catch {
			setError(OFFLINE);
		}
	}

	return (
		<Lab>
			<div className="flex flex-wrap items-center justify-between gap-4 p-5">
				<div>
					<p className="font-semibold">Kopi Nusantara</p>
					<p className="mt-1 text-muted">Halaman produk di toko contoh</p>
				</div>
				<Button type="button" onClick={() => void show()} className="min-h-12 px-6 text-base">
					Lihat ulasan
				</Button>
				{error && (
					<p role="alert" className="w-full text-leak">
						{error}
					</p>
				)}
			</div>
			<div aria-live="polite">
				{reviews && (
					<div className="border-t border-line p-5">
						<p className="text-sm font-semibold">Yang tampil di layar</p>
						<ul className="divide-y divide-line">
							{reviews.map(({ name, stars, text }) => (
								<li key={name} className="py-3">
									<p className="font-semibold">
										{name} <span className="font-normal text-muted">memberi {stars} dari 5</span>
									</p>
									<p className="mt-1">{text}</p>
								</li>
							))}
						</ul>
					</div>
				)}
			</div>
		</Lab>
	);
}

type Sent = { address: string; status: number; body: string };

function explain({ address, status, body }: Sent, version: Version): Verdict {
	const isEnv = body.includes("DATABASE_PASSWORD");
	if (body.split("\n").some(isSecretLine)) return { tone: "leak", text: isEnv ? "Bocor! Password database dan kunci pembayaran terbuka untuk siapa pun." : status === 500 ? "Bocor! Pesan error-nya menceritakan isi dalam toko." : "Bocor! Email, nomor HP, alamat, dan password teracak pembeli ikut terkirim." };
	if (status === 200) return body === "[]" ? { tone: "plain", text: "Produk itu belum punya ulasan. Coba produk nomor 1." } : { tone: "safe", text: "Tertahan. Yang dikirim hanya yang memang tampil di layar." };
	if (version === "safe" && address.trim() === ADDRESSES.env) return { tone: "safe", text: "Tertahan. File itu tidak bisa dibuka dari luar." };
	if (version === "safe" && status === 400) return { tone: "safe", text: "Tertahan. Pesannya cukup untuk pembeli, tanpa isi dalam toko." };
	return { tone: "plain", text: "Tidak ada halaman di alamat itu. Coba isian contoh." };
}

/** Membuka alamat toko langsung, tanpa lewat halamannya. Jawabannya ditampilkan apa adanya. */
export function AnswerLab({ version, start, submitLabel }: { version: Version; start: string; submitLabel: string }) {
	const [sent, setSent] = useState<Sent | null>(null);
	const [error, setError] = useState<string | null>(null);
	const [isBusy, setIsBusy] = useState(false);

	async function open(address: string) {
		setError(null);
		setIsBusy(true);
		try {
			const response = await fetch(openPath(version, address));
			if (response.headers.get("content-type")?.includes("problem")) throw new Error();
			setSent({ address, status: response.status, body: (await response.text()).trim() });
		} catch {
			setError(OFFLINE);
		} finally {
			setIsBusy(false);
		}
	}

	return (
		<Lab>
			<LabForm label="Alamat yang dibuka di toko.example" start={start} submitLabel={submitLabel} isBusy={isBusy} error={error} onSend={(address) => void open(address)} />
			<div aria-live="polite">
				{sent && (
					<div className="space-y-5 border-t border-line p-5">
						<VerdictBox {...explain(sent, version)} />
						<div>
							<p className="text-sm font-semibold">Jawaban asli dari server</p>
							<pre className="mt-2 rounded-lg bg-code p-4 font-mono text-sm leading-relaxed break-words whitespace-pre-wrap">
								{sent.body.split("\n").map((line, index) => (
									<span key={index} className={`block ${isSecretLine(line) ? "bg-leak-soft font-semibold text-leak" : ""}`}>
										{line}
									</span>
								))}
							</pre>
							<p className="mt-2 text-sm text-muted">{version === "leaky" ? "Yang merah tidak pernah tampil di layar toko, tapi sampai ke siapa pun yang membuka alamat ini." : "Server memilih dulu apa yang boleh keluar."}</p>
							<a href={openPath(version, sent.address)} target="_blank" rel="noreferrer" className="mt-1 inline-flex min-h-11 items-center text-sm font-medium text-accent underline underline-offset-4">
								Buka jawaban ini di tab baru
							</a>
						</div>
					</div>
				)}
			</div>
		</Lab>
	);
}
