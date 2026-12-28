"use client";

import { useState } from "react";
import { type Account, GUEST, GUEST_ACCOUNT, whoMaySee } from "@/modules/check/types";
import type { DraftEndpoint } from "@/modules/target/draft";
import { Button, inputClass } from "../ui";

type Row = DraftEndpoint & { isPicked: boolean };
type Props = { drafts: DraftEndpoint[]; accounts: Account[]; isBusy: boolean; errors: Record<string, string>; submitLabel: string; onSubmit: (rows: DraftEndpoint[], confirmedSafe: boolean) => void; onCancel: () => void };

/** Yang menentukan siapa boleh melihat apa selalu pemakainya, bukan dokumen atau AI. */
export function DraftReview({ drafts, accounts, isBusy, errors, submitLabel, onSubmit, onCancel }: Props) {
	const [rows, setRows] = useState<Row[]>(() => drafts.map((draft) => ({ ...draft, isPicked: true })));
	const everyone = [...accounts, GUEST_ACCOUNT];
	const picked = rows.filter(({ isPicked }) => isPicked);
	const undecided = picked.filter(({ allowed }) => allowed.length === 0).length;
	const withoutId = picked.filter(({ path, body, sampleId }) => `${path}${body ?? ""}`.includes("{id}") && !sampleId?.trim()).length;
	const change = (index: number, patch: Partial<Row>) => setRows((all) => all.map((row, position) => (position === index ? { ...row, ...patch } : row)));
	// Nomor baris di pesan server dihitung dari yang dicentang saja.
	const errorOf = (row: Row) => (row.isPicked ? errors[`row-${picked.indexOf(row) + 1}`]?.replace(/^Baris \d+, /, "") : undefined);
	const problems = Object.entries(errors).filter(([name]) => !name.startsWith("row-") && name !== "confirmedSafe");
	const waiting = [undecided > 0 && `${undecided} alamat belum ditentukan siapa yang boleh`, withoutId > 0 && `${withoutId} belum punya contoh id`].filter(Boolean).join(", ");

	return (
		<form
			noValidate
			className="space-y-4"
			onSubmit={(event) => {
				event.preventDefault();
				onSubmit(
					picked.map(({ method, path, body, sampleId, allowed, markers }) => ({ method, path, body, sampleId, allowed, markers })),
					new FormData(event.currentTarget).get("confirmedSafe") === "on",
				);
			}}
		>
			<div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
				<span className="font-medium">{picked.length} dari {rows.length} alamat dipilih</span>
				{undecided > 1 && (
					<span className="flex flex-wrap items-center gap-2 text-muted">
						Isi yang masih kosong:
						<Button look="secondary" onClick={() => setRows((all) => all.map((row) => (row.allowed.length === 0 ? { ...row, allowed: accounts.map(({ id }) => id) } : row)))}>
							Semua yang login
						</Button>
						<Button look="secondary" onClick={() => setRows((all) => all.map((row) => (row.allowed.length === 0 ? { ...row, allowed: everyone.map(({ id }) => id) } : row)))}>
							Semua orang
						</Button>
					</span>
				)}
			</div>
			<ul className="max-h-[32rem] divide-y divide-line overflow-y-auto rounded-lg border border-line bg-surface">
				{rows.map((row, index) => {
					const usesId = `${row.path}${row.body ?? ""}`.includes("{id}");
					const error = errorOf(row);
					return (
						<li key={`${row.method} ${row.path} ${index}`} className="px-4 py-3">
							<label className="flex min-h-9 items-start gap-3">
								<input type="checkbox" checked={row.isPicked} onChange={(event) => change(index, { isPicked: event.target.checked })} className="mt-1 size-4 shrink-0 accent-accent" />
								<span className="min-w-0">
									<span className="font-mono text-sm break-all">{row.method} {row.path}</span>
									{row.note && <span className="block text-sm text-muted">{row.note}</span>}
								</span>
							</label>
							{row.isPicked && (
								<div className="flex flex-wrap items-center gap-x-5 gap-y-1 pl-7">
									<fieldset className="flex flex-wrap items-center gap-x-5">
										<legend className="sr-only">Yang boleh melihat {row.path}</legend>
										{everyone.map(({ id, name }) => (
											<label key={id} className="flex min-h-11 items-center gap-2 text-sm">
												<input type="checkbox" checked={row.allowed.includes(id)} onChange={(event) => change(index, { allowed: event.target.checked ? whoMaySee([...row.allowed, id], accounts) : row.allowed.filter((item) => item !== id && item !== GUEST) })} className="size-4 accent-accent" />
												{name}
											</label>
										))}
									</fieldset>
									{usesId && (
										<label className="flex items-center gap-2 text-sm whitespace-nowrap">
											Contoh id
											<input value={row.sampleId ?? ""} onChange={(event) => change(index, { sampleId: event.target.value })} className={`${inputClass} mt-0! max-w-40 font-mono text-sm`} />
										</label>
									)}
									{row.markers && Object.keys(row.markers).length > 0 && (
										<p className="basis-full text-sm text-muted">
											Penanda: {Object.entries(row.markers).map(([id, text]) => `${everyone.find((account) => account.id === id)?.name ?? id} "${text}"`).join(", ")}
										</p>
									)}
								</div>
							)}
							{error && <p className="pl-7 text-sm text-leak">{error}</p>}
						</li>
					);
				})}
			</ul>
			{(errors.confirmedSafe || picked.some(({ method }) => method === "POST")) && (
				<div>
					<label className="flex min-h-11 items-center gap-2 font-medium">
						<input type="checkbox" name="confirmedSafe" className="size-4 shrink-0 accent-accent" />
						Sudah kubaca, semuanya hanya membaca data
					</label>
					{errors.confirmedSafe && <p className="text-sm text-leak">{errors.confirmedSafe}</p>}
				</div>
			)}
			{problems.map(([name, message]) => (
				<p key={name} role="alert" className="text-sm text-leak">
					{message}
				</p>
			))}
			<div className="flex flex-wrap items-center gap-2">
				<Button type="submit" disabled={isBusy || picked.length === 0 || waiting !== ""}>
					{isBusy ? "Menyimpan…" : submitLabel}
				</Button>
				<Button look="secondary" onClick={onCancel}>
					Batal
				</Button>
				{waiting && <p className="text-sm text-muted">{waiting}.</p>}
			</div>
		</form>
	);
}
