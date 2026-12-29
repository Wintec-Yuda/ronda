import { z } from "zod";

export const addressInput = z.object({ version: z.enum(["leaky", "safe"]), address: z.string().max(200) });
export type AddressInput = z.infer<typeof addressInput>;
export type Version = AddressInput["version"];

export const ADDRESSES = { reviews: "/api/ulasan", env: "/.env", error: "/api/ulasan?produk=abc" };
export const openPath = (version: Version, address: string) => `/api/local/lessons/data-exposure?${new URLSearchParams({ version, address })}`;

/** Yang memang tampil di halaman produk. */
export type Review = { name: string; stars: number; text: string };

const SECRETS = /^\s*"(email|phone|address|passwordHash|query|file)":|^\w+_(PASSWORD|KEY)=/;
/** Baris jawaban yang seharusnya tidak pernah sampai ke pengunjung. */
export const isSecretLine = (line: string) => SECRETS.test(line);
