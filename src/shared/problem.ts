import { z } from "zod";

const PROBLEMS = {
	wrong_origin: [403, "Permintaan ini bukan dari halaman Ronda"],
	not_found: [404, "Tidak ditemukan"],
	run_in_progress: [409, "Pemeriksaan sedang berjalan. Hentikan dulu atau tunggu selesai."],
	no_run: [409, "Tidak ada pemeriksaan yang berjalan"],
	duplicate_target: [409, "Target dengan alamat ini sudah ada"],
	duplicate_endpoint: [409, "Alamat dengan contoh id yang sama sudah ada"],
	validation_failed: [422, "Ada isian yang salah"],
	online_read_only: [422, "API online hanya boleh dibaca"],
	not_proven: [422, "Buktikan dulu bahwa server online ini milikmu"],
	ai_not_ready: [422, "GEMINI_API_KEY belum diisi di .env.local"],
	ai_busy: [409, "AI masih bekerja. Tunggu atau batalkan dulu."],
	ai_no_plan: [409, "Tidak ada rencana yang menunggu persetujuan"],
	account_in_use: [409, "Akun ini masih dipakai"],
	confirm_safe_needed: [422, "Pastikan dulu bahwa membuka alamat ini tidak mengubah data"],
	not_ready: [422, "Isi dulu minimal satu akun dan satu alamat"],
	internal_error: [500, "Ada kesalahan di Ronda. Rinciannya ada di terminal."],
} as const satisfies Record<string, readonly [number, string]>;

export type ProblemCode = keyof typeof PROBLEMS;

export class Problem extends Error {
	constructor(
		readonly code: ProblemCode,
		readonly errors?: Record<string, string>,
		readonly detail?: string,
	) {
		super(code);
	}

	toResponse(): Response {
		const [status, title] = PROBLEMS[this.code];
		const body = { type: "about:blank", title: this.detail ?? title, status, code: this.code, errors: this.errors };
		return Response.json(body, { status, headers: { "content-type": "application/problem+json", "cache-control": "no-store" } });
	}
}

export function parseInput<T>(schema: z.ZodType<T>, input: unknown): T {
	const result = schema.safeParse(input);
	if (result.success) return result.data;
	const errors: Record<string, string> = {};
	for (const { path, message } of result.error.issues) errors[path.join(".") || "form"] ??= message;
	throw new Problem("validation_failed", errors);
}
