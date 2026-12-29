import { z } from "zod";

export const orderInput = z.object({ version: z.enum(["leaky", "safe"]), id: z.string().regex(/^\d{1,4}$/, "Nomornya 1 sampai 4 angka").transform(Number) });
export type OrderInput = z.infer<typeof orderInput>;

/** Di latihan ini yang masuk selalu Budi. */
export const LOGGED_IN = "Budi";

/** Dipakai server untuk menjalankan, dan halaman untuk menampilkan. Versi bocor memang sengaja lupa mengecek pemiliknya. */
export const LEAKY_SQL = "SELECT * FROM orders WHERE id = ?";
export const SAFE_SQL = "SELECT * FROM orders WHERE id = ? AND owner = ?";

export type Order = { id: number; owner: string; address: string; item: string; total: number };
export const orderPath = (version: OrderInput["version"], id: number) => `/api/local/lessons/idor/${version}/orders/${id}`;

/** Alamat yang diketik pembaca, misalnya /orders/42. */
export function readOrderId(address: string): number | null {
	const match = /^\/orders\/(\d{1,4})$/.exec(address.trim());
	return match ? Number(match[1]) : null;
}
