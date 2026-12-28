"use client";

import { proofUrl } from "@/modules/target/proof-url";
import { CopyButton } from "../copy-button";
import { Button } from "../ui";
import { api, type TargetDetail } from "./api";
import { FormError } from "./form-error";
import { useSubmit } from "./use-submit";

export function ProofForm({ target, disabled, onSaved }: { target: TargetDetail; disabled: boolean; onSaved: () => Promise<void> }) {
	const { isBusy, error, submit } = useSubmit();
	const { code, verifiedAt } = target.proof;
	const isSupabase = proofUrl(target.baseUrl).includes("/storage/");
	return (
		<div className="max-w-2xl space-y-4 rounded-lg border border-line bg-surface p-4">
			<p className={verifiedAt ? "font-medium text-safe" : "font-medium"}>{verifiedAt ? "Terbukti milikmu. Biarkan file-nya terpasang, karena dicek ulang setiap pemeriksaan." : "Buktikan bahwa server ini milikmu"}</p>
			{!verifiedAt && (
				<>
					<ol className="list-decimal space-y-3 pl-5 text-sm">
						<li>
							Buat file bernama <code className="font-mono">ronda.txt</code> berisi kode ini:
							<span className="mt-1.5 flex flex-wrap items-center gap-2">
								<code className="rounded bg-code px-2 py-1 font-mono break-all">{code}</code>
								<CopyButton text={code} label="Salin kode" />
							</span>
						</li>
						<li>
							{isSupabase ? "Unggah ke Storage, di bucket publik bernama ronda, sampai terbuka di:" : "Pasang di servermu sampai terbuka di:"}
							<code className="mt-1 block font-mono break-all">{proofUrl(target.baseUrl)}</code>
						</li>
					</ol>
					{!isSupabase && <p className="text-sm text-muted">Di Next.js atau Vite, simpan di public/.well-known/ronda.txt lalu deploy.</p>}
					<div className="flex flex-wrap items-center gap-3">
						<Button
							disabled={disabled || isBusy}
							onClick={() =>
								submit(async () => {
									await api(`/${target.id}/proof`, "POST");
									await onSaved();
								})
							}
						>
							{isBusy ? "Mengecek…" : "Cek sekarang"}
						</Button>
						<FormError error={error} />
					</div>
				</>
			)}
		</div>
	);
}
