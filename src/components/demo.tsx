"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { runChecks } from "@/modules/check/run-checks";
import { type CheckResult, type Persona, PERSONA_LABELS } from "@/modules/check/types";
import { createShop, SHOP_ENDPOINTS, SHOP_LOGIN, type ShopVersion } from "@/modules/sample-shop/shop";
import { Results } from "./results";
import { Button } from "./ui";

const PERSONAS: Persona[] = ["ani", "budi", "guest"];
const VERSIONS: { value: ShopVersion; label: string; note: string }[] = [
	{ value: "leaky", label: "Versi bocor", note: "Lima celah sengaja dipasang." },
	{ value: "safe", label: "Versi aman", note: "Celahnya sudah ditutup." },
];

export function Demo() {
	const router = useRouter();
	const params = useSearchParams();
	const version: ShopVersion = params.get("version") === "safe" ? "safe" : "leaky";
	const checked = params.get("checked") === "1";

	function go(next: ShopVersion, isChecked: boolean) {
		router.replace(`/?version=${next}${isChecked ? "&checked=1" : ""}`, { scroll: false });
	}

	return <DemoView key={version} version={version} checked={checked} onVersion={(next) => go(next, false)} onChecked={() => go(version, true)} />;
}

const checkShop = (version: ShopVersion) => runChecks({ endpoints: SHOP_ENDPOINTS, login: SHOP_LOGIN, personas: PERSONAS }, { send: createShop(version).send });

type ViewProps = { version: ShopVersion; checked: boolean; onVersion: (version: ShopVersion) => void; onChecked: () => void };

function DemoView({ version, checked, onVersion, onChecked }: ViewProps) {
	const [results, setResults] = useState<CheckResult[] | null>(null);
	const [state, setState] = useState<"idle" | "running" | "failed">("idle");

	// Hasil tidak hilang saat halaman dimuat ulang atau saat kembali dari penjelasan.
	const [checkOnOpen] = useState(checked);
	useEffect(() => {
		if (!checkOnOpen) return;
		let isCurrent = true;
		checkShop(version).then(
			(found) => isCurrent && setResults(found),
			() => isCurrent && setState("failed"),
		);
		return () => {
			isCurrent = false;
		};
	}, [checkOnOpen, version]);

	async function run() {
		setState("running");
		try {
			setResults(await checkShop(version));
			setState("idle");
			onChecked();
		} catch {
			setState("failed");
		}
	}

	return (
		<div>
			<fieldset>
				<legend className="text-lg font-semibold">Pilih Toko Contoh</legend>
				<div className="mt-3 grid gap-3 sm:grid-cols-2">
					{VERSIONS.map(({ value, label, note }) => (
						<label key={value} className="flex cursor-pointer gap-3 rounded-lg border border-line bg-surface p-4 has-checked:border-accent has-checked:ring-1 has-checked:ring-accent has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-accent">
							<input type="radio" name="version" value={value} checked={version === value} onChange={() => onVersion(value)} className="mt-1 accent-accent" />
							<span>
								<span className="font-semibold">{label}</span>
								<span className="block text-sm text-muted">{note}</span>
							</span>
						</label>
					))}
				</div>
			</fieldset>

			<div className="mt-6 flex flex-wrap items-center gap-4">
				<Button onClick={run} disabled={state === "running"}>
					{results ? "Periksa lagi" : "Periksa"}
				</Button>
				{state === "failed" ? (
					<p role="alert" className="text-sm text-leak">
						Pemeriksaan gagal dijalankan. Coba lagi.
					</p>
				) : (
					!results && <p className="text-sm text-muted">Ronda akan membuka 8 alamat sebagai Ani, Budi, dan tamu, lalu mencoba login.</p>
				)}
			</div>

			<div className="mt-10">{results ? <Results results={results} personas={PERSONAS} target={`Toko Contoh, ${version === "safe" ? "versi aman" : "versi bocor"}`} /> : <Rules />}</div>
		</div>
	);
}

function Rules() {
	return (
		<section aria-labelledby="rules-title">
			<h2 id="rules-title" className="text-lg font-semibold">
				Siapa yang boleh melihat apa
			</h2>
			<ul className="mt-3 divide-y divide-line rounded-lg border border-line bg-surface">
				{SHOP_ENDPOINTS.map(({ id, path, sampleId, allowed, note }) => (
					<li key={id} className="grid gap-x-4 gap-y-0.5 px-4 py-3 text-sm sm:grid-cols-[11rem_1fr_auto]">
						<span className="font-mono">{path.replace("{id}", sampleId ?? "")}</span>
						<span className="text-muted">{note}</span>
						<span className="font-medium">{allowed.length === PERSONAS.length ? "Semua orang" : allowed.map((persona) => PERSONA_LABELS[persona]).join(", ")}</span>
					</li>
				))}
			</ul>
		</section>
	);
}
