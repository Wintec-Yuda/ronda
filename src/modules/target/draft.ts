import type { Persona } from "@/modules/check/types";

/** Usulan alamat dari OpenAPI atau AI. Baru disimpan setelah ditinjau pemakainya. */
export type DraftEndpoint = { method: "GET" | "POST"; path: string; body?: string; sampleId?: string; allowed: Persona[]; markers?: Record<Persona, string>; note?: string };
