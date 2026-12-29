import { z } from "zod";

export const MAX_WRONG = 5;
export const LOCK_MINUTES = 15;

/** visit: satu putaran latihan. Tiap putaran punya hitungan sendiri, supaya latihannya bisa diulang. */
export const attemptInput = z.object({ version: z.enum(["leaky", "safe"]), visit: z.uuid(), pin: z.string().regex(/^\d{4}$/, "PIN-nya 4 angka") });
export type AttemptInput = z.infer<typeof attemptInput>;
export type AttemptResult = "success" | "wrong" | "blocked";
