"use client";

import { Button, Field } from "../ui";
import { api, type TargetDetail } from "./api";
import { FormError } from "./form-error";
import { useSubmit } from "./use-submit";

export function LoginForm({ target, disabled, onSaved }: { target: TargetDetail; disabled: boolean; onSaved: () => Promise<void> }) {
	const { isBusy, error, errors, submit } = useSubmit();
	const { login } = target;
	const save = (value: unknown) =>
		submit(async () => {
			await api(`/${target.id}`, "PATCH", { login: value });
			await onSaved();
		});
	return (
		<form
			noValidate
			key={JSON.stringify(login)}
			className="space-y-4"
			onSubmit={(event) => {
				event.preventDefault();
				void save(Object.fromEntries(new FormData(event.currentTarget)));
			}}
		>
			<p className="max-w-2xl text-sm text-muted">Ronda mencoba password acak sampai 10 kali dan berharap dibalas 429. Pakai email akun uji, karena akun itu bisa ditolak sebentar sesudahnya. Kosongkan kalau tidak ingin diperiksa.</p>
			<div className="grid gap-4 sm:grid-cols-2">
				<Field id="login-path" name="path" label="Alamat login" mono defaultValue={login?.path} placeholder="/auth/login" error={errors["login.path"]} />
				<Field id="login-email" name="email" label="Email akun uji" type="email" defaultValue={login?.email} placeholder="akun-uji@example.com" error={errors["login.email"]} />
				<Field id="login-email-field" name="emailField" label="Nama kolom email" mono defaultValue={login?.emailField ?? "email"} error={errors["login.emailField"]} />
				<Field id="login-password-field" name="passwordField" label="Nama kolom password" mono defaultValue={login?.passwordField ?? "password"} error={errors["login.passwordField"]} />
			</div>
			<div className="flex flex-wrap items-center gap-2">
				<Button type="submit" look="secondary" disabled={isBusy || disabled}>
					{isBusy ? "Menyimpan…" : "Simpan login"}
				</Button>
				{login && (
					<Button look="secondary" disabled={isBusy || disabled} onClick={() => save(null)}>
						Hapus
					</Button>
				)}
				{login && !error && <span className="text-sm text-safe">Tersimpan</span>}
				<FormError error={error} fields={["login.path", "login.email", "login.emailField", "login.passwordField"]} />
			</div>
		</form>
	);
}
