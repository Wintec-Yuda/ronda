"use client";

import { useState } from "react";
import { Button } from "./ui";

export function CopyButton({ text, label }: { text: string; label: string }) {
	const [state, setState] = useState<"idle" | "copied" | "failed">("idle");
	async function copy() {
		try {
			await navigator.clipboard.writeText(text);
			setState("copied");
		} catch {
			setState("failed");
		}
		setTimeout(() => setState("idle"), 2500);
	}
	return (
		<Button look="secondary" onClick={copy}>
			<span aria-live="polite">{state === "copied" ? "Tersalin" : state === "failed" ? "Gagal menyalin, pilih teksnya manual" : label}</span>
		</Button>
	);
}
