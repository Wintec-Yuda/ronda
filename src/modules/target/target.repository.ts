import { randomBytes } from "node:crypto";
import type { Account } from "@/modules/check/types";
import { readJsonFile, updateJsonFile } from "@/shared/json-file";
import type { Credential, Proof, Secrets, Target } from "./target.schema";

const TARGETS = "targets.json";
const SECRETS = "secrets.json";
type OldTarget = Omit<Target, "accounts" | "proof"> & Partial<Pick<Target, "accounts" | "proof">>;
type OldSecrets = Partial<Record<"ani" | "budi" | "admin" | "shared", Credential>> & { accounts?: Secrets["accounts"] };

export const newProof = (): Proof => ({ code: `ronda-${randomBytes(16).toString("hex")}`, verifiedAt: null });

/** Data dari versi pertama belum punya daftar akun. Akunnya waktu itu selalu Ani, Budi, dan admin. */
function upgradeTarget(target: OldTarget): Target {
	const old: Account[] = [{ id: "ani", name: "Ani" }, { id: "budi", name: "Budi" }];
	if (target.endpoints.some(({ allowed }) => allowed.includes("admin"))) old.push({ id: "admin", name: "Admin", seesAll: true });
	return { ...target, accounts: target.accounts ?? old, proof: target.proof ?? newProof() };
}
function upgradeSecrets({ shared, accounts, ...old }: OldSecrets = {}): Secrets {
	return { shared, accounts: accounts ?? (old as Secrets["accounts"]) };
}

export const readTargets = async () => (await readJsonFile<OldTarget[]>(TARGETS, [])).map(upgradeTarget);
export const updateTargets = <R>(change: (targets: Target[]) => R) =>
	updateJsonFile<OldTarget[], R>(TARGETS, [], (stored) => {
		const targets = stored.map(upgradeTarget);
		const result = change(targets);
		stored.splice(0, stored.length, ...targets);
		return result;
	});
export const readSecrets = async (targetId: string) => upgradeSecrets((await readJsonFile<Record<string, OldSecrets>>(SECRETS, {}))[targetId]);
export const updateSecrets = (targetId: string, change: (secrets: Secrets) => void) =>
	updateJsonFile<Record<string, OldSecrets>, void>(SECRETS, {}, (file) => {
		const secrets = upgradeSecrets(file[targetId]);
		change(secrets);
		file[targetId] = secrets;
	});
export const removeSecrets = (targetId: string) => updateJsonFile<Record<string, OldSecrets>, void>(SECRETS, {}, (file) => void delete file[targetId]);
