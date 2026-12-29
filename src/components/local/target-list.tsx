"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { Button } from "../ui";
import { api, type TargetSummary, toApiError } from "./api";

const linkButton = "inline-flex min-h-11 items-center rounded-md bg-accent px-4 text-sm font-semibold text-on-accent hover:opacity-90";

export function TargetList() {
	const [targets, setTargets] = useState<TargetSummary[] | null>(null);
	const [error, setError] = useState<string | null>(null);
	const load = useCallback(
		() =>
			api<TargetSummary[]>("").then(
				(data) => {
					setTargets(data);
					setError(null);
				},
				(cause) => setError(toApiError(cause).message),
			),
		[],
	);
	useEffect(() => void load(), [load]);

	if (error)
		return (
			<div role="alert">
				<p>Daftar target gagal dibaca. {error}</p>
				<Button look="secondary" className="mt-4" onClick={load}>
					Coba lagi
				</Button>
			</div>
		);
	if (!targets) return <div aria-label="Memuat target" role="status" className="h-24 animate-pulse rounded-lg bg-code motion-reduce:animate-none" />;
	if (targets.length === 0)
		return (
			<div className="rounded-lg border border-dashed border-line p-8">
				<p className="font-semibold">Belum ada target</p>
				<p className="mt-1 max-w-md text-muted">Tambahkan API milikmu, yang sudah online atau yang berjalan di laptop.</p>
				<Link href="/local/new" className={`mt-5 ${linkButton}`}>
					Tambah target
				</Link>
			</div>
		);
	return (
		<>
			<ul className="divide-y divide-line rounded-lg border border-line bg-surface">
				{targets.map(({ id, name, baseUrl, endpointCount, last }) => (
					<li key={id}>
						<Link href={`/local/${id}`} className="grid gap-1 px-4 py-4 hover:bg-code sm:grid-cols-[1fr_auto] sm:items-center">
							<span>
								<span className="font-semibold">{name}</span>
								<span className="block font-mono text-sm break-all text-muted">{baseUrl}</span>
							</span>
							<span className="text-sm text-muted sm:w-64 sm:text-right">
								{last ? (
									<>
										<span className={last.counts.leaky > 0 ? "font-semibold text-leak" : ""}>{last.counts.leaky} bocor</span>, {last.counts.unclear} belum jelas, {last.counts.safe} aman
										<span aria-hidden className="mt-2 flex h-1.5 gap-px overflow-hidden rounded-full">
											{([["leaky", "bg-leak"], ["unclear", "bg-lamp"], ["safe", "bg-safe"]] as const).map(([verdict, color]) => last.counts[verdict] > 0 && <span key={verdict} className={color} style={{ flexGrow: last.counts[verdict] }} />)}
										</span>
									</>
								) : (
									`${endpointCount} alamat, belum pernah diperiksa`
								)}
							</span>
						</Link>
					</li>
				))}
			</ul>
			<Link href="/local/new" className={`mt-5 ${linkButton}`}>
				Tambah target
			</Link>
		</>
	);
}
