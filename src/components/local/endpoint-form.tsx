"use client";

import { useState } from "react";
import { type Account, GUEST_ACCOUNT } from "@/modules/check/types";
import type { StoredEndpoint } from "@/modules/target/target.schema";
import { Button, Field, inputClass } from "../ui";
import { api } from "./api";
import { FormError } from "./form-error";
import { useSubmit } from "./use-submit";

type Props = { targetId: string; accounts: Account[]; isOnline: boolean; endpoint?: StoredEndpoint; disabled: boolean; onSaved: () => Promise<void>; onCancel: () => void };

export function EndpointForm({ targetId, accounts, isOnline, endpoint, disabled, onSaved, onCancel }: Props) {
	const [method, setMethod] = useState(endpoint?.method ?? "GET");
	const [path, setPath] = useState(endpoint?.path ?? "");
	const [body, setBody] = useState(endpoint?.body ?? "");
	const { isBusy, error, errors, submit } = useSubmit();
	const usesId = path.includes("{id}") || (method === "POST" && body.includes("{id}"));
	const needsConfirm = method === "POST" || Boolean(errors.confirmedSafe) || Boolean(endpoint?.confirmedSafe);

	return (
		<form
			noValidate
			className="space-y-5 rounded-lg border border-line bg-surface p-4"
			onSubmit={(event) => {
				event.preventDefault();
				const form = new FormData(event.currentTarget);
				const text = (name: string) => String(form.get(name) ?? "");
				const input = {
					method,
					path,
					body: method === "POST" ? body : undefined,
					sampleId: usesId ? text("sampleId") : undefined,
					allowed: form.getAll("allowed"),
					markers: Object.fromEntries(accounts.map(({ id }) => [id, text(`marker-${id}`)])),
					confirmedSafe: form.get("confirmedSafe") === "on",
				};
				void submit(async () => {
					await api(`/${targetId}/endpoints${endpoint ? `/${endpoint.id}` : ""}`, endpoint ? "PATCH" : "POST", input);
					await onSaved();
				});
			}}
		>
			<div className="grid gap-4 sm:grid-cols-[7rem_1fr_12rem]">
				<div>
					<label htmlFor="method" className="text-sm font-medium">
						Cara
					</label>
					<select id="method" value={method} onChange={(event) => setMethod(event.target.value as "GET" | "POST")} className={inputClass}>
						<option>GET</option>
						{!isOnline && <option>POST</option>}
					</select>
				</div>
				<Field id="path" label="Alamat" mono value={path} onChange={(event) => setPath(event.target.value)} placeholder="/orders/{id}" hint="Tulis {id} untuk bagian yang berganti-ganti." error={errors.path} />
				{usesId && <Field id="sampleId" name="sampleId" label="Contoh id" mono defaultValue={endpoint?.sampleId} hint="Milik akun yang boleh" error={errors.sampleId} />}
			</div>
			{method === "POST" && (
				<div>
					<label htmlFor="body" className="text-sm font-medium">
						Isi (JSON)
					</label>
					<textarea id="body" rows={3} value={body} onChange={(event) => setBody(event.target.value)} aria-invalid={errors.body ? true : undefined} aria-describedby={errors.body ? "body-note" : undefined} className={`${inputClass} py-2 font-mono text-sm`} />
					{errors.body && (
						<p id="body-note" className="mt-1 text-sm text-leak">
							{errors.body}
						</p>
					)}
				</div>
			)}
			<fieldset aria-describedby={errors.allowed ? "allowed-note" : undefined}>
				<legend className="text-sm font-medium">Siapa yang boleh melihat isinya?</legend>
				<div className="mt-1 flex flex-wrap gap-x-6">
					{[...accounts, GUEST_ACCOUNT].map(({ id, name }) => (
						<label key={id} className="flex min-h-11 items-center gap-2">
							<input type="checkbox" name="allowed" value={id} defaultChecked={endpoint?.allowed.includes(id)} className="size-4 accent-accent" />
							{name}
						</label>
					))}
				</div>
				{errors.allowed && (
					<p id="allowed-note" className="text-sm text-leak">
						{errors.allowed}
					</p>
				)}
			</fieldset>
			<fieldset>
				<legend className="text-sm font-medium">Penanda, boleh kosong</legend>
				<p className="text-sm text-muted">Teks yang hanya ada di data satu akun, misalnya nomor pesanannya. Perlu untuk alamat yang isinya berbeda per akun.</p>
				<div className="mt-2 grid gap-4 sm:grid-cols-2">
					{accounts
						.filter(({ seesAll }) => !seesAll)
						.map(({ id, name }) => (
							<Field key={id} id={`marker-${id}`} name={`marker-${id}`} label={`Hanya ada di data ${name}`} mono defaultValue={endpoint?.markers?.[id]} error={errors[`markers.${id}`]} />
						))}
				</div>
			</fieldset>
			{needsConfirm && (
				<div>
					<label className="flex min-h-11 items-center gap-2 font-medium">
						<input type="checkbox" name="confirmedSafe" defaultChecked={endpoint?.confirmedSafe} className="size-4 accent-accent" />
						Alamat ini hanya membaca data, tidak mengubah apa pun
					</label>
					{errors.confirmedSafe && <p className="text-sm text-leak">{errors.confirmedSafe}</p>}
				</div>
			)}
			<div className="flex flex-wrap items-center gap-2">
				<Button type="submit" disabled={isBusy || disabled}>
					{isBusy ? "Menyimpan…" : "Simpan alamat"}
				</Button>
				<Button look="secondary" onClick={onCancel}>
					Batal
				</Button>
				<FormError error={error} fields={["path", "sampleId", "body", "allowed", "confirmedSafe", ...accounts.map(({ id }) => `markers.${id}`)]} />
			</div>
		</form>
	);
}
