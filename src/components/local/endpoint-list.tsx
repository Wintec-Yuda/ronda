"use client";

import { useState } from "react";
import { GUEST, nameOf } from "@/modules/check/types";
import { isOnlineTarget } from "@/modules/target/proof-url";
import { Button } from "../ui";
import { api, type TargetDetail } from "./api";
import { EndpointForm } from "./endpoint-form";
import { ImportForm } from "./import-form";
import { FormError } from "./form-error";
import { OpenApiForm } from "./openapi-form";
import { useSubmit } from "./use-submit";

export function EndpointList({ target, disabled, onSaved }: { target: TargetDetail; disabled: boolean; onSaved: () => Promise<void> }) {
	const [editing, setEditing] = useState<string | null>(null);
	const { isBusy, error, submit } = useSubmit();
	const done = async () => {
		await onSaved();
		setEditing(null);
	};
	const form = { targetId: target.id, accounts: target.accounts, isOnline: isOnlineTarget(target.baseUrl), disabled, onSaved: done, onCancel: () => setEditing(null) };
	return (
		<div className="space-y-4">
			{target.endpoints.length === 0 && editing === null && <p className="text-muted">Belum ada alamat. Mulai dari yang paling merugikan kalau bocor, misalnya data pribadi atau pembayaran.</p>}
			{target.endpoints.length > 0 && (
				<ul className="divide-y divide-line rounded-lg border border-line bg-surface">
					{target.endpoints.map((endpoint) =>
						editing === endpoint.id ? (
							<li key={endpoint.id} className="p-3">
								<EndpointForm {...form} endpoint={endpoint} />
							</li>
						) : (
							<li key={endpoint.id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-3">
								<div className="min-w-0 text-sm">
									<p className="font-mono break-all">
										{endpoint.method} {endpoint.path}
										{endpoint.sampleId && <span className="text-muted"> (id {endpoint.sampleId})</span>}
									</p>
									<p className="mt-0.5 text-muted">Boleh: {endpoint.allowed.includes(GUEST) ? "semua orang" : endpoint.allowed.map((persona) => nameOf(target.accounts, persona)).join(", ")}</p>
								</div>
								<div className="flex gap-2">
									<Button look="secondary" disabled={disabled} onClick={() => setEditing(endpoint.id)} aria-label={`Ubah ${endpoint.path}`}>
										Ubah
									</Button>
									<Button
										look="secondary"
										disabled={disabled || isBusy}
										aria-label={`Hapus ${endpoint.path}`}
										onClick={() =>
											submit(async () => {
												await api(`/${target.id}/endpoints/${endpoint.id}`, "DELETE");
												await onSaved();
											})
										}
									>
										Hapus
									</Button>
								</div>
							</li>
						),
					)}
				</ul>
			)}
			<FormError error={error} />
			{editing === "new" ? (
				<EndpointForm {...form} />
			) : (
				editing !== "import" && editing !== "openapi" && (
					<div className="flex flex-wrap gap-2">
						<Button look="secondary" disabled={disabled} onClick={() => setEditing("new")}>
							Tambah alamat
						</Button>
						<Button look="secondary" disabled={disabled} onClick={() => setEditing("openapi")}>
							Ambil dari OpenAPI
						</Button>
						<Button look="secondary" disabled={disabled} onClick={() => setEditing("import")}>
							Tempel daftar dari AI lain
						</Button>
					</div>
				)
			)}
			{editing === "openapi" && <OpenApiForm target={target} onSaved={done} onCancel={form.onCancel} />}
			{editing === "import" && <ImportForm {...form} />}
		</div>
	);
}
