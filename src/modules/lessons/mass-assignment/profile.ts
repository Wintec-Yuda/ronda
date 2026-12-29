import { z } from "zod";
import { type FlatBody, flatBody } from "../flat-body";

export const profileInput = z.object({ version: z.enum(["leaky", "safe"]), body: flatBody });
export type ProfileInput = z.infer<typeof profileInput>;

/** Yang memang boleh diubah pemiliknya. */
export const editable = z.object({ name: z.string().max(60).optional(), address: z.string().max(200).optional() });
export const isEditable = (key: string) => key in editable.shape;

export const PROFILE = { name: "Budi", address: "Jalan Contoh 12", role: "pembeli", balance: 250000 };
export type ProfileKey = keyof typeof PROFILE;
export type ProfileReply = { profile: Record<ProfileKey, FlatBody[string]>; saved: string[]; ignored: string[] };

export const ATTACKS = {
	role: '{ "address": "Jalan Baru 5", "role": "admin" }',
	balance: '{ "address": "Jalan Baru 5", "balance": 9000000 }',
};
