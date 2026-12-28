import { containsMarker, hasSameContent, readReply } from "./read-reply";
import type { Access, Endpoint, Finding, Persona, Reply } from "./types";
import { PERSONA_LABELS } from "./types";

export type AccessJudgement = { access: Partial<Record<Persona, Access>>; findings: Finding[]; reason?: string };

const names = (personas: Persona[]) => personas.map((persona) => PERSONA_LABELS[persona]).join(", ");
const toFinding = (persona: Persona, detail: string): Finding => ({ slug: persona === "guest" ? "guest-access" : "other-users-data", persona, detail });

/** Urutannya sama dengan "Hasil per alamat" di docs/rules.md. */
export function judgeAccess(endpoint: Pick<Endpoint, "allowed" | "markers">, replies: Partial<Record<Persona, Reply>>): AccessJudgement {
	const personas = Object.keys(replies) as Persona[];
	const reply = (persona: Persona) => replies[persona] as Reply;
	const access = Object.fromEntries(personas.map((persona) => [persona, readReply(reply(persona))])) as Partial<Record<Persona, Access>>;
	const allowed = personas.filter((persona) => endpoint.allowed.includes(persona));
	const others = personas.filter((persona) => !endpoint.allowed.includes(persona));
	const markers = (Object.entries(endpoint.markers ?? {}) as [Persona, string | undefined][]).filter((entry): entry is [Persona, string] => Boolean(entry[1]));

	// 1. Penanda milik satu orang muncul di balasan orang lain.
	const leaks = new Map<Persona, string>();
	for (const [owner, marker] of markers) {
		for (const persona of personas) {
			if (persona === owner || (persona === "admin" && allowed.includes("admin"))) continue;
			if (containsMarker(reply(persona), marker)) leaks.set(persona, `${PERSONA_LABELS[persona]} mendapat data milik ${PERSONA_LABELS[owner]}`);
		}
	}

	// 4. Yang tidak boleh mendapat isi yang sama persis dengan yang boleh.
	const readers = allowed.filter((persona) => access[persona] === "open");
	for (const persona of others) {
		if (leaks.has(persona) || access[persona] !== "open") continue;
		const twin = readers.find((reader) => hasSameContent(reply(reader), reply(persona)));
		if (twin) leaks.set(persona, `${PERSONA_LABELS[persona]} mendapat isi yang sama dengan ${PERSONA_LABELS[twin]}`);
	}
	const findings = personas.flatMap((persona) => (leaks.has(persona) ? [toFinding(persona, leaks.get(persona) as string)] : []));
	if (findings.length > 0) return { access, findings };

	return { access, findings, reason: findReason() };

	function findReason(): string | undefined {
		// 2. Tanpa bukti bahwa yang boleh memang bisa, penolakan tidak berarti apa-apa.
		const refused = allowed.filter((persona) => access[persona] === "denied");
		if (refused.length > 0) return `${names(refused)} seharusnya boleh, tapi ditolak. Cek token, contoh id, atau aturannya.`;
		const unclear = personas.filter((persona) => access[persona] === "unclear");
		// Kalau hanya satu yang boleh dan semua yang lain ditolak, pintunya terbukti dijaga walau datanya kosong.
		const isGuarded = allowed.length === 1 && others.length > 0 && others.every((persona) => access[persona] === "denied");
		if (readers.length === 0 && unclear.length === 0 && !(isGuarded && markers.length === 0)) return "Semua yang boleh melihat mendapat balasan kosong. Siapkan datanya dulu di server uji.";
		// 6. Didahulukan dari penanda, karena penyebabnya lebih jelas.
		if (unclear.length > 0) return `Balasan untuk ${names(unclear)} tidak bisa dinilai: server error, terlalu lama, terlalu besar, atau dialihkan.`;
		// 3. Penanda salah ketik akan membuat semuanya terlihat aman.
		const missing = markers.filter(([owner]) => replies[owner] && !containsMarker(reply(owner), markers.find(([name]) => name === owner)?.[1] as string));
		if (missing.length > 0) return `Penanda ${names(missing.map(([owner]) => owner))} tidak ditemukan di balasannya sendiri. Cek penandanya.`;
		// 5. Isinya berbeda: bisa datanya sendiri, bisa juga data orang lain.
		const strangers = others.filter((persona) => access[persona] === "open");
		if (strangers.length > 0 && markers.length === 0) return `${names(strangers)} mendapat isi yang berbeda. Tambahkan penanda supaya bisa dipastikan.`;
		return undefined;
	}
}
