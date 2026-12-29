"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { runChecks } from "@/modules/check/run-checks";
import type { CheckResult } from "@/modules/check/types";
import { createShop, SHOP_ACCOUNTS, SHOP_ENDPOINTS, SHOP_LOGIN, type ShopVersion } from "@/modules/sample-shop/shop";
import { RuleMatrix } from "./matrix";
import { Results } from "./results";
import { Button } from "./ui";

const VERSIONS: { value: ShopVersion; label: string }[] = [
	{ value: "leaky", label: "Versi bocor" },
	{ value: "safe", label: "Versi aman" },
];

export function Demo() {
	const router = useRouter();
	const params = useSearchParams();
	const version: ShopVersion = params.get("version") === "safe" ? "safe" : "leaky";
	const checked = params.get("checked") === "1";

	function go(next: ShopVersion, isChecked: boolean) {
		router.replace(`/access?version=${next}${isChecked ? "&checked=1" : ""}`, { scroll: false });
	}

	return <DemoView key={version} version={version} checked={checked} onVersion={(next) => go(next, false)} onChecked={() => go(version, true)} />;
}

const checkShop = (version: ShopVersion) => runChecks({ endpoints: SHOP_ENDPOINTS, login: SHOP_LOGIN, accounts: SHOP_ACCOUNTS }, { send: createShop(version).send });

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
			<div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
				<fieldset>
					<legend className="text-lg font-semibold">Coba di API contoh</legend>
					<div className="mt-3 inline-flex rounded-md border border-line bg-surface p-1">
						{VERSIONS.map(({ value, label }) => (
							<label key={value} className="flex min-h-11 cursor-pointer items-center rounded px-4 text-sm font-medium text-muted has-checked:bg-accent has-checked:text-on-accent has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-accent">
								<input type="radio" name="version" value={value} checked={version === value} onChange={() => onVersion(value)} className="sr-only" />
								{label}
							</label>
						))}
					</div>
				</fieldset>
				<Button onClick={run} disabled={state === "running"} className="px-6">
					{results ? "Periksa lagi" : "Periksa sekarang"}
				</Button>
			</div>
			{state === "failed" && (
				<p role="alert" className="mt-4 text-sm text-leak">
					Pemeriksaan gagal dijalankan. Coba lagi.
				</p>
			)}
			<div className="mt-6">
				{results ? (
					<Results results={results} accounts={SHOP_ACCOUNTS} target={`Toko Contoh, ${version === "safe" ? "versi aman" : "versi bocor"}`} />
				) : (
					<>
						<p className="mb-3 text-muted">
							Ini aturannya: siapa yang boleh melihat apa. {version === "safe" ? "Di versi ini semuanya dipatuhi." : "Di versi ini ada lima celah."} Periksa untuk melihat kenyataannya.
						</p>
						<RuleMatrix endpoints={SHOP_ENDPOINTS} accounts={SHOP_ACCOUNTS} />
					</>
				)}
			</div>
		</div>
	);
}
