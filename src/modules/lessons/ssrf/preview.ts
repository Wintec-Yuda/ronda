import { z } from "zod";

export const previewInput = z.object({ version: z.enum(["leaky", "safe"]), address: z.string().max(200, "Maksimal 200 huruf") });
export type PreviewInput = z.infer<typeof previewInput>;

export const ADDRESSES = {
	normal: "https://kopi.example/",
	internal: "http://localhost:9000/admin",
	cloud: "http://169.254.169.254/latest/meta-data",
	disguised: "http://kucing.example:9000/admin",
};

export type Page = { title: string; lines: string[] };
/** ip: tempat alamat itu sebenarnya berada. isInternal: bukan di internet umum. */
export type PreviewReply = { result: "opened" | "blocked" | "missing" | "invalid"; ip: string | null; isInternal: boolean; page: Page | null };
