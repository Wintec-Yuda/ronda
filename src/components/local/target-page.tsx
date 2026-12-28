"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { type ReactNode, useCallback, useEffect, useRef, useState } from "react";
import { Button } from "../ui";
import { api, type ApiError, type RunState, type TargetDetail, toApiError } from "./api";
import { EndpointList } from "./endpoint-list";
import { FormError } from "./form-error";
import { LoginForm } from "./login-form";
import { RunPanel } from "./run-panel";
import { SecretsForm } from "./secrets-form";
import { TargetForm } from "./target-form";
import { useSubmit } from "./use-submit";

const POLL_MS = 1000;

export function TargetPage({ id }: { id: string }) {
	const [target, setTarget] = useState<TargetDetail | null>(null);
	const [run, setRun] = useState<RunState | null>(null);
	const [error, setError] = useState<ApiError | null>(null);

	const reload = useCallback(async () => {
		try {
			const [nextTarget, nextRun] = await Promise.all([api<TargetDetail>(`/${id}`), api<RunState>(`/${id}/runs`)]);
			setTarget(nextTarget);
			setRun(nextRun);
			setError(null);
		} catch (cause) {
			setError(toApiError(cause));
		}
	}, [id]);
	useEffect(() => {
		const first = setTimeout(reload);
		return () => clearTimeout(first);
	}, [reload]);

	const isRunning = Boolean(run?.active);
	useEffect(() => {
		if (!isRunning) return;
		const timer = setInterval(() => void api<RunState>(`/${id}/runs`).then(setRun, () => undefined), POLL_MS);
		return () => clearInterval(timer);
	}, [id, isRunning]);

	const back = (
		<Link href="/local" className="inline-block py-1 text-sm font-medium text-accent underline-offset-4 hover:underline">
			Semua target
		</Link>
	);
	if (error && !target)
		return (
			<div>
				{back}
				<p role="alert" className="mt-6">
					{error.code === "not_found" ? "Target ini tidak ada. Mungkin sudah dihapus." : `Target gagal dibaca. ${error.message}`}
				</p>
				{error.code !== "not_found" && (
					<Button look="secondary" className="mt-4" onClick={reload}>
						Coba lagi
					</Button>
				)}
			</div>
		);
	if (!target || !run) return <div role="status" aria-label="Memuat target" className="h-64 animate-pulse rounded-lg bg-code motion-reduce:animate-none" />;

	const form = { disabled: isRunning, onSaved: reload };
	return (
		<div>
			{back}
			<h1 className="mt-3 text-4xl font-bold tracking-tight text-balance">{target.name}</h1>
			<p className="mt-2 font-mono text-sm break-all text-muted">{target.baseUrl}</p>
			<div className="mt-8">
				<RunPanel target={target} run={run} onRun={setRun} />
			</div>
			<Section title="Alamat yang diperiksa">
				<EndpointList target={target} {...form} />
			</Section>
			<Section title="Akun uji" note="Token disimpan di laptop ini saja dan tidak pernah ditampilkan lagi. Pakai akun uji, bukan akunmu sendiri.">
				<SecretsForm targetId={target.id} status={target.secrets} {...form} />
			</Section>
			<Section title="Batas percobaan login">
				<LoginForm target={target} {...form} />
			</Section>
			<Section title="Target">
				<TargetForm target={target} {...form} />
				<DeleteTarget target={target} disabled={isRunning} />
			</Section>
		</div>
	);
}

function Section({ title, note, children }: { title: string; note?: string; children: ReactNode }) {
	return (
		<section className="mt-12 border-t border-line pt-8">
			<h2 className="text-xl font-bold tracking-tight">{title}</h2>
			{note && <p className="mt-1 max-w-2xl text-sm text-muted">{note}</p>}
			<div className="mt-4">{children}</div>
		</section>
	);
}

function DeleteTarget({ target, disabled }: { target: TargetDetail; disabled: boolean }) {
	const router = useRouter();
	const dialog = useRef<HTMLDialogElement>(null);
	const { isBusy, error, submit } = useSubmit();
	return (
		<>
			<Button look="danger" className="mt-6" disabled={disabled} onClick={() => dialog.current?.showModal()}>
				Hapus target
			</Button>
			<dialog ref={dialog} aria-labelledby="delete-title" className="m-auto w-[min(26rem,calc(100%-2rem))] rounded-lg border border-line bg-surface p-6 text-fg backdrop:bg-black/50">
				<h3 id="delete-title" className="text-lg font-bold">
					Hapus {target.name}?
				</h3>
				<p className="mt-2 text-muted">Token, alamat, dan hasil target ini ikut terhapus. Aplikasimu sendiri tidak berubah.</p>
				<div className="mt-6 flex flex-wrap gap-2">
					<Button
						look="danger"
						disabled={isBusy}
						onClick={() =>
							submit(async () => {
								await api(`/${target.id}`, "DELETE");
								router.push("/local");
							})
						}
					>
						Hapus target
					</Button>
					<Button look="secondary" onClick={() => dialog.current?.close()}>
						Batal
					</Button>
				</div>
				<FormError error={error} />
			</dialog>
		</>
	);
}
