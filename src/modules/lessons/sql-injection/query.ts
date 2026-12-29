import { z } from "zod";

/** Dipakai server untuk menjalankan, dan halaman untuk menampilkan. Jadi yang terlihat sama dengan yang dijalankan. */
const START = "SELECT name, price FROM products WHERE is_public = 1 AND name LIKE ";
export const LEAKY_SQL = { before: `${START}'%`, after: "%'" };
export const SAFE_SQL = `${START}'%' || ? || '%'`;

export const searchInput = z.object({ version: z.enum(["leaky", "safe"]), text: z.string().max(200, "Maksimal 200 huruf") });
export type SearchInput = z.infer<typeof searchInput>;

/** secret: produk yang belum diumumkan. user: isi tabel pengguna, yang tidak ada hubungannya dengan pencarian. */
export type SearchRow = { name: string; price: string; leak: "secret" | "user" | null };
export type SearchReply = { rows: SearchRow[]; error: string | null };
