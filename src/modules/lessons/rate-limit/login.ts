import { type AttemptInput, type AttemptResult, LOCK_MINUTES, MAX_WRONG } from "./attempt";

/** PIN karangan milik Budi. Hanya ada di server, jadi halaman pelajaran memang harus menebaknya. */
export const SAMPLE_PIN = "0274";
const LOCK_MS = LOCK_MINUTES * 60_000;
const MAX_VISITS = 500;

export function createLogin(now: () => number = Date.now) {
	const visits = new Map<string, { wrong: number; startedAt: number }>();

	return function login({ version, visit, pin }: AttemptInput): AttemptResult {
		// Versi bocor memang sengaja salah: tebakan tidak pernah dihitung. Jangan ditiru.
		if (version === "leaky") return pin === SAMPLE_PIN ? "success" : "wrong";

		const saved = visits.get(visit);
		const record = saved && now() - saved.startedAt < LOCK_MS ? saved : { wrong: 0, startedAt: now() };
		// Dicek sebelum PIN, jadi PIN yang benar pun ditolak selama terkunci.
		if (record.wrong >= MAX_WRONG) return "blocked";
		if (pin === SAMPLE_PIN) {
			visits.delete(visit);
			return "success";
		}
		if (!saved && visits.size >= MAX_VISITS) visits.delete(visits.keys().next().value!);
		visits.set(visit, { ...record, wrong: record.wrong + 1 });
		return "wrong";
	};
}

export const login = createLogin();
