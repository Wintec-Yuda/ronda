import { randomUUID } from "node:crypto";
import type { z } from "zod";
import { type Account, GUEST, nameOf } from "@/modules/check/types";
import { parseInput, Problem } from "@/shared/problem";
import { isOnlineTarget } from "./proof-url";
import { toBaseUrl } from "./target-url";
import { newProof, readSecrets, readTargets, removeSecrets, updateSecrets, updateTargets } from "./target.repository";
import { type accountPatchSchema, type accountSchema, type Credential, type EndpointInput, endpointSchema, MAX_ACCOUNTS, MAX_ENDPOINTS, type SecretStatus, type StoredEndpoint, type Target, type targetPatchSchema } from "./target.schema";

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
	const baseUrl = toBaseUrl(input.baseUrl, ownHost);
	return updateTargets((targets) => {
		rejectSameUrl(targets, baseUrl);
		const target: Target = { id: randomUUID(), name: input.name, baseUrl, login: null, createdAt: new Date().toISOString(), accounts: [], proof: newProof(), endpoints: [] };
		targets.push(target);
		return target;
	});
}

export function updateTarget(id: string, input: z.infer<typeof targetPatchSchema>, ownHost: string | null): Promise<Target> {
	const baseUrl = input.baseUrl === undefined ? undefined : toBaseUrl(input.baseUrl, ownHost);
	return change(id, (target, all) => {
		if (baseUrl) rejectSameUrl(all, baseUrl, id);
		const next = baseUrl ?? target.baseUrl;
		const login = input.login === undefined ? target.login : input.login;
		if (isOnlineTarget(next)) {
			if (input.login) throw new Problem("online_read_only", { "login.path": "Percobaan login hanya untuk server lokal" });
			if (login || target.endpoints.some(({ method }) => method === "POST")) throw new Problem("online_read_only", { baseUrl: "Hapus dulu alamat POST dan pengaturan login. API online hanya boleh dibaca" });
		}
		// Bukti berlaku untuk satu server, jadi pindah server berarti membuktikan ulang.
		if (new URL(next).origin !== new URL(target.baseUrl).origin) target.proof = newProof();
		if (input.name) target.name = input.name;
		if (baseUrl) target.baseUrl = baseUrl;
		if (input.login !== undefined) target.login = input.login;
		return target;
	});
}

export async function deleteTarget(id: string): Promise<void> {
	await getTarget(id);
	// Token dihapus lebih dulu, supaya tidak tertinggal kalau langkah berikutnya gagal.
	await removeSecrets(id);
	await change(id, (target, all) => void all.splice(all.indexOf(target), 1));
}

function toEndpoint(id: string, input: EndpointInput, { accounts, baseUrl }: Pick<Target, "accounts" | "baseUrl">): StoredEndpoint {
	const { method, path, allowed } = input;
	if (method === "POST" && isOnlineTarget(baseUrl)) throw new Problem("online_read_only", { path: "API online hanya diperiksa dengan GET" });
	const unknown = [...allowed, ...Object.keys(input.markers ?? {})].find((persona) => persona !== GUEST && !accounts.some((account) => account.id === persona));
	if (unknown) throw new Problem("validation_failed", { allowed: `Akun "${unknown}" tidak ada di target ini` });
	if ((method === "POST" || RISKY_PATH.test(path)) && !input.confirmedSafe) {
		throw new Problem("confirm_safe_needed", { confirmedSafe: "Centang dulu kalau alamat ini memang hanya membaca data" });
	}
	const usesId = `${path}${input.body ?? ""}`.includes("{id}");
	const markers = Object.fromEntries(Object.entries(input.markers ?? {}).filter(([persona, value]) => value && persona !== GUEST));
	return { id, method, path, body: input.body || undefined, sampleId: usesId ? input.sampleId : undefined, allowed: [...new Set(allowed)], markers, confirmedSafe: input.confirmedSafe ?? false };
}

const keyOf = ({ method, path, body, sampleId }: StoredEndpoint) => JSON.stringify([method, path, body, sampleId]);

export function saveEndpoint(targetId: string, input: EndpointInput, endpointId?: string): Promise<StoredEndpoint> {
	return change(targetId, (target) => {
		const { endpoints } = target;
		const index = endpoints.findIndex((item) => item.id === endpointId);
		if (endpointId && index < 0) throw new Problem("not_found");
		if (!endpointId && endpoints.length >= MAX_ENDPOINTS) throw new Problem("validation_failed", { path: `Maksimal ${MAX_ENDPOINTS} alamat per target` });
		const endpoint = toEndpoint(endpointId ?? randomUUID(), input, target);
		if (endpoints.some((item) => item.id !== endpoint.id && keyOf(item) === keyOf(endpoint))) throw new Problem("duplicate_endpoint", { path: "Alamat ini sudah ada" });
		if (index < 0) endpoints.push(endpoint);
		else endpoints[index] = endpoint;
		return endpoint;
	});
}

/** Daftar dari AI menyebut akun dengan namanya, jadi nama dan id sama-sama diterima. */
function useAccountIds(input: EndpointInput, accounts: Account[]): EndpointInput {
	const toId = (value: string) => {
		const wanted = value.trim().toLowerCase();
		if (wanted === GUEST || wanted === "tamu") return GUEST;
		return (accounts.find(({ name }) => name.toLowerCase() === wanted) ?? accounts.find(({ id }) => id === wanted))?.id ?? value;
	};
	return { ...input, allowed: input.allowed.map(toId), markers: Object.fromEntries(Object.entries(input.markers ?? {}).map(([name, value]) => [toId(name), value])) };
}

/** Semua masuk atau tidak sama sekali. Yang sudah ada dilewati. */
export async function importEndpoints(targetId: string, rows: unknown[], confirmedSafe: boolean): Promise<{ added: number; skipped: number }> {
	const target = await getTarget(targetId);
	const errors: Record<string, string> = {};
	const parsed = rows.flatMap((row, index) => {
		try {
			// Kepastian "hanya membaca" datang dari centang pemilik, bukan dari isi daftar yang ditulis AI.
			return [toEndpoint(randomUUID(), { ...useAccountIds(parseInput(endpointSchema, row), target.accounts), confirmedSafe }, target)];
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
	const { accounts, shared } = await readSecrets(targetId);
	return { shared: Boolean(shared), accounts: Object.fromEntries(Object.keys(accounts).map((id) => [id, true])) };
}

export async function saveSharedHeader(targetId: string, shared: Credential | null): Promise<void> {
	await getTarget(targetId);
	await updateSecrets(targetId, (secrets) => void (secrets.shared = shared ?? undefined));
}

function rejectSameName(accounts: Account[], name: string, ownId?: string) {
	const wanted = name.toLowerCase();
	if ([GUEST, "tamu"].includes(wanted)) throw new Problem("validation_failed", { name: "Tamu sudah selalu ikut diperiksa" });
	if (accounts.some((account) => account.id !== ownId && account.name.toLowerCase() === wanted)) throw new Problem("validation_failed", { name: "Nama ini sudah dipakai" });
}

/** Id dibuat dari namanya supaya mudah dibaca di file, dan tidak berubah walau namanya diganti. */
function toAccountId(name: string, accounts: Account[]): string {
	const base = name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "akun";
	const isTaken = (id: string) => id === GUEST || accounts.some((account) => account.id === id);
	let id = base;
	for (let count = 2; isTaken(id); count++) id = `${base}-${count}`;
	return id;
}

export async function addAccount(targetId: string, { name, seesAll, credential }: z.infer<typeof accountSchema>): Promise<Account> {
	const account = await change(targetId, ({ accounts }) => {
		if (accounts.length >= MAX_ACCOUNTS) throw new Problem("validation_failed", { name: `Maksimal ${MAX_ACCOUNTS} akun per target` });
		rejectSameName(accounts, name);
		const added: Account = { id: toAccountId(name, accounts), name, seesAll: seesAll || undefined };
		accounts.push(added);
		return added;
	});
	await updateSecrets(targetId, (secrets) => void (secrets.accounts[account.id] = credential));
	return account;
}

export async function updateAccount(targetId: string, accountId: string, { name, seesAll, credential }: z.infer<typeof accountPatchSchema>): Promise<Account> {
	const account = await change(targetId, ({ accounts }) => {
		const found = accounts.find(({ id }) => id === accountId);
		if (!found) throw new Problem("not_found");
		if (name) {
			rejectSameName(accounts, name, accountId);
			found.name = name;
		}
		if (seesAll !== undefined) found.seesAll = seesAll || undefined;
		return found;
	});
	if (credential) await updateSecrets(targetId, (secrets) => void (secrets.accounts[accountId] = credential));
	return account;
}

export async function deleteAccount(targetId: string, accountId: string): Promise<void> {
	await change(targetId, ({ accounts, endpoints }) => {
		const index = accounts.findIndex(({ id }) => id === accountId);
		if (index < 0) throw new Problem("not_found");
		const only = endpoints.filter(({ allowed }) => allowed.length === 1 && allowed[0] === accountId);
		if (only.length > 0) throw new Problem("account_in_use", undefined, `Ada ${only.length} alamat yang hanya boleh dilihat ${nameOf(accounts, accountId)}. Ubah atau hapus alamat itu dulu.`);
		for (const endpoint of endpoints) {
			endpoint.allowed = endpoint.allowed.filter((id) => id !== accountId);
			delete endpoint.markers?.[accountId];
		}
		accounts.splice(index, 1);
	});
	await updateSecrets(targetId, (secrets) => void delete secrets.accounts[accountId]);
}

export function markProven(targetId: string, isProven: boolean): Promise<Target> {
	return change(targetId, (target) => {
		target.proof.verifiedAt = isProven ? new Date().toISOString() : null;
		return target;
	});
}

export { readSecrets as readSecretsForRun };
