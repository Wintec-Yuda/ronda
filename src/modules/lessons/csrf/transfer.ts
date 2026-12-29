import { z } from "zod";

export const START_BALANCE = 250000;
export const STOLEN_AMOUNT = 200000;
export const THIEF = "Penyerang";

/** visit: satu putaran latihan, supaya saldonya selalu mulai dari awal. */
const visit = z.uuid();
export const visitInput = z.object({ visit });
export const prizeInput = z.object({ version: z.enum(["leaky", "safe"]), visit });
export const transferInput = prizeInput.extend({ to: z.enum(["Ani", THIEF]), amount: z.coerce.number().int().min(1).max(START_BALANCE) });
export type TransferInput = z.infer<typeof transferInput>;
export type Version = TransferInput["version"];

export type Attempt = { to: string; amount: number; origin: string; ownOrigin: string; isAccepted: boolean };
export type TransferState = { balance: number; last: Attempt | null };

export const TRANSFER_PATH = "/api/local/lessons/csrf/transfer";
export const prizePath = (version: Version, id: string) => `/api/local/lessons/csrf/prize?version=${version}&visit=${id}`;
