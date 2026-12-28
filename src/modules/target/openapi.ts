import { GUEST } from "@/modules/check/types";
import type { DraftEndpoint } from "./draft";

type Json = Record<string, unknown>;
const isObject = (value: unknown): value is Json => typeof value === "object" && value !== null && !Array.isArray(value);

export class OpenApiError extends Error {}

/** Membaca OpenAPI 3 atau Swagger 2 berbentuk JSON. Hanya GET. Yang butuh lebih dari satu isian tanpa contoh dilewati. */
export function readOpenApi(text: string, accounts: string[]): { rows: DraftEndpoint[]; skipped: string[] } {
	let doc: unknown;
	try {
		doc = JSON.parse(text);
	} catch {
		throw new OpenApiError("Ini bukan JSON. Kalau dokumennya YAML, ubah dulu ke JSON.");
	}
	if (!isObject(doc) || !isObject(doc.paths)) throw new OpenApiError("Ini bukan dokumen OpenAPI: bagian paths tidak ada.");
	const root = doc;
	const prefix = readPrefix(root);
	const rows: DraftEndpoint[] = [];
	const skipped: string[] = [];
	for (const [path, item] of Object.entries(doc.paths)) {
		if (!isObject(item) || !isObject(item.get)) continue;
		const operation = item.get;
		const filled = fillParameters(`${prefix}${path}`, [...listOf(item.parameters), ...listOf(operation.parameters)].map((parameter) => resolve(root, parameter)));
		if (!filled) {
			skipped.push(path);
			continue;
		}
		// security: [] berarti dokumennya sendiri menyebut alamat ini publik.
		const isPublic = Array.isArray(operation.security) && operation.security.length === 0;
		const note = [operation.summary, operation.description].find((value) => typeof value === "string" && value.trim() !== "");
		rows.push({ method: "GET", ...filled, allowed: isPublic ? [...accounts, GUEST] : [], note: typeof note === "string" ? note.trim().slice(0, 140) : undefined });
	}
	return { rows, skipped };
}

const listOf = (value: unknown): unknown[] => (Array.isArray(value) ? value : []);

function readPrefix(doc: Json): string {
	const server = listOf(doc.servers)[0];
	const raw = typeof doc.basePath === "string" ? doc.basePath : isObject(server) && typeof server.url === "string" ? server.url : "";
	try {
		return new URL(raw, "http://localhost").pathname.replace(/\/+$/, "");
	} catch {
		return "";
	}
}

function resolve(root: Json, value: unknown): Json {
	if (!isObject(value)) return {};
	if (typeof value.$ref !== "string") return value;
	const found = value.$ref.replace(/^#\//, "").split("/").reduce<unknown>((part, key) => (isObject(part) ? part[key.replaceAll("~1", "/").replaceAll("~0", "~")] : undefined), root);
	return isObject(found) && !found.$ref ? found : {};
}

function exampleOf(parameter: Json): string | undefined {
	const schema = isObject(parameter.schema) ? parameter.schema : {};
	const first = isObject(parameter.examples) ? Object.values(parameter.examples)[0] : undefined;
	const value = parameter.example ?? (isObject(first) ? first.value : undefined) ?? schema.example ?? schema.default ?? listOf(schema.enum ?? parameter.enum)[0];
	return typeof value === "string" || typeof value === "number" || typeof value === "boolean" ? String(value) : undefined;
}

/** Bagian path pertama menjadi {id}. Yang lain diisi contohnya dari dokumen. */
function fillParameters(path: string, parameters: Json[]): Pick<DraftEndpoint, "path" | "sampleId"> | null {
	const byName = new Map(parameters.map((parameter) => [`${parameter.in}:${parameter.name}`, parameter]));
	const names = [...path.matchAll(/\{([^}]+)\}/g)].map((match) => match[1]);
	const main = names.at(-1);
	let result = path;
	let sampleId: string | undefined;
	for (const name of names) {
		const example = exampleOf(byName.get(`path:${name}`) ?? {});
		if (name === main) {
			result = result.replace(`{${name}}`, "{id}");
			sampleId = example;
		} else if (example === undefined) return null;
		else result = result.replace(`{${name}}`, encodeURIComponent(example));
	}
	const query = new URLSearchParams();
	for (const parameter of byName.values()) {
		if (parameter.in !== "query" || parameter.required !== true) continue;
		const example = exampleOf(parameter);
		if (example === undefined) return null;
		query.set(String(parameter.name), example);
	}
	return { path: query.size > 0 ? `${result}?${query}` : result, sampleId };
}
