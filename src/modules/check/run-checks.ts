import { judgeAccess } from "./judge-access";
import { findErrorDetails, findSecretFields } from "./scan-reply";
import type { CheckResult, Endpoint, Finding, LoginConfig, Persona, Reply, Send } from "./types";

export const LOGIN_ATTEMPTS = 10;
export const BAD_ID = "bukan-angka";

export type CheckPlan = { endpoints: Endpoint[]; login?: LoginConfig; personas: Persona[] };
export type CheckOptions = { send: Send; onProgress?: (done: number, total: number) => void; signal?: AbortSignal };

const hasId = ({ path, body }: Endpoint) => path.includes("{id}") || Boolean(body?.includes("{id}"));

export function fillId(endpoint: Endpoint, id = endpoint.sampleId ?? ""): { path: string; body?: string } {
	// Id di dalam body ikut di-escape, supaya JSON-nya tetap utuh.
	const inBody = JSON.stringify(id).slice(1, -1);
	return { path: endpoint.path.replaceAll("{id}", () => encodeURIComponent(id)), body: endpoint.body?.replaceAll("{id}", () => inBody) };
}

export async function runChecks({ endpoints, login, personas }: CheckPlan, { send, onProgress, signal }: CheckOptions): Promise<CheckResult[]> {
	const total = endpoints.length + (login ? 1 : 0);
	const results: CheckResult[] = [];
	const triedBadId = new Set<string>();
	onProgress?.(0, total);

	for (const endpoint of endpoints) {
		const template = `${endpoint.method} ${endpoint.path} ${endpoint.body ?? ""}`;
		const needsBadId = hasId(endpoint) && !triedBadId.has(template);
		if (needsBadId) triedBadId.add(template);
		results.push(await checkEndpoint(endpoint, needsBadId));
		onProgress?.(results.length, total);
	}
	if (login) {
		results.push(await checkLogin(login));
		onProgress?.(results.length, total);
	}
	return results;

	async function call(request: Parameters<Send>[0]): Promise<Reply> {
		signal?.throwIfAborted();
		return send(request);
	}

	async function checkEndpoint(endpoint: Endpoint, needsBadId: boolean): Promise<CheckResult> {
		const { method } = endpoint;
		const target = fillId(endpoint);
		const replies: Partial<Record<Persona, Reply>> = {};
		for (const persona of personas) replies[persona] = await call({ persona, method, ...target });
		const all = Object.values(replies);
		if (needsBadId) all.push(await call({ persona: "ani", method, ...fillId(endpoint, BAD_ID) }));

		const { access, findings, reason } = judgeAccess(endpoint, replies);
		const fields = all.map(findSecretFields);
		const secret = [...new Set(fields.flatMap((item) => item.secret))];
		const doubtful = [...new Set(fields.flatMap((item) => item.doubtful))];
		const details = [...new Set(all.flatMap(findErrorDetails))];
		const everything: Finding[] = [...findings];
		if (secret.length > 0) everything.push({ slug: "exposed-fields", detail: `Kolom ${secret.join(", ")} ikut terkirim` });
		if (details.length > 0) everything.push({ slug: "error-details", detail: `Pesan error memuat ${details.join(", ")}` });

		const doubt = doubtful.length > 0 ? `Ada kolom ${doubtful.join(", ")}. Pastikan memang untuk pengguna itu.` : undefined;
		const why = [reason, doubt].filter(Boolean).join(" ") || undefined;
		return {
			endpointId: endpoint.id,
			label: `${method} ${target.path}`,
			allowed: endpoint.allowed,
			access,
			verdict: everything.length > 0 ? "leaky" : why ? "unclear" : "safe",
			findings: everything,
			reason: why,
		};
	}

	async function checkLogin({ path, emailField, passwordField, email }: LoginConfig): Promise<CheckResult> {
		const base = { endpointId: null, label: `POST ${path}`, allowed: [], access: {} };
		for (let attempt = 1; attempt <= LOGIN_ATTEMPTS; attempt++) {
			const body = JSON.stringify({ [emailField]: email, [passwordField]: randomPassword() });
			const reply = await call({ persona: "guest", method: "POST", path, body });
			if (reply.status === 429) return { ...base, verdict: "safe", findings: [], reason: `Dibatasi pada percobaan ke-${attempt}.` };
			if (![400, 401, 422].includes(reply.status)) {
				const status = reply.problem ? "tidak menjawab dengan benar" : `membalas ${reply.status}`;
				return { ...base, verdict: "unclear", findings: [], reason: `Login ${status} untuk password yang salah. Cek path dan nama kolomnya.` };
			}
		}
		return { ...base, verdict: "leaky", findings: [{ slug: "login-limit", detail: `${LOGIN_ATTEMPTS} percobaan salah tidak dibatasi` }] };
	}
}

function randomPassword(): string {
	return `salah-${Array.from(crypto.getRandomValues(new Uint8Array(12)), (byte) => byte.toString(16).padStart(2, "0")).join("")}`;
}

export function countVerdicts(results: CheckResult[]): Record<CheckResult["verdict"], number> {
	const counts = { leaky: 0, unclear: 0, safe: 0, not_checked: 0 };
	for (const { verdict } of results) counts[verdict]++;
	return counts;
}
