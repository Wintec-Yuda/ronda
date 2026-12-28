import { chmod, mkdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";

// Penulisan diantrekan per proses, supaya dua perubahan bersamaan tidak saling menimpa.
const shared = globalThis as typeof globalThis & { rondaWrites?: Promise<unknown> };

const directory = () => process.env.RONDA_DIR ?? path.join(/* turbopackIgnore: true */ process.cwd(), ".ronda");

export async function readJsonFile<T>(name: string, fallback: T): Promise<T> {
	try {
		return JSON.parse(await readFile(path.join(directory(), name), "utf8")) as T;
	} catch (error) {
		if ((error as NodeJS.ErrnoException).code === "ENOENT") return fallback;
		throw error;
	}
}

export function updateJsonFile<T, R>(name: string, fallback: T, change: (data: T) => R): Promise<R> {
	const work = async () => {
		const data = await readJsonFile(name, structuredClone(fallback));
		const result = change(data);
		const file = path.join(directory(), name);
		await mkdir(directory(), { recursive: true, mode: 0o700 });
		await writeFile(`${file}.tmp`, JSON.stringify(data, null, "\t"), { mode: 0o600 });
		await chmod(`${file}.tmp`, 0o600);
		await rename(`${file}.tmp`, file);
		return result;
	};
	const next = (shared.rondaWrites ?? Promise.resolve()).then(work, work);
	shared.rondaWrites = next.catch(() => undefined);
	return next;
}
