import { randomUUID } from "node:crypto";
import type { z } from "zod";
import { parseInput, Problem } from "@/shared/problem";
import { toLocalBaseUrl } from "./local-url";
import { readSecrets, readTargets, updateSecrets, updateTargets } from "./target.repository";
import { type EndpointInput, endpointSchema, MAX_ENDPOINTS, type SecretStatus, type secretsSchema, type StoredEndpoint, type Target, type targetPatchSchema } from "./target.schema";

const RISKY_PATH = /cron|reset|delete|remove|logout|log-out|sign-?out|hapus|keluar/i;

export const listTargets = readTargets;

export async function getTarget(id: string): Promise<Target> {
	const target = (await readTargets()).find((item) => item.id === id);
	if (!target) throw new Problem("not_found");
	return target;
}

function change<R>(id: string, work: (target: Target, all: Target[]) => R): Promise<R> {
	return updateTargets((targets) => {
		const target = targets.find((item) => item.id === id);
		if (!target) throw new Problem("not_found");
		return work(target, targets);
	});
}

function rejectSameUrl(targets: Target[], baseUrl: string, ownId?: string) {
	if (targets.some((item) => item.baseUrl === baseUrl && item.id !== ownId)) throw new Problem("duplicate_target", { baseUrl: "Alamat ini sudah terdaftar" });
}

export function createTarget(input: { name: string; baseUrl: string }, ownHost: string | null): Promise<Target> {
	const baseUrl = toLocalBaseUrl(input.baseUrl, ownHost);
	return updateTargets((targets) => {
		rejectSameUrl(targets, baseUrl);
		const target: Target = { id: randomUUID(), name: input.name, baseUrl, login: null, createdAt: new Date().toISOString(), endpoints: [] };
		targets.push(target);
		return target;
	});
}

export function updateTarget(id: string, input: z.infer<typeof targetPatchSchema>, ownHost: string | null): Promise<Target> {
	const baseUrl = input.baseUrl === undefined ? undefined : toLocalBaseUrl(input.baseUrl, ownHost);
	return change(id, (target, all) => {
		if (baseUrl) rejectSameUrl(all, baseUrl, id);
		if (input.name) target.name = input.name;
		if (baseUrl) target.baseUrl = baseUrl;
		if (input.login !== undefined) target.login = input.login;
		return target;
	});
}

export async function deleteTarget(id: string): Promise<void> {
	await getTarget(id);
	// Token dihapus lebih dulu, supaya tidak tertinggal kalau langkah berikutnya gagal.
	await deleteSecrets(id);
	await change(id, (target, all) => void all.splice(all.indexOf(target), 1));
}

function toEndpoint(id: string, input: EndpointInput): StoredEndpoint {
	const { method, path, allowed } = input;
	if ((method === "POST" || RISKY_PATH.test(path)) && !input.confirmedSafe) {
		throw new Problem("confirm_safe_needed", { confirmedSafe: "Centang dulu kalau alamat ini memang hanya membaca data" });
	}
	const usesId = `${path}${input.body ?? ""}`.includes("{id}");
	const markers = { ani: input.markers?.ani || undefined, budi: input.markers?.budi || undefined };
	return { id, method, path, body: input.body || undefined, sampleId: usesId ? input.sampleId : undefined, allowed: [...new Set(allowed)], markers, confirmedSafe: input.confirmedSafe ?? false };
}

const keyOf = ({ method, path, body, sampleId }: StoredEndpoint) => JSON.stringify([method, path, body, sampleId]);

export function saveEndpoint(targetId: string, input: EndpointInput, endpointId?: string): Promise<StoredEndpoint> {
	return change(targetId, ({ endpoints }) => {
		const index = endpoints.findIndex((item) => item.id === endpointId);
		if (endpointId && index < 0) throw new Problem("not_found");
		if (!endpointId && endpoints.length >= MAX_ENDPOINTS) throw new Problem("validation_failed", { path: `Maksimal ${MAX_ENDPOINTS} alamat per target` });
		const endpoint = toEndpoint(endpointId ?? randomUUID(), input);
		if (endpoints.some((item) => item.id !== endpoint.id && keyOf(item) === keyOf(endpoint))) throw new Problem("duplicate_endpoint", { path: "Alamat ini sudah ada" });
		if (index < 0) endpoints.push(endpoint);
		else endpoints[index] = endpoint;
		return endpoint;
	});
}

/** Semua masuk atau tidak sama sekali. Yang sudah ada dilewati. */
export function importEndpoints(targetId: string, rows: unknown[], confirmedSafe: boolean): Promise<{ added: number; skipped: number }> {
	const errors: Record<string, string> = {};
	const parsed = rows.flatMap((row, index) => {
		try {
			// Kepastian "hanya membaca" datang dari centang pemilik, bukan dari isi daftar yang ditulis AI.
			return [toEndpoint(randomUUID(), { ...parseInput(endpointSchema, row), confirmedSafe })];
		} catch (error) {
			if (!(error instanceof Problem)) throw error;
			const [field, message] = Object.entries(error.errors ?? {})[0] ?? ["", "tidak bisa dibaca"];
			if (error.code === "confirm_safe_needed") errors.confirmedSafe ??= "Ada alamat POST atau yang namanya mencurigakan. Periksa daftarnya, lalu centang ini";
			else errors[`row-${index + 1}`] = `Baris ${index + 1}, ${field}: ${message}`;
			return [];
		}
	});
	if (Object.keys(errors).length > 0) throw new Problem(errors.confirmedSafe && Object.keys(errors).length === 1 ? "confirm_safe_needed" : "validation_failed", errors);
	return change(targetId, ({ endpoints }) => {
		const known = new Set(endpoints.map(keyOf));
		const fresh = parsed.filter((endpoint) => !known.has(keyOf(endpoint)) && known.add(keyOf(endpoint)));
		if (endpoints.length + fresh.length > MAX_ENDPOINTS) throw new Problem("validation_failed", { endpoints: `Maksimal ${MAX_ENDPOINTS} alamat per target` });
		endpoints.push(...fresh);
		return { added: fresh.length, skipped: parsed.length - fresh.length };
	});
}

export function deleteEndpoint(targetId: string, endpointId: string): Promise<void> {
	return change(targetId, ({ endpoints }) => {
		const index = endpoints.findIndex((item) => item.id === endpointId);
		if (index < 0) throw new Problem("not_found");
		endpoints.splice(index, 1);
	});
}

export async function getSecretStatus(targetId: string): Promise<SecretStatus> {
	const { ani, budi, admin, shared } = await readSecrets(targetId);
	return { ani: Boolean(ani), budi: Boolean(budi), admin: Boolean(admin), shared: Boolean(shared) };
}

/** Yang tidak dikirim tidak berubah. null berarti dihapus. */
export async function saveSecrets(targetId: string, input: z.infer<typeof secretsSchema>): Promise<void> {
	await getTarget(targetId);
	await updateSecrets((file) => {
		const secrets = (file[targetId] ??= {});
		for (const name of ["ani", "budi", "admin", "shared"] as const) {
			const value = input[name];
			if (value === null) delete secrets[name];
			else if (value) secrets[name] = value;
		}
	});
}

export async function deleteSecrets(targetId: string): Promise<void> {
	await getTarget(targetId);
	await updateSecrets((file) => void delete file[targetId]);
}

export { readSecrets as readSecretsForRun };
