"use client";

import { useRouter } from "next/navigation";
import type { Target } from "@/modules/target/target.schema";
import { Button, Field } from "../ui";
import { api } from "./api";
import { FormError } from "./form-error";
import { useSubmit } from "./use-submit";

const readForm = (form: HTMLFormElement) => Object.fromEntries(new FormData(form)) as Record<string, string>;

export function TargetForm({ target, disabled, onSaved }: { target?: Target; disabled?: boolean; onSaved?: () => Promise<void> }) {
	const router = useRouter();
	const { isBusy, error, errors, submit } = useSubmit();
	return (
		<form
			noValidate
			className="max-w-xl space-y-4"
			onSubmit={(event) => {
				event.preventDefault();
				const input = readForm(event.currentTarget);
				void submit(async () => {
					if (target) {
						await api(`/${target.id}`, "PATCH", input);
						await onSaved?.();
					} else router.push(`/local/${(await api<Target>("", "POST", input)).id}`);
				});
			}}
		>
			<Field id="name" name="name" label="Nama" defaultValue={target?.name} placeholder="Toko Kopi" error={errors.name} />
			<Field id="baseUrl" name="baseUrl" label="Alamat server" mono inputMode="url" defaultValue={target?.baseUrl} placeholder="https://api.example.com" hint="Server milikmu sendiri, online atau lokal seperti http://localhost:3000." error={errors.baseUrl} />
			<FormError error={error} fields={["name", "baseUrl"]} />
			<Button type="submit" disabled={isBusy || disabled} look={target ? "secondary" : "primary"}>
				{isBusy ? "Menyimpan…" : target ? "Simpan perubahan" : "Simpan target"}
			</Button>
		</form>
	);
}
