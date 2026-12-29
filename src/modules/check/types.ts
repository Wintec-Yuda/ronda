/** Akun uji. Nama dan jumlahnya bebas. seesAll untuk akun yang memang boleh melihat data akun lain, misalnya admin. */
export type Account = { id: string; name: string; seesAll?: boolean };
/** Id sebuah akun, atau "guest" untuk yang tidak login. */
export type Persona = string;
export const GUEST = "guest";
export const GUEST_ACCOUNT: Account = { id: GUEST, name: "Tamu" };
export const nameOf = (accounts: Account[], persona: Persona) => (persona === GUEST ? GUEST_ACCOUNT.name : (accounts.find(({ id }) => id === persona)?.name ?? persona));

/** Kalau tamu boleh melihat, siapa pun boleh. Tanpa ini, pelanggan yang membuka katalog publik dituduh bocor. */
export const whoMaySee = (allowed: Persona[], accounts: Account[]): Persona[] => (allowed.includes(GUEST) ? [...accounts.map(({ id }) => id), GUEST] : allowed);

export type Endpoint = {
	id: string;
	method: "GET" | "POST";
	path: string;
	/** JSON, hanya untuk POST. Boleh memuat {id}. */
	body?: string;
	sampleId?: string;
	allowed: Persona[];
	/** Teks yang hanya ada di data satu akun, per id akun. */
	markers?: Record<Persona, string | undefined>;
};

export type LoginConfig = { path: string; emailField: string; passwordField: string; email: string };

export type CheckRequest = { persona: Persona; method: "GET" | "POST"; path: string; body?: string; origin?: string };
export type Reply = { status: number; body: string; location?: string; cors?: { origin: string; credentials: boolean }; problem?: "timeout" | "too_large" | "network" };
export type Send = (request: CheckRequest) => Promise<Reply>;

export type Access = "open" | "empty" | "denied" | "unclear";
export const ACCESS_LABELS: Record<Access, string> = { open: "bisa", empty: "kosong", denied: "ditolak", unclear: "tidak jelas" };

export type FindingSlug = "other-users-data" | "guest-access" | "exposed-fields" | "login-limit" | "error-details" | "open-cors";
/** detail hanya berisi nama kolom atau jenis bocoran, tidak pernah isinya. */
export type Finding = { slug: FindingSlug; persona?: Persona; detail: string; proof?: Proof };
/** Permintaan yang memperlihatkan temuannya, supaya bisa diulang sendiri. Tidak memuat token atau isi balasan. */
export type Proof = { persona: Persona; method: "GET" | "POST"; path: string; body?: string; origin?: string; status: number };

export type Verdict = "leaky" | "unclear" | "safe" | "not_checked";
export const VERDICT_LABELS: Record<Verdict, string> = { leaky: "Bocor", unclear: "Belum jelas", safe: "Aman", not_checked: "Tidak diperiksa" };

export type CheckResult = {
	endpointId: string | null;
	label: string;
	allowed: Persona[];
	access: Record<Persona, Access | undefined>;
	verdict: Verdict;
	findings: Finding[];
	reason?: string;
};
