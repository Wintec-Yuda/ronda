"use client";

import { useState } from "react";
import type { Account } from "@/modules/check/types";
import { MAX_ACCOUNTS } from "@/modules/target/target.schema";
import { Button, Field } from "../ui";
import { api, type TargetDetail } from "./api";
import { FormError } from "./form-error";
import { useSubmit } from "./use-submit";

type Props = { target: TargetDetail; disabled: boolean; onSaved: () => Promise<void> };

export function AccountsForm({ target, disabled, onSaved }: Props) {
	const [isAdding, setAdding] = useState(false);
	const { accounts, secrets } = target;
	return (
		<div className="space-y-4">
			<div className="divide-y divide-line rounded-lg border border-line bg-surface">
				{accounts.map((account) => (
					<AccountRow key={account.id} target={target} account={account} isSaved={Boolean(secrets.accounts[account.id])} disabled={disabled} onSaved={onSaved} />
				))}
				<div className="px-4 py-3">
					<p className="font-medium">Tamu</p>
					<p className="text-sm text-muted">Tanpa login. Selalu ikut diperiksa.</p>
				</div>
				<SharedRow target={target} disabled={disabled} onSaved={onSaved} />
			</div>
			{accounts.length === 1 && <p className="text-sm text-muted">Tambah akun kedua dengan peran yang sama, supaya ketahuan kalau pengguna bisa melihat data pengguna lain.</p>}
			{isAdding ? (
				<div className="rounded-lg border border-line bg-surface p-4">
					<AccountForm
						targetId={target.id}
						onSaved={async () => {
							await onSaved();
							setAdding(false);
						}}
						onCancel={() => setAdding(false)}
					/>
				</div>
			) : (
				accounts.length < MAX_ACCOUNTS && (
					<Button look="secondary" disabled={disabled} onClick={() => setAdding(true)}>
						Tambah akun
					</Button>
				)
			)}
		</div>
	);
}

function AccountRow({ target, account, isSaved, disabled, onSaved }: Props & { account: Account; isSaved: boolean }) {
	const [isOpen, setOpen] = useState(false);
	const { isBusy, error, submit } = useSubmit();
	return (
		<div className="px-4 py-3">
			<div className="flex flex-wrap items-center justify-between gap-3">
				<div className="min-w-0">
					<p className="font-medium break-words">{account.name}</p>
					<p className={`text-sm ${isSaved ? "text-muted" : "text-leak"}`}>{isSaved ? `Token tersimpan${account.seesAll ? ". Boleh melihat data akun lain" : ""}` : "Token belum diisi"}</p>
				</div>
				{!isOpen && (
					<div className="flex gap-2">
						<Button look="secondary" disabled={disabled} onClick={() => setOpen(true)} aria-label={`Ubah akun ${account.name}`}>
							Ubah
						</Button>
						<Button
							look="secondary"
							disabled={disabled || isBusy}
							aria-label={`Hapus akun ${account.name}`}
							onClick={() =>
								submit(async () => {
									await api(`/${target.id}/accounts/${account.id}`, "DELETE");
									await onSaved();
								})
							}
						>
							Hapus
						</Button>
					</div>
				)}
			</div>
			<FormError error={error} />
			{isOpen && (
				<div className="mt-3">
					<AccountForm
						targetId={target.id}
						account={account}
						isSaved={isSaved}
						onSaved={async () => {
							await onSaved();
							setOpen(false);
						}}
						onCancel={() => setOpen(false)}
					/>
				</div>
			)}
		</div>
	);
}

type FormProps = { targetId: string; account?: Account; isSaved?: boolean; onSaved: () => Promise<void>; onCancel: () => void };

function AccountForm({ targetId, account, isSaved, onSaved, onCancel }: FormProps) {
	const { isBusy, error, errors, submit } = useSubmit();
	const key = account?.id ?? "new";
	return (
		<form
			noValidate
			className="space-y-4"
			onSubmit={(event) => {
				event.preventDefault();
				const form = new FormData(event.currentTarget);
				const value = String(form.get("value"));
				const credential = value === "" && isSaved ? undefined : { header: form.get("header"), value };
				void submit(async () => {
					await api(`/${targetId}/accounts${account ? `/${account.id}` : ""}`, account ? "PATCH" : "POST", { name: form.get("name"), seesAll: form.get("seesAll") === "on", credential });
					await onSaved();
				});
			}}
		>
			<div className="grid gap-4 sm:grid-cols-[1fr_11rem_1.4fr]">
				<Field id={`${key}-name`} name="name" label="Nama akun" defaultValue={account?.name} placeholder="Pelanggan 1" autoFocus error={errors.name} />
				<Field id={`${key}-header`} name="header" label="Nama header" mono defaultValue="Authorization" hint="Authorization, Cookie, atau X-API-Key" error={errors["credential.header"]} />
				<Field id={`${key}-value`} name="value" label="Token" mono type="password" autoComplete="off" hint={isSaved ? "Kosongkan kalau tidak diganti." : "Lengkap dengan kata Bearer. Salin dari tab Network setelah masuk."} error={errors["credential.value"]} />
			</div>
			<label className="flex min-h-11 items-center gap-2">
				<input type="checkbox" name="seesAll" defaultChecked={account?.seesAll} className="size-4 shrink-0 accent-accent" />
				Memang boleh melihat data akun lain, misalnya admin
			</label>
			<div className="flex flex-wrap items-center gap-2">
				<Button type="submit" disabled={isBusy}>
					{isBusy ? "Menyimpan…" : "Simpan akun"}
				</Button>
				<Button look="secondary" onClick={onCancel}>
					Batal
				</Button>
				<FormError error={error} fields={["name", "credential.header", "credential.value"]} />
			</div>
		</form>
	);
}

function SharedRow({ target, disabled, onSaved }: Props) {
	const [isOpen, setOpen] = useState(false);
	const { isBusy, error, errors, submit } = useSubmit();
	const isSaved = target.secrets.shared;
	const save = (shared: unknown) =>
		submit(async () => {
			await api(`/${target.id}/secrets`, "PUT", { shared });
			setOpen(false);
			await onSaved();
		});
	return (
		<div className="px-4 py-3">
			<div className="flex flex-wrap items-center justify-between gap-3">
				<div>
					<p className="font-medium">Header bersama</p>
					<p className="text-sm text-muted">{isSaved ? "Tersimpan, dikirim oleh semua akun dan tamu." : "Opsional. Untuk API yang selalu meminta kunci publik, misalnya apikey di Supabase."}</p>
				</div>
				{!isOpen && (
					<div className="flex gap-2">
						<Button look="secondary" disabled={disabled} onClick={() => setOpen(true)} aria-label={`${isSaved ? "Ganti" : "Isi"} header bersama`}>
							{isSaved ? "Ganti" : "Isi"}
						</Button>
						{isSaved && (
							<Button look="secondary" disabled={disabled || isBusy} onClick={() => save(null)} aria-label="Hapus header bersama">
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
					<Field id="shared-header" name="header" label="Nama header" mono defaultValue="apikey" error={errors["shared.header"]} />
					<Field id="shared-value" name="value" label="Isi" mono type="password" autoComplete="off" autoFocus error={errors["shared.value"]} />
					<div className="flex flex-wrap items-center gap-2 sm:col-span-2">
						<Button type="submit" disabled={isBusy}>
							{isBusy ? "Menyimpan…" : "Simpan"}
						</Button>
						<Button look="secondary" onClick={() => setOpen(false)}>
							Batal
						</Button>
						<FormError error={error} fields={["shared.header", "shared.value"]} />
					</div>
				</form>
			)}
		</div>
	);
}
