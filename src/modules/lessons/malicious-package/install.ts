import { z } from "zod";

export const installInput = z.object({ version: z.enum(["leaky", "safe"]), command: z.string().trim().min(1).max(200) });
export type InstallInput = z.infer<typeof installInput>;
export type Version = InstallInput["version"];

export const MIN_AGE_DAYS = 7;

export type InstallReply = {
	result: "installed" | "too_new" | "unknown" | "bad_command";
	/** Paket yang dipilih, kalau ada. */
	picked: { name: string; version: string; ageDays: number; isMalicious: boolean } | null;
	/** Versi lebih baru yang dilewati karena umurnya belum cukup. */
	skippedVersion: string | null;
	script: "none" | "ran" | "blocked";
	stolen: string | null;
};

/** Semua nama paket ini karangan. */
export const COMMANDS = { normal: "npm install toko-tanggal", typo: "npm install toko-tangal", update: "npm install toko-rupiah" };
