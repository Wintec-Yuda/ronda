"use client";

import { useState } from "react";
import type { DraftEndpoint } from "@/modules/target/draft";
import { OpenApiError, readOpenApi } from "@/modules/target/openapi";
import { Button, inputClass } from "../ui";
import { api, type TargetDetail } from "./api";
import { DraftReview } from "./draft-review";
import { FormError } from "./form-error";
import { useSubmit } from "./use-submit";

export function OpenApiForm({ target, onSaved, onCancel }: { target: TargetDetail; onSaved: () => Promise<void>; onCancel: () => void }) {
	const [found, setFound] = useState<{ rows: DraftEndpoint[]; skipped: string[] } | null>(null);
	const [problem, setProblem] = useState<string | null>(null);
	const { isBusy, error, errors, submit } = useSubmit();

	function read(text: string) {
		try {
			const result = readOpenApi(text, target.accounts.map(({ id }) => id));
			setProblem(result.rows.length === 0 ? "Tidak ada alamat GET yang bisa diperiksa di dokumen ini." : null);
			if (result.rows.length > 0) setFound(result);
		} catch (cause) {
			setProblem(cause instanceof OpenApiError ? cause.message : "Dokumen ini gagal dibaca.");
		}
	}

	return (
		<div className="rounded-lg border border-line bg-surface p-4">
			{found ? (
				<>
					{found.skipped.length > 0 && <p className="mb-3 text-sm text-muted">{found.skipped.length} alamat dilewati karena butuh lebih dari satu isian dan dokumennya tidak memberi contoh.</p>}
					<DraftReview
						drafts={found.rows}
						accounts={target.accounts}
						isBusy={isBusy}
						errors={errors}
						submitLabel="Simpan alamat"
						onCancel={onCancel}
						onSubmit={(endpoints, confirmedSafe) =>
							void submit(async () => {
								await api(`/${target.id}/endpoints/import`, "POST", { endpoints, confirmedSafe });
								await onSaved();
							})
						}
					/>
					{Object.keys(errors).length === 0 && <FormError error={error} />}
				</>
			) : (
				<form
					noValidate
					onSubmit={(event) => {
						event.preventDefault();
						read(String(new FormData(event.currentTarget).get("document")));
					}}
				>
					<label htmlFor="document" className="font-medium">
						Tempel dokumen OpenAPI atau Swagger
					</label>
					<p className="text-sm text-muted">Bentuknya JSON, biasanya ada di /openapi.json atau /swagger.json. Hanya alamat GET yang diambil.</p>
					<textarea id="document" name="document" rows={8} spellCheck={false} aria-invalid={problem ? true : undefined} aria-describedby={problem ? "document-note" : undefined} className={`${inputClass} py-2 font-mono text-sm`} />
					{problem && (
						<p id="document-note" role="alert" className="mt-1 text-sm text-leak">
							{problem}
						</p>
					)}
					<div className="mt-4 flex flex-wrap gap-2">
						<Button type="submit">Baca dokumen</Button>
						<Button look="secondary" onClick={onCancel}>
							Batal
						</Button>
					</div>
				</form>
			)}
		</div>
	);
}
