import { z } from "zod";
import { type Endpoint, type LoginConfig, PERSONAS } from "@/modules/check/types";

export const MAX_ENDPOINTS = 100;

const text = (max: number) => z.string("Wajib diisi").trim().min(1, "Wajib diisi").max(max, `Maksimal ${max} huruf`);
const pathField = text(500)
	.regex(/^\/(?!\/)/, "Diawali satu garis miring, misalnya /orders")
	.refine((path) => !/[\s\\#]/.test(path), "Tidak boleh memuat spasi, \\ atau #");

export const loginSchema = z.object({ path: pathField, emailField: text(60), passwordField: text(60), email: text(200) });

export const targetSchema = z.object({ name: text(60), baseUrl: text(200) });
export const targetPatchSchema = z.object({ name: text(60).optional(), baseUrl: text(200).optional(), login: loginSchema.nullable().optional() });

const marker = z
	.string()
	.trim()
	.max(200, "Maksimal 200 huruf")
	.refine((value) => value === "" || value.length >= 4, "Minimal 4 huruf, supaya tidak muncul kebetulan")
	.optional();

export const endpointSchema = z
	.object({
		method: z.enum(["GET", "POST"], "Pilih GET atau POST"),
		path: pathField,
		body: z.string().trim().max(10_000, "Terlalu panjang").optional(),
		sampleId: z.string().trim().max(200, "Maksimal 200 huruf").optional(),
		allowed: z.array(z.enum(PERSONAS)).min(1, "Pilih minimal satu yang boleh melihat"),
		markers: z.object({ ani: marker, budi: marker }).optional(),
		confirmedSafe: z.boolean().optional(),
	})
	.superRefine(({ method, path, body, sampleId, markers }, context) => {
		const fail = (field: string[], message: string) => context.addIssue({ code: "custom", path: field, message });
		if (method === "GET" && body) fail(["body"], "Isi hanya untuk POST");
		if (method === "POST" && body) {
			try {
				JSON.parse(body);
			} catch {
				fail(["body"], 'Bukan JSON yang benar. {id} ditulis di dalam tanda kutip: {"id": "{id}"}');
			}
		}
		if (`${path}${body ?? ""}`.includes("{id}") && !sampleId) fail(["sampleId"], "Isi contoh id milik Ani");
		for (const [owner, value] of Object.entries(markers ?? {})) {
			// Server sering mengulang isi permintaan di pesan error, dan itu bukan kebocoran.
			if (value && [path, body, sampleId].some((part) => part?.includes(value))) fail(["markers", owner], "Pilih teks yang tidak ada di alamat, isi, atau contoh id");
		}
	});

export const importSchema = z.object({ endpoints: z.array(z.unknown(), "Harus berupa daftar").min(1, "Daftarnya kosong").max(MAX_ENDPOINTS, `Maksimal ${MAX_ENDPOINTS} alamat`), confirmedSafe: z.boolean().optional() });

export type EndpointInput = z.infer<typeof endpointSchema>;
export type StoredEndpoint = Endpoint & { confirmedSafe: boolean };
export type Target = { id: string; name: string; baseUrl: string; login: LoginConfig | null; createdAt: string; endpoints: StoredEndpoint[] };

const header = z
	.string()
	.trim()
	.regex(/^[A-Za-z0-9-]{1,60}$/, "Hanya huruf, angka, dan tanda hubung")
	.refine((name) => !["host", "content-length", "connection", "transfer-encoding"].includes(name.toLowerCase()), "Header ini tidak bisa diisi");
const headerValue = z
	.string()
	.trim()
	.min(1, "Wajib diisi")
	.max(8000, "Terlalu panjang")
	.regex(/^[\x20-\x7e]+$/, "Hanya huruf dan tanda biasa, dalam satu baris");
const credential = z.object({ header, value: headerValue });

export const secretsSchema = z.object({
	ani: credential.optional(),
	budi: credential.optional(),
	admin: credential.nullable().optional(),
	shared: credential.nullable().optional(),
});
export type Credential = z.infer<typeof credential>;
export type Secrets = { ani?: Credential; budi?: Credential; admin?: Credential; shared?: Credential };
export type SecretStatus = Record<keyof Secrets, boolean>;
