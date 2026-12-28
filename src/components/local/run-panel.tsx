"use client";

import { isOnlineTarget } from "@/modules/target/proof-url";
import { Results } from "../results";
import { Button } from "../ui";
import { api, type RunState, type TargetDetail } from "./api";
import { FormError } from "./form-error";
import { useSubmit } from "./use-submit";

const formatTime = (iso: string) => new Date(iso).toLocaleString("id-ID", { dateStyle: "medium", timeStyle: "short" });

export function RunPanel({ target, run, onRun }: { target: TargetDetail; run: RunState; onRun: (run: RunState) => void }) {
	const { isBusy, error, submit } = useSubmit();
	const { active, attempt, last } = run;
	const hasAccounts = target.accounts.length > 0 && target.accounts.every(({ id }) => target.secrets.accounts[id]);
	const steps = [
		{ href: "#server", label: "Server", isDone: !isOnlineTarget(target.baseUrl) || target.proof.verifiedAt !== null, todo: "Buktikan server ini milikmu" },
		{ href: "#accounts", label: "Akun uji", isDone: hasAccounts, todo: target.accounts.length === 0 ? "Tambah minimal satu akun" : "Lengkapi tokennya" },
		{ href: "#endpoints", label: "Alamat", isDone: target.endpoints.length > 0, todo: "Tambah minimal satu alamat" },
	];
	const isReady = steps.every(({ isDone }) => isDone);
	return (
		<div>
			{!isReady && !active && (
				<ol className="mb-6 grid gap-3 sm:grid-cols-3">
					{steps.map(({ href, label, isDone, todo }, index) => (
						<li key={href}>
							<a href={href} className="flex h-full gap-3 rounded-lg border border-line bg-surface p-4 hover:border-muted">
								<span className={`font-semibold ${isDone ? "text-safe" : "text-accent"}`}>{index + 1}</span>
								<span>
									<span className="block font-semibold">{label}</span>
									<span className={`block text-sm ${isDone ? "text-safe" : "text-muted"}`}>{isDone ? "Siap" : todo}</span>
								</span>
							</a>
						</li>
					))}
				</ol>
			)}
			<div className="flex flex-wrap items-center gap-4">
				{active ? (
					<>
						<Button look="secondary" disabled={isBusy} onClick={() => submit(async () => {
							await api(`/${target.id}/runs/stop`, "POST");
							onRun(await api<RunState>(`/${target.id}/runs`));
						})}>
							Hentikan
						</Button>
						<p role="status" className="text-sm">
							Memeriksa {Math.min(active.done + 1, active.total)} dari {active.total}
						</p>
					</>
				) : (
					<>
						<Button disabled={isBusy || !isReady} onClick={() => submit(async () => onRun(await api<RunState>(`/${target.id}/runs`, "POST")))}>
							{last ? "Periksa lagi" : "Periksa"}
						</Button>
						{!isReady ? <p className="text-sm text-muted">Selesaikan langkah di atas dulu.</p> : attempt ? <p role="alert" className="text-sm text-leak">{attempt.message}</p> : last ? <p className="text-sm text-muted">Terakhir diperiksa {formatTime(last.finishedAt)}</p> : <p className="text-sm text-muted">Ronda hanya membaca data, tidak mengubah apa pun.</p>}
					</>
				)}
				<FormError error={error} />
			</div>
			{last && !active && (
				<div className="mt-8">
					<Results results={last.results} accounts={last.accounts} target={target.name} />
				</div>
			)}
		</div>
	);
}
