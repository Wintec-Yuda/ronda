import { readJsonFile, updateJsonFile } from "@/shared/json-file";
import type { Secrets, Target } from "./target.schema";

const TARGETS = "targets.json";
const SECRETS = "secrets.json";
type SecretFile = Record<string, Secrets>;

export const readTargets = () => readJsonFile<Target[]>(TARGETS, []);
export const updateTargets = <R>(change: (targets: Target[]) => R) => updateJsonFile<Target[], R>(TARGETS, [], change);
export const readSecrets = async (targetId: string): Promise<Secrets> => (await readJsonFile<SecretFile>(SECRETS, {}))[targetId] ?? {};
export const updateSecrets = (change: (secrets: SecretFile) => void) => updateJsonFile<SecretFile, void>(SECRETS, {}, change);
