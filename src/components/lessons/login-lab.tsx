"use client";

import { useEffect, useRef, useState } from "react";
import { type AttemptInput, type AttemptResult, LOCK_MINUTES, MAX_WRONG } from "@/modules/lessons/rate-limit/attempt";
import { Button } from "../ui";
import { Lab, LabForm, Received, type Verdict, VerdictBox } from "./lab";

type Try = { pin: string; result: AttemptResult };

const ANSWERS: Record<AttemptResult, string> = { success: "200 berhasil masuk", wrong: "401 PIN salah", blocked: "429 terlalu banyak percobaan" };
const OFFLINE = "Toko contoh tidak menjawab. Pastikan Ronda dinyalakan dengan npm run local, lalu coba lagi.";
const SHOWN = 6;

async function sendPin(input: AttemptInput): Promise<AttemptResult> {
	const response = await fetch("/api/local/lessons/rate-limit", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(input) });
	if (!response.ok) throw new Error();
	return (await response.json()).result;
}

function TryLog({ tries, note }: { tries: Try[]; note: string }) {
	const hidden = tries.length - SHOWN;
	return (
		<Received title="Tebakan dan jawaban server" note={note}>
			{hidden > 0 && `... ${hidden} percobaan sebelumnya\n`}
			{tries
				.slice(-SHOWN)
				.map(({ pin, result }) => `PIN ${pin}  ->  ${ANSWERS[result]}`)
				.join("\n")}
		</Received>
	);
}

/** Menebak dengan tangan, supaya terasa bahwa server tidak pernah keberatan. */
export function PinForm() {
	const [tries, setTries] = useState<Try[]>([]);
	const [error, setError] = useState<string | null>(null);
	const [isBusy, setIsBusy] = useState(false);

	async function send(pin: string) {
		if (!/^\d{4}$/.test(pin)) return setError("PIN-nya 4 angka, misalnya 1234.");
		setError(null);
		setIsBusy(true);
		try {
			const result = await sendPin({ version: "leaky", visit: crypto.randomUUID(), pin });
			setTries((before) => [...before, { pin, result }]);
		} catch {
			setError(OFFLINE);
		} finally {
			setIsBusy(false);
		}
	}

	const last = tries.at(-1);
	const verdict: Verdict = last?.result === "success" ? { tone: "leak", text: "Wah, tebakanmu benar! Lanjut untuk melihat cara komputer melakukannya." } : { tone: "plain", text: `PIN salah. Kamu sudah mencoba ${tries.length} kali, dan masih boleh mencoba lagi.` };
	return (
		<Lab>
			<LabForm label="Masuk sebagai Budi, PIN 4 angka" start="1234" submitLabel="Masuk" isBusy={isBusy} error={error} onSend={(pin) => void send(pin)} />
			<div aria-live="polite">
				{last && (
					<div className="space-y-5 border-t border-line p-5">
						<VerdictBox {...verdict} />
						<TryLog tries={tries} note="Tiap baris adalah satu tebakanmu." />
					</div>
				)}
			</div>
		</Lab>
	);
}

const seconds = (ms: number) => (ms / 1000).toLocaleString("id-ID", { maximumFractionDigits: 1 });

/** Menebak otomatis dari 0000. Hanya mengenai login contoh milik pelajaran ini, dan berhenti begitu ditolak. */
export function PinGuesser({ version, submitLabel }: { version: AttemptInput["version"]; submitLabel: string }) {
	const [tries, setTries] = useState<Try[]>([]);
	const [state, setState] = useState<"idle" | "busy" | "failed">("idle");
	const [elapsed, setElapsed] = useState(0);
	const isOpen = useRef(true);
	useEffect(() => {
		isOpen.current = true;
		return () => {
			isOpen.current = false;
		};
	}, []);

	async function guess() {
		const visit = crypto.randomUUID();
		const startedAt = performance.now();
		const made: Try[] = [];
		setTries([]);
		setState("busy");
		try {
			for (let number = 0; number <= 9999 && isOpen.current; number++) {
				const pin = String(number).padStart(4, "0");
				const result = await sendPin({ version, visit, pin });
				made.push({ pin, result });
				setTries([...made]);
				if (result !== "wrong") break;
			}
			setElapsed(performance.now() - startedAt);
			setState("idle");
		} catch {
			setState("failed");
		}
	}

	const last = tries.at(-1);
	const verdict: Verdict | null =
		state !== "idle" || !last
			? null
			: last.result === "success"
				? { tone: "leak", text: `Bocor! PIN Budi ${last.pin}, ketemu setelah ${tries.length} tebakan dalam ${seconds(elapsed)} detik.` }
				: { tone: "safe", text: `Tertahan. Setelah ${MAX_WRONG} kali salah, server menolak semua tebakan selama ${LOCK_MINUTES} menit.` };
	return (
		<Lab>
			<div className="flex flex-wrap items-center justify-between gap-4 p-5">
				<div>
					<p className="font-semibold">Tebak PIN Budi, mulai dari 0000</p>
					<p className="mt-1 text-muted">
						Percobaan: <span className="font-mono font-bold text-fg tabular-nums">{tries.length}</span>
					</p>
				</div>
				<Button type="button" disabled={state === "busy"} onClick={() => void guess()} className="min-h-12 px-6 text-base">
					{state === "busy" ? "Menebak..." : submitLabel}
				</Button>
				{state === "failed" && (
					<p role="alert" className="basis-full text-leak">
						{OFFLINE}
					</p>
				)}
			</div>
			{last && (
				<div className="space-y-5 border-t border-line p-5">
					<div aria-live="polite">{verdict && <VerdictBox {...verdict} />}</div>
					<TryLog tries={tries} note={version === "leaky" ? "Server menjawab semuanya, sebanyak apa pun." : "429 artinya server berhenti melayani. PIN yang benar pun ikut ditolak dulu."} />
				</div>
			)}
		</Lab>
	);
}
