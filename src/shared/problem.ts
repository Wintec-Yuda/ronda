import { z } from "zod";

const PROBLEMS = {
	wrong_origin: [403, "Permintaan ini bukan dari halaman Ronda"],
	not_found: [404, "Tidak ditemukan"],
	run_in_progress: [409, "Pemeriksaan sedang berjalan. Hentikan dulu atau tunggu selesai."],
	no_run: [409, "Tidak ada pemeriksaan yang berjalan"],
	duplicate_target: [409, "Target dengan alamat ini sudah ada"],
	duplicate_endpoint: [409, "Alamat dengan contoh id yang sama sudah ada"],
	validation_failed: [422, "Ada isian yang salah"],
	target_not_local: [422, "Hanya server di laptop ini: localhost atau 127.0.0.1"],
	confirm_safe_needed: [422, "Pastikan dulu bahwa membuka alamat ini tidak mengubah data"],
	not_ready: [422, "Token Ani, token Budi, dan minimal satu alamat harus diisi dulu"],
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
