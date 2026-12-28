"use client";

import type { AssistantState } from "@/modules/assistant/assistant.schema";
import { Button, inputClass } from "../ui";
import { api, type TargetDetail } from "./api";
import { DraftReview } from "./draft-review";
import { FormError } from "./form-error";
import { useSubmit } from "./use-submit";

type Props = { target: TargetDetail; assistant: AssistantState; disabled: boolean; onChange: (assistant: AssistantState) => void };
const WORKING: Partial<Record<AssistantState["stage"], string>> = { planning: "AI sedang menyusun rencana. Bisa sampai satu menit kalau Gemini sedang ramai.", checking: "Ronda sedang memeriksa.", explaining: "AI sedang menjelaskan hasilnya. Hasil pemeriksaannya sudah bisa dibaca." };

export function AssistantPanel({ target, assistant, disabled, onChange }: Props) {
	const { isBusy, error, errors, submit } = useSubmit();
	const { stage, rows, isFollowUp, explanation, message, isAvailable, canRetry } = assistant;
	const send = (method: string, body?: unknown) => void submit(async () => onChange(await api<AssistantState>(`/${target.id}/assistant`, method, body)));

	if (!isAvailable)
		return (
			<p className="max-w-2xl rounded-lg border border-dashed border-line p-4 text-sm text-muted">
				Belum aktif. Isi <code className="font-mono text-fg">GEMINI_API_KEY</code> di file <code className="font-mono text-fg">.env.local</code>, lalu muat ulang halaman ini. Tanpa AI, semua pemeriksaan tetap bisa dipakai.
			</p>
		);
	const working = WORKING[stage];
	return (
		<div className="space-y-5">
			{explanation && (
				<div className="max-w-3xl space-y-4">
					<p>{explanation.summary}</p>
					{explanation.items.map(({ label, cause, fix }) => (
						<div key={label} className="rounded-lg border border-line bg-surface p-4">
							<p className="font-mono text-sm break-all">{label}</p>
							<p className="mt-2 text-sm"><span className="font-semibold">Kemungkinan penyebab: </span>{cause}</p>
							<p className="mt-1 text-sm"><span className="font-semibold">Perbaikan: </span>{fix}</p>
						</div>
					))}
					<p className="text-sm text-muted">Ditulis AI, bisa keliru. Bocor atau tidaknya ditentukan oleh pemeriksaan, bukan AI.</p>
				</div>
			)}
			{working && (
				<div className="flex flex-wrap items-center gap-4">
					<p role="status">{working}</p>
					{stage !== "checking" && <Button look="secondary" disabled={isBusy} onClick={() => send("DELETE")}>Batalkan</Button>}
				</div>
			)}
			{stage === "review" && (
				<div className="rounded-lg border border-line bg-surface p-4">
					<p className="font-medium">{isFollowUp ? "AI menyarankan tes lanjutan" : "Tinjau rencana dari AI"}</p>
					<p className="mb-4 text-sm text-muted">Pastikan siapa yang boleh sudah benar. Kalau aturannya salah, hasilnya ikut salah.</p>
					<DraftReview key={`${isFollowUp}-${rows.length}`} drafts={rows} accounts={target.accounts} isBusy={isBusy || disabled} errors={errors} submitLabel="Setujui dan periksa" onSubmit={(endpoints, confirmedSafe) => send("PUT", { endpoints, confirmedSafe })} onCancel={() => send("DELETE")} />
					{Object.keys(errors).length === 0 && <FormError error={error} />}
				</div>
			)}
			{stage === "failed" && canRetry && (
				<div className="flex flex-wrap items-center gap-3">
					<p role="alert" className="w-full text-leak">{message}</p>
					<Button look="secondary" disabled={isBusy || disabled} onClick={() => send("PATCH")}>Coba lagi</Button>
					<Button look="secondary" disabled={isBusy} onClick={() => send("DELETE")}>Tutup</Button>
					<FormError error={error} />
				</div>
			)}
			{(stage === "idle" || (stage === "failed" && !canRetry)) && (
				<form
					noValidate
					className="max-w-3xl"
					onSubmit={(event) => {
						event.preventDefault();
						send("POST", { text: String(new FormData(event.currentTarget).get("text")) });
					}}
				>
					<label htmlFor="assistant-text" className="font-medium">
						Tempel dokumentasi, OpenAPI, atau kode route API-mu
					</label>
					<textarea id="assistant-text" name="text" rows={7} spellCheck={false} aria-invalid={errors.text ? true : undefined} aria-describedby="assistant-note" className={`${inputClass} py-2 font-mono text-sm`} />
					<p id="assistant-note" className={`mt-1 text-sm ${errors.text ? "text-leak" : "text-muted"}`}>
						{errors.text ?? "Teks ini, nama akun uji, dan ringkasan hasil dikirim ke Gemini. Token akun dan isi balasan API tidak ikut. Jangan menempel rahasia."}
					</p>
					<div className="mt-4 flex flex-wrap items-center gap-3">
						<Button type="submit" look="secondary" disabled={isBusy || disabled}>
							Susun rencana
						</Button>
						{stage === "failed" && !error && <p role="alert" className="text-sm text-leak">{message}</p>}
						<FormError error={error} fields={["text"]} />
					</div>
				</form>
			)}
			{stage === "done" && <Button look="secondary" disabled={isBusy} onClick={() => send("DELETE")}>Susun rencana baru</Button>}
		</div>
	);
}
