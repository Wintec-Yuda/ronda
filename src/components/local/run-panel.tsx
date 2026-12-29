"use client";

import { isOnlineTarget } from "@/modules/target/proof-url";
import { Button } from "../ui";
import { api, type RunState, type TargetDetail } from "./api";
import { FormError } from "./form-error";
import { useSubmit } from "./use-submit";

const formatTime = (iso: string) => new Date(iso).toLocaleString("id-ID", { dateStyle: "medium", timeStyle: "short" });

export function setupSteps(target: TargetDetail) {
	const hasAccounts = target.accounts.length > 0 && target.accounts.every(({ id }) => target.secrets.accounts[id]);
	return [
		...(isOnlineTarget(target.baseUrl) ? [{ href: "#settings", label: "Buktikan server ini milikmu", note: "Pasang satu file kecil di servernya.", isDone: target.proof.verifiedAt !== null }] : []),
		{ href: "#accounts", label: target.accounts.length === 0 ? "Tambah akun uji" : "Lengkapi token akun uji", note: "Sebaiknya dua, supaya bisa dibandingkan.", isDone: hasAccounts },
		{ href: "#endpoints", label: "Isi alamat dan siapa yang boleh", note: "Ketik, ambil dari OpenAPI, atau disusun AI.", isDone: target.endpoints.length > 0 },
	];
}

/** Tombol periksa dan kemajuannya. Selalu terlihat di atas, di tab mana pun. */
export function RunBar({ target, run, disabled, onRun }: { target: TargetDetail; run: RunState; disabled: boolean; onRun: (run: RunState) => void }) {
	const { isBusy, error, submit } = useSubmit();
	const { active, attempt, last } = run;
	const isReady = setupSteps(target).every(({ isDone }) => isDone);
	if (active)
		return (
			<div className="w-full sm:w-72">
				<div className="flex items-center justify-between gap-4">
					<p role="status" className="text-sm">
						Memeriksa {Math.min(active.done + 1, active.total)} dari {active.total}
					</p>
					<Button
						look="secondary"
						disabled={isBusy}
						onClick={() =>
							submit(async () => {
								await api(`/${target.id}/runs/stop`, "POST");
								onRun(await api<RunState>(`/${target.id}/runs`));
							})
						}
					>
						Hentikan
					</Button>
				</div>
				<progress aria-hidden value={active.done} max={active.total} className="mt-2 block h-1.5 w-full accent-accent" />
				<FormError error={error} />
			</div>
		);
	return (
		<div className="sm:text-right">
			<Button
				className="px-6"
				disabled={isBusy || disabled || !isReady}
				onClick={() =>
					submit(async () => {
						onRun(await api<RunState>(`/${target.id}/runs`, "POST"));
						location.hash = "results";
					})
				}
			>
				{last ? "Periksa lagi" : "Periksa sekarang"}
			</Button>
			{attempt ? (
				<p role="alert" className="mt-2 text-sm text-leak">
					{attempt.message}
				</p>
			) : (
				last && <p className="mt-2 text-sm text-muted">Terakhir {formatTime(last.finishedAt)}</p>
			)}
			<FormError error={error} />
		</div>
	);
}

/** Isi tab Hasil selama belum pernah diperiksa. */
export function Setup({ target }: { target: TargetDetail }) {
	const steps = setupSteps(target);
	const next = steps.findIndex(({ isDone }) => !isDone);
	if (next === -1) return <p className="text-muted">Semuanya siap. Klik Periksa sekarang. Ronda hanya membaca data, tidak mengubah apa pun.</p>;
	return (
		<div className="max-w-2xl">
			<h2 className="text-xl font-bold tracking-tight">Siapkan dulu</h2>
			<ol className="mt-4 divide-y divide-line rounded-lg border border-line bg-surface">
				{steps.map(({ href, label, note, isDone }, index) => (
					<li key={href}>
						<a href={href} className="flex items-center gap-4 px-4 py-4 hover:bg-bg">
							<span className={`grid size-8 shrink-0 place-items-center rounded-full text-sm font-bold ${isDone ? "bg-safe-soft text-safe" : index === next ? "bg-accent text-on-accent" : "bg-code text-muted"}`}>{index + 1}</span>
							<span className="flex-1">
								<span className="block font-semibold">{label}</span>
								<span className="block text-sm text-muted">{note}</span>
							</span>
							{isDone && <span className="text-sm font-semibold text-safe">Siap</span>}
						</a>
					</li>
				))}
			</ol>
		</div>
	);
}
