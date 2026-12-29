import { z } from "zod";

/** Kiriman apa adanya, sebelum dipilih. Nama kolomnya bebas, karena itulah yang diserang. */
export const flatBody = z.record(z.string().max(40), z.union([z.string().max(200), z.number(), z.boolean(), z.null()]));
export type FlatBody = z.infer<typeof flatBody>;

/** Tulisan pembaca menjadi kiriman. null kalau bukan JSON yang bisa dikirim. */
export function readBody(text: string): FlatBody | null {
	try {
		return flatBody.safeParse(JSON.parse(text)).data ?? null;
	} catch {
		return null;
	}
}
