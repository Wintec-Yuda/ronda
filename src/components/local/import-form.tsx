"use client";

import type { Account } from "@/modules/check/types";
import { CopyButton } from "../copy-button";
import { Button, inputClass } from "../ui";
import { api, ApiError } from "./api";
import { FormError } from "./form-error";
import { importPrompt } from "./import-prompt";
import { useSubmit } from "./use-submit";

function readList(text: string): unknown {
	try {
		// AI sering membungkus jawabannya dengan ```json
		return JSON.parse(text.trim().replace(/^```(?:json)?\s*|\s*```$/g, ""));
	} catch {
		throw new ApiError("Daftarnya bukan JSON yang benar", "validation_failed", { endpoints: "Bukan JSON yang benar. Salin seluruh jawabannya, dari [ sampai ]." });
	}
}

export function ImportForm({ targetId, accounts, isOnline, disabled, onSaved, onCancel }: { targetId: string; accounts: Account[]; isOnline: boolean; disabled: boolean; onSaved: () => Promise<void>; onCancel: () => void }) {
	const { isBusy, error, errors, submit } = useSubmit();
	const problems = Object.entries(errors).filter(([name]) => name !== "confirmedSafe");
	return (
		<form
			noValidate
			className="space-y-5 rounded-lg border border-line bg-surface p-4"
			onSubmit={(event) => {
				event.preventDefault();
				const form = new FormData(event.currentTarget);
				void submit(async () => {
					await api(`/${targetId}/endpoints/import`, "POST", { endpoints: readList(String(form.get("list"))), confirmedSafe: form.get("confirmedSafe") === "on" });
					await onSaved();
				});
			}}
		>
			<div>
				<p className="font-medium">1. Minta AI membuat daftarnya</p>
				<p className="mt-1 mb-3 text-sm text-muted">Tempel prompt ini ke AI yang bisa membaca kode aplikasimu.</p>
				<CopyButton text={importPrompt(accounts, isOnline)} label="Salin prompt" />
			</div>
			<div>
				<label htmlFor="list" className="font-medium">
					2. Tempel jawabannya di sini
				</label>
				<textarea id="list" name="list" rows={8} spellCheck={false} aria-invalid={problems.length > 0 || undefined} aria-describedby={problems.length > 0 ? "list-note" : undefined} className={`${inputClass} py-2 font-mono text-sm`} />
				{problems.length > 0 && (
					<ul id="list-note" className="mt-1 space-y-0.5 text-sm text-leak">
						{problems.map(([name, message]) => (
							<li key={name}>{message}</li>
						))}
					</ul>
				)}
			</div>
			<div>
				<label className="flex min-h-11 items-center gap-2 font-medium">
					<input type="checkbox" name="confirmedSafe" className="size-4 accent-accent" />
					Sudah kubaca, semuanya hanya membaca data
				</label>
				<p className={`text-sm ${errors.confirmedSafe ? "text-leak" : "text-muted"}`}>{errors.confirmedSafe ?? "Periksa juga bagian allowed. Kalau aturannya salah, hasilnya ikut salah."}</p>
			</div>
			<div className="flex flex-wrap items-center gap-2">
				<Button type="submit" disabled={isBusy || disabled}>
					{isBusy ? "Mengimpor…" : "Impor"}
				</Button>
				<Button look="secondary" onClick={onCancel}>
					Batal
				</Button>
				<FormError error={error} fields={Object.keys(errors)} />
			</div>
		</form>
	);
}
