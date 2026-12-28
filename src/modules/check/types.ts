export const PERSONAS = ["ani", "budi", "admin", "guest"] as const;
export type Persona = (typeof PERSONAS)[number];
export const PERSONA_LABELS: Record<Persona, string> = { ani: "Ani", budi: "Budi", admin: "Admin", guest: "Tamu" };

export type Endpoint = {
	id: string;
	method: "GET" | "POST";
	path: string;
	/** JSON, hanya untuk POST. Boleh memuat {id}. */
	body?: string;
	sampleId?: string;
	allowed: Persona[];
	markers?: { ani?: string; budi?: string };
};

export type LoginConfig = { path: string; emailField: string; passwordField: string; email: string };

export type CheckRequest = { persona: Persona; method: "GET" | "POST"; path: string; body?: string };
export type Reply = { status: number; body: string; location?: string; problem?: "timeout" | "too_large" | "network" };
export type Send = (request: CheckRequest) => Promise<Reply>;

export type Access = "open" | "empty" | "denied" | "unclear";
export const ACCESS_LABELS: Record<Access, string> = { open: "bisa", empty: "kosong", denied: "ditolak", unclear: "tidak jelas" };

export type FindingSlug = "other-users-data" | "guest-access" | "exposed-fields" | "login-limit" | "error-details";
/** detail hanya berisi nama kolom atau jenis bocoran, tidak pernah isinya. */
export type Finding = { slug: FindingSlug; persona?: Persona; detail: string };

export type Verdict = "leaky" | "unclear" | "safe" | "not_checked";
export const VERDICT_LABELS: Record<Verdict, string> = { leaky: "Bocor", unclear: "Belum jelas", safe: "Aman", not_checked: "Tidak diperiksa" };

export type CheckResult = {
	endpointId: string | null;
	label: string;
	allowed: Persona[];
	access: Partial<Record<Persona, Access>>;
	verdict: Verdict;
	findings: Finding[];
	reason?: string;
};
