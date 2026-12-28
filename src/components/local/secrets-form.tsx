"use client";

import { useState } from "react";
import type { SecretStatus } from "@/modules/target/target.schema";
import { Button, Field } from "../ui";
import { api } from "./api";
import { FormError } from "./form-error";
import { useSubmit } from "./use-submit";

const ROWS: { name: keyof SecretStatus; label: string; header: string; optional?: string }[] = [
	{ name: "ani", label: "Ani", header: "Authorization" },
	{ name: "budi", label: "Budi", header: "Authorization" },
	{ name: "admin", label: "Admin", header: "Authorization", optional: "Isi kalau ada data khusus admin atau pemilik." },
	{ name: "shared", label: "Header bersama", header: "apikey", optional: "Dikirim oleh semuanya, termasuk tamu. Supabase butuh ini." },
];

export function SecretsForm({ targetId, status, disabled, onSaved }: { targetId: string; status: SecretStatus; disabled: boolean; onSaved: () => Promise<void> }) {
	return (
		<div className="divide-y divide-line rounded-lg border border-line bg-surface">
			{ROWS.map((row) => (
				<SecretRow key={row.name} {...row} targetId={targetId} isSaved={status[row.name]} disabled={disabled} onSaved={onSaved} />
			))}
		</div>
	);
}

type RowProps = (typeof ROWS)[number] & { targetId: string; isSaved: boolean; disabled: boolean; onSaved: () => Promise<void> };

function SecretRow({ name, label, header, optional, targetId, isSaved, disabled, onSaved }: RowProps) {
	const [isOpen, setOpen] = useState(false);
	const { isBusy, error, errors, submit, clear } = useSubmit();
	const save = (value: unknown) =>
		submit(async () => {
			await api(`/${targetId}/secrets`, "PUT", { [name]: value });
			setOpen(false);
			await onSaved();
		});
	return (
		<div className="px-4 py-3">
			<div className="flex flex-wrap items-center justify-between gap-3">
				<div>
					<p className="font-medium">{label}</p>
					<p className={`text-sm ${isSaved ? "text-safe" : "text-muted"}`}>{isSaved ? "Tersimpan" : (optional ?? "Belum diisi")}</p>
				</div>
				{!isOpen && (
					<div className="flex gap-2">
						<Button look="secondary" disabled={disabled} onClick={() => setOpen(true)} aria-label={`${isSaved ? "Ganti" : "Isi"} token ${label}`}>
							{isSaved ? "Ganti" : "Isi"}
						</Button>
						{isSaved && optional && (
							<Button look="secondary" disabled={disabled || isBusy} onClick={() => save(null)} aria-label={`Hapus token ${label}`}>
								Hapus
							</Button>
						)}
					</div>
				)}
			</div>
			{isOpen && (
				<form
					noValidate
					className="mt-3 grid gap-4 sm:grid-cols-[12rem_1fr]"
					onSubmit={(event) => {
						event.preventDefault();
						void save(Object.fromEntries(new FormData(event.currentTarget)));
					}}
				>
					<Field id={`${name}-header`} name="header" label="Nama header" mono defaultValue={header} hint={name === "shared" ? undefined : "Authorization atau Cookie"} error={errors[`${name}.header`]} />
					<Field id={`${name}-value`} name="value" label="Isi" mono type="password" autoComplete="off" autoFocus hint={header === "Authorization" ? "Termasuk kata Bearer. Salin dari tab Network setelah masuk." : undefined} error={errors[`${name}.value`]} />
					<div className="flex flex-wrap items-center gap-2 sm:col-span-2">
						<Button type="submit" disabled={isBusy}>
							{isBusy ? "Menyimpan…" : "Simpan"}
						</Button>
						<Button
							look="secondary"
							onClick={() => {
								clear();
								setOpen(false);
							}}
						>
							Batal
						</Button>
						<FormError error={error} fields={[`${name}.header`, `${name}.value`]} />
					</div>
				</form>
			)}
		</div>
	);
}
