import { isOnlineTarget, proofUrl } from "@/modules/target/proof-url";
import type { Target } from "@/modules/target/target.schema";
import { getTarget, markProven } from "@/modules/target/target.service";
import { Problem } from "@/shared/problem";
import { createHttpSender, TargetUnreachable } from "./http-sender";

/** Membaca file bukti tanpa token apa pun. */
async function findProblem({ baseUrl, proof }: Target): Promise<string | null> {
	const url = new URL(proofUrl(baseUrl));
	const send = createHttpSender({ baseUrl: url.origin, secrets: { accounts: {} }, signal: AbortSignal.timeout(15_000) });
	try {
		const { status, body, problem } = await send({ persona: "guest", method: "GET", path: url.pathname });
		if (problem) return "Server tidak menjawab dengan benar. Coba lagi.";
		if (status !== 200) return `File bukti belum ada: server membalas ${status}.`;
		return body.trim() === proof.code ? null : "File bukti ada, tapi isinya berbeda dari kode di sini.";
	} catch (error) {
		if (error instanceof TargetUnreachable) return "Domain ini tidak bisa dihubungi, atau mengarah ke jaringan lokal.";
		throw error;
	}
}

/** Dicek ulang setiap kali memeriksa, supaya bukti lama tidak berlaku untuk pemilik baru. */
export async function assertProven(target: Target): Promise<void> {
	if (!isOnlineTarget(target.baseUrl)) return;
	const problem = await findProblem(target);
	await markProven(target.id, problem === null);
	if (problem) throw new Problem("not_proven", undefined, problem);
}

export async function prove(targetId: string): Promise<Target> {
	await assertProven(await getTarget(targetId));
	return getTarget(targetId);
}
