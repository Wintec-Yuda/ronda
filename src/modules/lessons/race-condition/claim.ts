import { z } from "zod";

/** Lima cukup untuk memperlihatkan celahnya, dan jauh dari membanjiri server. */
export const BURST = 5;
export const START_BALANCE = 100000;
export const VOUCHER_AMOUNT = 50000;
export const SHOES_PRICE = 100000;

/** visit: satu putaran latihan, supaya saldonya selalu mulai dari awal. */
const visit = z.uuid();
export const visitInput = z.object({ visit });
export const claimInput = z.object({ version: z.enum(["leaky", "safe"]), action: z.enum(["voucher", "shoes"]), visit, number: z.number().int().min(1).max(BURST) });
export type ClaimInput = z.infer<typeof claimInput>;

export type LogEntry = { number: number; event: "checked" | "accepted" | "refused" };
/** accepted: berapa kali vouchernya terpakai, atau berapa sepatu yang didapat. */
export type ClaimState = { balance: number; accepted: number; log: LogEntry[] };

export const CLAIM_PATH = "/api/local/lessons/race-condition";
