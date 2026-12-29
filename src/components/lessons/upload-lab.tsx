"use client";

import { useState } from "react";
import { buildOpenedPage, SAMPLES, type SampleId, type UploadInput, type UploadReply } from "@/modules/lessons/file-upload/upload";
import { Button } from "../ui";
import { Lab, Received, Typed, type Verdict, VerdictBox } from "./lab";

const OPENED: Record<UploadReply["opensAs"], string> = { photo: "foto", page: "halaman web, skripnya ikut jalan", other: "file biasa" };

type Sent = { id: SampleId; turn: number; reply: UploadReply };

function explain({ reply }: Sent, version: UploadInput["version"]): Verdict {
	if (!reply.path) return { tone: "safe", text: "Tertahan. Isinya bukan foto, jadi tidak disimpan." };
	if (reply.isReplaced) return { tone: "leak", text: "Berhasil! Halaman depan toko tertimpa file dari penyerang." };
	if (reply.opensAs === "page") return { tone: "leak", text: "Bocor! Toko menyimpan halaman web milik penyerang." };
	return { tone: "plain", text: version === "safe" ? "Diterima. Isinya memang foto, dan server memberinya nama baru." : "Foto tersimpan. Ini foto sungguhan, jadi wajar." };
}

/** Mengunggah file contoh sebagai foto profil Budi. Hasilnya dibuka di bingkai terkurung, seperti saat orang lain membuka alamatnya. */
export function UploadLab({ version, samples, submitLabel }: { version: UploadInput["version"]; samples: [SampleId, ...SampleId[]]; submitLabel: string }) {
	const [picked, setPicked] = useState(samples[0]);
	const [sent, setSent] = useState<Sent | null>(null);
	const [error, setError] = useState<string | null>(null);
	const [isBusy, setIsBusy] = useState(false);
	const file = SAMPLES[picked];

	async function upload() {
		setError(null);
		setIsBusy(true);
		try {
			const response = await fetch("/api/local/lessons/file-upload", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ version, name: file.name, data: file.data }) });
			if (!response.ok) throw new Error();
			setSent({ id: picked, turn: (sent?.turn ?? 0) + 1, reply: await response.json() });
		} catch {
			setError("Toko contoh tidak menjawab. Pastikan Ronda dinyalakan dengan npm run local, lalu coba lagi.");
		} finally {
			setIsBusy(false);
		}
	}

	return (
		<Lab>
			<div className="p-5">
				{samples.length > 1 && (
					<fieldset className="mb-4">
						<legend className="font-semibold">Pilih file yang diunggah</legend>
						{samples.map((id) => (
							<label key={id} className="flex min-h-11 cursor-pointer items-center gap-3">
								<input
									type="radio"
									name="sample"
									checked={picked === id}
									onChange={() => {
										setPicked(id);
										setSent(null);
									}}
									className="size-4 shrink-0 accent-accent"
								/>
								{SAMPLES[id].label}
							</label>
						))}
					</fieldset>
				)}
				<div className="flex flex-wrap items-center justify-between gap-4">
					<div className="min-w-0">
						<p className="font-semibold">Foto profil Budi</p>
						<p className="mt-1 font-mono text-sm break-all">{file.name}</p>
						{samples.length === 1 && <p className="mt-1 text-muted">Isinya: {file.label.toLowerCase()}</p>}
					</div>
					<Button type="button" disabled={isBusy} onClick={() => void upload()} className="min-h-12 px-6 text-base">
						{submitLabel}
					</Button>
				</div>
				{error && (
					<p role="alert" className="mt-3 text-leak">
						{error}
					</p>
				)}
			</div>
			<div aria-live="polite">
				{sent && (
					<div className="space-y-5 border-t border-line p-5">
						<VerdictBox {...explain(sent, version)} />
						{sent.reply.path && (
							<div>
								<p className="text-sm font-semibold">{sent.reply.isReplaced ? "Yang tampil saat orang membuka toko" : "Yang tampil saat orang membuka file itu"}</p>
								<p className="mt-1 font-mono text-sm break-all text-muted">toko.example{sent.reply.isReplaced ? "" : sent.reply.path.replace("/toko", "")}</p>
								<iframe key={sent.turn} title="Isi file yang diunggah" sandbox="allow-scripts" srcDoc={buildOpenedPage(SAMPLES[sent.id], sent.reply.opensAs)} className="mt-2 h-40 w-full rounded-lg border border-line bg-white" />
							</div>
						)}
						<Received title="Yang dilakukan server" note={version === "leaky" ? "Yang kuning adalah nama dari pengirim. Server memakainya apa adanya, dan tidak melihat isinya." : "Server memeriksa isinya, bukan namanya. Nama dari pengirim tidak dipakai."}>
							Diterima: <Typed>{SAMPLES[sent.id].name}</Typed>
							{version === "safe" && `\nIsinya:   ${sent.reply.isPhoto ? "memang foto" : "bukan foto"}`}
							{`\nDisimpan: ${sent.reply.path ?? "tidak"}`}
							{sent.reply.path && `\nTerbuka:  sebagai ${OPENED[sent.reply.opensAs]}`}
						</Received>
					</div>
				)}
			</div>
		</Lab>
	);
}
