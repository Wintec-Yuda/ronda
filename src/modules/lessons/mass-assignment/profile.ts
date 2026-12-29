import { z } from "zod";

/** Kiriman apa adanya, sebelum dipilih. Nama kolomnya bebas, karena itulah yang diserang. */
const bodySchema = z.record(z.string().max(40), z.union([z.string().max(200), z.number(), z.boolean(), z.null()]));
export type Body = z.infer<typeof bodySchema>;

export const profileInput = z.object({ version: z.enum(["leaky", "safe"]), body: bodySchema });
export type ProfileInput = z.infer<typeof profileInput>;

/** Yang memang boleh diubah pemiliknya. */
export const editable = z.object({ name: z.string().max(60).optional(), address: z.string().max(200).optional() });
export const isEditable = (key: string) => key in editable.shape;

export const PROFILE = { name: "Budi", address: "Jalan Contoh 12", role: "pembeli", balance: 250000 };
export type ProfileKey = keyof typeof PROFILE;
export type ProfileReply = { profile: Record<ProfileKey, Body[string]>; saved: string[]; ignored: string[] };

export const ATTACKS = {
	role: '{ "address": "Jalan Baru 5", "role": "admin" }',
	balance: '{ "address": "Jalan Baru 5", "balance": 9000000 }',
};

/** Tulisan pembaca menjadi kiriman. null kalau bukan JSON yang bisa dikirim. */
export function readBody(text: string): Body | null {
	try {
		return bodySchema.safeParse(JSON.parse(text)).data ?? null;
	} catch {
		return null;
	}
}
