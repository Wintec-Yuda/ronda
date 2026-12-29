"use client";

import { useState } from "react";
import { LEAKY_SQL, SAFE_SQL, type SearchInput, type SearchReply } from "@/modules/lessons/sql-injection/query";
import { Lab, LabForm, Received, Typed, type Verdict, VerdictBox } from "./lab";

type Sent = { text: string; reply: SearchReply };
type Props = { version: SearchInput["version"]; start: string; submitLabel: string; explain: (sent: Sent) => Verdict };

/** Kotak pencarian toko contoh: isi, kirim, lihat hasilnya, lalu lihat perintah yang sampai ke database. */
export function SearchLab({ version, start, submitLabel, explain }: Props) {
	const [sent, setSent] = useState<Sent | null>(null);
	const [state, setState] = useState<"idle" | "busy" | "failed">("idle");

	async function search(text: string) {
		setState("busy");
		try {
			const response = await fetch("/api/local/lessons/sql-injection", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ version, text }) });
			if (!response.ok) throw new Error();
			setSent({ text, reply: await response.json() });
			setState("idle");
		} catch {
			setState("failed");
		}
	}

	return (
		<Lab>
			<LabForm label="Cari produk di toko contoh" start={start} submitLabel={submitLabel} isBusy={state === "busy"} error={state === "failed" ? "Toko contoh tidak menjawab. Pastikan Ronda dinyalakan dengan npm run local, lalu coba lagi." : null} onSend={(text) => void search(text)} />
			<div aria-live="polite">
				{sent && (
					<div className="space-y-5 border-t border-line p-5">
						<VerdictBox {...explain(sent)} />
						{sent.reply.rows.length > 0 && (
							<ul aria-label="Yang keluar" className="divide-y divide-line">
								{sent.reply.rows.map(({ name, price, leak }) => (
									<li key={`${name}${price}`} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 py-2.5">
										<span className="min-w-0 break-all">
											{name}
											{leak && <span className="ml-2 inline-block rounded bg-leak px-2 py-0.5 text-xs font-bold text-bg">{leak === "secret" ? "Rahasia" : "Data pengguna"}</span>}
										</span>
										<span className="break-all text-muted">{leak === "user" ? price : `Rp${Number(price).toLocaleString("id-ID")}`}</span>
									</li>
								))}
							</ul>
						)}
						<Received title="Yang diterima database" note={version === "leaky" ? "Yang kuning adalah isianmu. Ia menempel di tengah perintah." : "Isianmu dikirim terpisah dari perintahnya."}>
							{version === "leaky" ? (
								<>
									{LEAKY_SQL.before}
									<Typed>{sent.text}</Typed>
									{LEAKY_SQL.after}
								</>
							) : (
								<>
									{SAFE_SQL}
									{"\n\n"}? = <Typed>{sent.text}</Typed>
								</>
							)}
						</Received>
					</div>
				)}
			</div>
		</Lab>
	);
}
