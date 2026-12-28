"use client";

import { Results } from "../results";
import { Button } from "../ui";
import { api, type RunState, type TargetDetail } from "./api";
import { FormError } from "./form-error";
import { useSubmit } from "./use-submit";

const formatTime = (iso: string) => new Date(iso).toLocaleString("id-ID", { dateStyle: "medium", timeStyle: "short" });

export function RunPanel({ target, run, onRun }: { target: TargetDetail; run: RunState; onRun: (run: RunState) => void }) {
	const { isBusy, error, submit } = useSubmit();
	const { active, attempt, last } = run;
	const missing = [!target.secrets.ani && "token Ani", !target.secrets.budi && "token Budi", target.endpoints.length === 0 && "minimal satu alamat"].filter(Boolean);
	return (
		<div>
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
						<Button disabled={isBusy || missing.length > 0} onClick={() => submit(async () => onRun(await api<RunState>(`/${target.id}/runs`, "POST")))}>
							{last ? "Periksa lagi" : "Periksa"}
						</Button>
						{missing.length > 0 ? <p className="text-sm text-muted">Isi dulu {missing.join(", ")}.</p> : attempt ? <p role="alert" className="text-sm text-leak">{attempt.message}</p> : last ? <p className="text-sm text-muted">Terakhir diperiksa {formatTime(last.finishedAt)}</p> : <p className="text-sm text-muted">Belum pernah diperiksa.</p>}
					</>
				)}
				<FormError error={error} />
			</div>
			{last && !active && (
				<div className="mt-8">
					<Results results={last.results} personas={last.personas} target={target.name} />
				</div>
			)}
		</div>
	);
}
