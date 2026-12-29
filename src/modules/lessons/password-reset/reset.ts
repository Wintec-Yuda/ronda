import { z } from "zod";

export const resetInput = z.object({ version: z.enum(["leaky", "safe"]), code: z.string().trim().min(1).max(200) });
export type ResetInput = z.infer<typeof resetInput>;
export type Version = ResetInput["version"];

/** Satu link reset yang pernah dibuat toko. */
export type Ticket = { owner: "Budi" | "Sari"; ageMinutes: number; isUsed: boolean };
export type ResetReply = { result: "changed" | "unknown" | "used" | "expired"; ticket: Ticket | null };

export const MAX_AGE_MINUTES = 15;

/** Yang diketahui Budi: kode di emailnya sendiri, dan link lama Sari di riwayat browser. Kode acaknya karangan, dibuat dengan randomBytes(32). */
export const KNOWN_CODES = {
	leaky: { own: "1041", old: "1038" },
	safe: { own: "HztJvxdepOlrJw7Kkyv_zo9m4rimxXUX5SaEWVPSbsc", old: "4a3WmhDZG2cUGdzgnarfi9XBx4114g7rAnN3HLpFkOw" },
};
/** Sari meminta reset tepat setelah Budi. */
export const GUESS = "1042";
