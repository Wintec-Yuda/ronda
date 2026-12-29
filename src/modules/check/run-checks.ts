import { judgeAccess } from "./judge-access";
import { findErrorDetails, findSecretFields } from "./scan-reply";
import { type Account, type CheckResult, type Endpoint, type Finding, GUEST, type LoginConfig, type Persona, type Proof, type Reply, type Send, whoMaySee } from "./types";

export const LOGIN_ATTEMPTS = 10;
export const BAD_ID = "bukan-angka";
/** Situs karangan. Akhiran .example tidak pernah bisa didaftarkan siapa pun. */
export const FOREIGN_ORIGIN = "https://situs-lain.example";

export type CheckPlan = { endpoints: Endpoint[]; login?: LoginConfig; accounts: Account[]; cors?: boolean };
export type CheckOptions = { send: Send; onProgress?: (done: number, total: number) => void; signal?: AbortSignal };

const hasId = ({ path, body }: Endpoint) => path.includes("{id}") || Boolean(body?.includes("{id}"));

export function fillId(endpoint: Endpoint, id = endpoint.sampleId ?? ""): { path: string; body?: string } {
	// Id di dalam body ikut di-escape, supaya JSON-nya tetap utuh.
	const inBody = JSON.stringify(id).slice(1, -1);
	return { path: endpoint.path.replaceAll("{id}", () => encodeURIComponent(id)), body: endpoint.body?.replaceAll("{id}", () => inBody) };
}

export async function runChecks({ endpoints, login, accounts, cors }: CheckPlan, { send, onProgress, signal }: CheckOptions): Promise<CheckResult[]> {
	const personas: Persona[] = [...accounts.map(({ id }) => id), GUEST];
	const checksCors = Boolean(cors) && endpoints.length > 0;
	const total = endpoints.length + (login ? 1 : 0) + (checksCors ? 1 : 0);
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
	if (checksCors) {
		results.push(await checkCors());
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
		const allowed = whoMaySee(endpoint.allowed, accounts);
		const replies: Record<Persona, Reply> = {};
		for (const persona of personas) replies[persona] = await call({ persona, method, ...target });
		const asked = personas.map((persona) => ({ request: { persona, method, ...target }, reply: replies[persona] }));
		if (needsBadId) {
			const request = { persona: personas[0], method, ...fillId(endpoint, BAD_ID) };
			asked.push({ request, reply: await call(request) });
		}
		const all = asked.map(({ reply }) => reply);
		/** Bukti diambil dari permintaan pertama yang memperlihatkan masalahnya. */
		const proofOf = (index: number): Proof => ({ ...asked[index].request, status: asked[index].reply.status });

		const { access, findings, reason } = judgeAccess({ ...endpoint, allowed }, replies, accounts);
		const fields = all.map(findSecretFields);
		const secret = [...new Set(fields.flatMap((item) => item.secret))];
		const doubtful = [...new Set(fields.flatMap((item) => item.doubtful))];
		const details = [...new Set(all.flatMap(findErrorDetails))];
		const everything: Finding[] = findings.map((finding) => ({ ...finding, proof: proofOf(personas.indexOf(finding.persona as Persona)) }));
		if (secret.length > 0) everything.push({ slug: "exposed-fields", detail: `Kolom ${secret.join(", ")} ikut terkirim`, proof: proofOf(fields.findIndex((item) => item.secret.length > 0)) });
		if (details.length > 0) everything.push({ slug: "error-details", detail: `Pesan error memuat ${details.join(", ")}`, proof: proofOf(all.findIndex((reply) => findErrorDetails(reply).length > 0)) });

		const doubt = doubtful.length > 0 ? `Ada kolom ${doubtful.join(", ")}. Pastikan memang untuk pengguna itu.` : undefined;
		const why = [reason, doubt].filter(Boolean).join(" ") || undefined;
		return {
			endpointId: endpoint.id,
			label: `${method} ${target.path}`,
			allowed,
			access,
			verdict: everything.length > 0 ? "leaky" : why ? "unclear" : "safe",
			findings: everything,
			reason: why,
		};
	}

	/** Cukup satu alamat, karena aturan CORS hampir selalu dipasang untuk seluruh API. Dipilih yang butuh login. */
	async function checkCors(): Promise<CheckResult> {
		const endpoint = endpoints.find(({ allowed }) => !allowed.includes(GUEST)) ?? endpoints[0];
		const persona = endpoint.allowed.find((id) => id !== GUEST) ?? personas[0];
		const target = fillId(endpoint);
		const base = { endpointId: null, label: `Izin situs lain (CORS), dicoba di ${target.path}`, allowed: [], access: {} };
		const request = { persona, method: endpoint.method, ...target, origin: FOREIGN_ORIGIN };
		const { cors: answer, problem, status } = await call(request);
		if (problem) return { ...base, verdict: "unclear", findings: [], reason: "Server tidak menjawab dengan benar." };
		if (answer?.credentials && answer.origin === FOREIGN_ORIGIN) return { ...base, verdict: "leaky", findings: [{ slug: "open-cors", detail: "Situs mana pun boleh membaca balasan memakai sesi pengguna", proof: { ...request, status } }] };
		return { ...base, verdict: "safe", findings: [] };
	}

	async function checkLogin({ path, emailField, passwordField, email }: LoginConfig): Promise<CheckResult> {
		const base = { endpointId: null, label: `POST ${path}`, allowed: [], access: {} };
		for (let attempt = 1; attempt <= LOGIN_ATTEMPTS; attempt++) {
			const body = JSON.stringify({ [emailField]: email, [passwordField]: randomPassword() });
			const reply = await call({ persona: GUEST, method: "POST", path, body });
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
