"use client";

import { useState } from "react";
import { changeName, type OpenInput, type OpenReply, readPayload } from "@/modules/lessons/token/token";
import { Button } from "../ui";
import { FactList, Lab, LabForm, Received, Typed, type Verdict, VerdictBox } from "./lab";

export type Kind = "original" | "forged" | "expired";
type Sent = { token: string; isChanged: boolean; reply: OpenReply };

const API = "/api/local/lessons/token";
const OFFLINE = "Toko contoh tidak menjawab. Pastikan Ronda dinyalakan dengan npm run local, lalu coba lagi.";

async function call<T>(url: string, init?: RequestInit): Promise<T> {
	const response = await fetch(url, init);
	if (!response.ok) throw new Error();
	return response.json();
}

function explain({ token, isChanged, reply }: Sent, kind: Kind): Verdict {
	const name = readPayload(token)?.name;
	if (reply.reason === "signature") return { tone: "safe", text: "Tertahan. Isinya berubah, jadi tanda tangannya tidak cocok lagi." };
	if (reply.reason === "expired") return { tone: "safe", text: "Tertahan. Tanda tangannya asli, tapi masa berlakunya sudah habis." };
	if (reply.reason === "unknown") return { tone: "plain", text: `Tidak ada pengguna bernama “${name}”. Coba Ani.` };
	if (isChanged) return { tone: "leak", text: `Bocor! Kamu masuk sebagai ${name}, tanpa tahu password-nya.` };
	if (kind === "expired") return { tone: "leak", text: "Bocor! Token yang habis kemarin masih diterima." };
	return { tone: "plain", text: "Tokennya asli. Akun Budi terbuka, dan itu wajar." };
}

const NOTES: Record<OpenInput["version"], string> = {
	leaky: "Yang kuning adalah isi token. Kelihatannya acak, tapi siapa pun bisa membaca dan mengubahnya.",
	safe: "Yang kuning adalah isi token. Server mencocokkannya dengan tanda tangan di bagian paling belakang.",
};

/** Budi mendapat token, tokennya bisa diubah, lalu dikirim ke toko. */
export function TokenLab({ version, kind, submitLabel }: { version: OpenInput["version"]; kind: Kind; submitLabel: string }) {
	const [sent, setSent] = useState<Sent | null>(null);
	const [state, setState] = useState<"idle" | "busy" | "failed">("idle");

	async function send(name: string) {
		setState("busy");
		try {
			const { token: original } = await call<{ token: string }>(kind === "expired" ? `${API}?expired` : API);
			const isChanged = readPayload(original)?.name !== name;
			const token = isChanged ? changeName(original, name) : original;
			const reply = await call<OpenReply>(API, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ version, token }) });
			setSent({ token, isChanged, reply });
			setState("idle");
		} catch {
			setState("failed");
		}
	}

	const payload = sent && readPayload(sent.token);
	const [header, content, signature] = sent?.token.split(".") ?? [];
	const account = sent?.reply.account;
	const error = state === "failed" ? OFFLINE : null;
	return (
		<Lab>
			{kind === "forged" ? (
				<LabForm label="Ganti nama di dalam token Budi" start="Ani" submitLabel={submitLabel} isBusy={state === "busy"} error={error} onSend={(name) => void send(name.trim())} />
			) : (
				<div className="flex flex-wrap items-center justify-between gap-4 p-5">
					<div>
						<p className="font-semibold">{kind === "expired" ? "Token lama Budi" : "Toko Contoh"}</p>
						<p className="mt-1 text-muted">{kind === "expired" ? "Tertinggal di komputer warnet, habis kemarin." : "Masuk memakai password Budi."}</p>
					</div>
					<Button type="button" disabled={state === "busy"} onClick={() => void send("Budi")} className="min-h-12 px-6 text-base">
						{submitLabel}
					</Button>
					{error && (
						<p role="alert" className="basis-full text-leak">
							{error}
						</p>
					)}
				</div>
			)}
			<div aria-live="polite">
				{sent && payload && (
					<div className="space-y-5 border-t border-line p-5">
						<VerdictBox {...explain(sent, kind)} />
						{account && (
							<div>
								<p className="text-sm font-semibold">Akun yang terbuka</p>
								<FactList
									isStolen={sent.isChanged || kind === "expired"}
									facts={[
										["Nama", account.name],
										["Email", account.email],
										["Saldo", `Rp${account.balance.toLocaleString("id-ID")}`],
									]}
								/>
							</div>
						)}
						<div>
							<p className="text-sm font-semibold">Isi token yang dikirim</p>
							<FactList
								facts={[
									["Nama", payload.name],
									["Berlaku sampai", new Date(payload.exp * 1000).toLocaleString("id-ID", { dateStyle: "medium", timeStyle: "short" })],
									["Tanda tangan", sent.isChanged ? "masih yang lama, untuk Budi" : "asli dari server"],
								]}
							/>
						</div>
						<Received title="Bentuk aslinya" note={NOTES[version]}>
							<span className="break-all">
								{header}.<Typed>{content}</Typed>.{signature}
							</span>
						</Received>
					</div>
				)}
			</div>
		</Lab>
	);
}
