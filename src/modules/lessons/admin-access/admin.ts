import { z } from "zod";

export const PEOPLE = { Budi: "pembeli", Sari: "admin" } as const;
export type Person = keyof typeof PEOPLE;

export const PRODUCT = { name: "Kopi Susu", price: 18000 };
export const ADMIN_ADDRESS = "/admin/users";

/** person: siapa yang sedang masuk. Di toko sungguhan, server membacanya dari sesi login, bukan dari kiriman. */
const who = { version: z.enum(["leaky", "safe"]), person: z.enum(["Budi", "Sari"]) };
export const adminInput = z.discriminatedUnion("action", [
	z.object({ ...who, action: z.literal("users") }),
	z.object({ ...who, action: z.literal("price"), price: z.number().int().min(0).max(1_000_000) }),
]);
export type AdminInput = z.infer<typeof adminInput>;

export type User = { name: string; email: string; role: string };
/** checks: pertanyaan yang benar-benar diperiksa server, berurutan. */
export type AdminReply = { isAllowed: boolean; checks: { question: string; answer: string }[]; users: User[]; price: number | null };
