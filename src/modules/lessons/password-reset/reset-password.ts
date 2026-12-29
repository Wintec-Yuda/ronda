import { GUESS, KNOWN_CODES, MAX_AGE_MINUTES, type ResetInput, type ResetReply, type Ticket, type Version } from "./reset";

const own: Ticket = { owner: "Budi", ageMinutes: 2, isUsed: false };
const fresh: Ticket = { owner: "Sari", ageMinutes: 1, isUsed: false };
const old: Ticket = { owner: "Sari", ageMinutes: 24 * 60, isUsed: true };

const TICKETS: Record<Version, Map<string, Ticket>> = {
	leaky: new Map([[KNOWN_CODES.leaky.own, own], [GUESS, fresh], [KNOWN_CODES.leaky.old, old]]),
	safe: new Map([[KNOWN_CODES.safe.own, own], ["ZM3jB-qZsI3cpSq0q9rreQ1CiMXy3SinXk8XISzpJbA", fresh], [KNOWN_CODES.safe.old, old]]),
};

export function checkTicket({ isUsed, ageMinutes }: Ticket): "changed" | "used" | "expired" {
	if (isUsed) return "used";
	return ageMinutes > MAX_AGE_MINUTES ? "expired" : "changed";
}

/** Hasilnya hanya dikirim balik, tidak ada password yang disimpan. */
export function resetPassword({ version, code }: ResetInput): ResetReply {
	const ticket = TICKETS[version].get(code) ?? null;
	if (!ticket) return { result: "unknown", ticket };
	// Versi bocor memang sengaja salah: kodenya berurutan, dan link lama tetap diterima. Jangan ditiru.
	return { result: version === "leaky" ? "changed" : checkTicket(ticket), ticket };
}
