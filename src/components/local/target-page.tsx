"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { type ReactNode, useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import type { AssistantState } from "@/modules/assistant/assistant.schema";
import { isOnlineTarget } from "@/modules/target/proof-url";
import { Results } from "../results";
import { Button } from "../ui";
import { AccountsForm } from "./accounts-form";
import { api, type ApiError, type RunState, type TargetDetail, toApiError } from "./api";
import { AssistantPanel } from "./assistant-panel";
import { EndpointList } from "./endpoint-list";
import { FormError } from "./form-error";
import { LoginForm } from "./login-form";
import { ProofForm } from "./proof-form";
import { RunBar, Setup } from "./run-panel";
import { TargetForm } from "./target-form";
import { useSubmit } from "./use-submit";

const POLL_MS = 1000;
const TABS = ["results", "endpoints", "accounts", "assistant", "settings"] as const;
type Tab = (typeof TABS)[number];

/** Tab yang terbuka disimpan di URL, jadi tombol kembali dan muat ulang tetap benar. */
function useTab(): Tab {
	const hash = useSyncExternalStore(
		(onChange) => {
			window.addEventListener("hashchange", onChange);
			return () => window.removeEventListener("hashchange", onChange);
		},
		() => window.location.hash.slice(1),
		() => "",
	);
	return TABS.find((tab) => tab === hash) ?? "results";
}

export function TargetPage({ id }: { id: string }) {
	const [target, setTarget] = useState<TargetDetail | null>(null);
	const [run, setRun] = useState<RunState | null>(null);
	const [assistant, setAssistant] = useState<AssistantState | null>(null);
	const [error, setError] = useState<ApiError | null>(null);
	const tab = useTab();

	const reload = useCallback(async () => {
		try {
			const [nextTarget, nextRun, nextAssistant] = await Promise.all([api<TargetDetail>(`/${id}`), api<RunState>(`/${id}/runs`), api<AssistantState>(`/${id}/assistant`)]);
			setTarget(nextTarget);
			setRun(nextRun);
			setAssistant(nextAssistant);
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
	const isAiWorking = assistant !== null && ["planning", "checking", "explaining"].includes(assistant.stage);
	const needsPolling = isRunning || isAiWorking;
	useEffect(() => {
		if (!needsPolling) return;
		const timer = setInterval(() => void reload(), POLL_MS);
		return () => clearInterval(timer);
	}, [needsPolling, reload]);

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
	if (!target || !run || !assistant) return <div role="status" aria-label="Memuat target" className="h-64 animate-pulse rounded-lg bg-code motion-reduce:animate-none" />;

	const isOnline = isOnlineTarget(target.baseUrl);
	const form = { disabled: isRunning || isAiWorking, onSaved: reload };
	const labels: Record<Tab, string> = { results: "Hasil", endpoints: `Alamat ${target.endpoints.length}`, accounts: `Akun uji ${target.accounts.length}`, assistant: "Dibantu AI", settings: "Pengaturan" };
	const last = run.last;
	return (
		<div>
			{back}
			<div className="mt-3 flex flex-wrap items-start justify-between gap-x-8 gap-y-5">
				<div className="min-w-0">
					<h1 className="text-4xl font-bold tracking-tight text-balance">{target.name}</h1>
					<p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted">
						<span className="rounded bg-code px-2 py-0.5 font-medium">{isOnline ? "Online" : "Lokal"}</span>
						<span className="font-mono break-all">{target.baseUrl}</span>
					</p>
				</div>
				<RunBar target={target} run={run} disabled={isAiWorking} onRun={setRun} />
			</div>
			<nav aria-label="Bagian target" className="mt-8 flex overflow-x-auto border-b border-line">
				{TABS.map((name) => (
					<a key={name} href={`#${name}`} aria-current={tab === name ? "page" : undefined} className="flex min-h-11 items-center gap-2 border-b-2 border-transparent px-3 text-sm font-medium whitespace-nowrap text-muted -outline-offset-2 hover:text-fg aria-[current=page]:border-accent aria-[current=page]:text-fg sm:px-4">
						{labels[name]}
						{name === "assistant" && (assistant.stage === "review" || isAiWorking) && <span className={`size-2 rounded-full bg-lamp ${isAiWorking ? "animate-pulse motion-reduce:animate-none" : ""}`} role="img" aria-label={isAiWorking ? "sedang bekerja" : "menunggu persetujuanmu"} />}
					</a>
				))}
			</nav>

			{/* Tab disembunyikan, bukan dibuang, supaya isian yang belum disimpan tidak hilang. */}
			<Panel tab="results" current={tab}>
				{last ? <Results results={last.results} accounts={last.accounts} target={target.name} baseUrl={last.baseUrl} headers={last.headers} previous={last.previous} finishedAt={last.finishedAt} advice={assistant.explanation?.items} /> : <Setup target={target} />}
			</Panel>
			<Panel tab="endpoints" current={tab}>
				<Section title="Alamat yang diperiksa" note="Untuk tiap alamat, tentukan siapa yang seharusnya boleh melihat isinya.">
					<EndpointList target={target} {...form} />
				</Section>
				{!isOnline && (
					<Section title="Batas percobaan login" note="Opsional. Ronda mencoba 10 password acak, lalu melihat apakah servermu menghentikannya.">
						<LoginForm target={target} {...form} />
					</Section>
				)}
			</Panel>
			<Panel tab="accounts" current={tab}>
				<Section title="Akun uji" note="Ronda membuka alamat yang sama sebagai tiap akun, lalu membandingkan hasilnya. Token disimpan di laptop ini saja dan tidak pernah ditampilkan lagi. Pakai akun uji, bukan akun asli.">
					<AccountsForm target={target} {...form} />
				</Section>
			</Panel>
			<Panel tab="assistant" current={tab}>
				<Section title="Dibantu AI" note={assistant.explanation ? undefined : "Opsional. AI menyusun daftar alamatnya, kamu menyetujui, Ronda memeriksa, lalu AI menjelaskan hasilnya."}>
					<AssistantPanel target={target} assistant={assistant} disabled={isRunning} onChange={setAssistant} />
				</Section>
			</Panel>
			<Panel tab="settings" current={tab}>
				{isOnline && (
					<Section title="Kepemilikan server" note="Hanya server milikmu yang boleh diperiksa. Pemeriksaan online hanya memakai GET, paling cepat dua permintaan per detik.">
						<ProofForm target={target} {...form} />
					</Section>
				)}
				<Section title="Nama dan alamat server">
					<TargetForm target={target} {...form} />
					<DeleteTarget target={target} disabled={isRunning} />
				</Section>
			</Panel>
		</div>
	);
}

function Panel({ tab, current, children }: { tab: Tab; current: Tab; children: ReactNode }) {
	return (
		<div hidden={tab !== current} className="space-y-12 pt-8">
			{children}
		</div>
	);
}

function Section({ title, note, children }: { title: string; note?: string; children: ReactNode }) {
	return (
		<section>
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
				<p className="mt-2 text-muted">Akun, alamat, dan hasil target ini ikut terhapus. Aplikasimu sendiri tidak berubah.</p>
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
