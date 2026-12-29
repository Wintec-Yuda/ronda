import { parseInput } from "@/shared/problem";
import type { FlatBody } from "../flat-body";
import { editable, PROFILE, type ProfileInput, type ProfileReply } from "./profile";

/** Hasilnya hanya dikirim balik, tidak disimpan. Jadi latihannya selalu mulai dari profil semula. */
export function saveProfile({ version, body }: ProfileInput): ProfileReply {
	// Versi bocor memang sengaja salah: semua kolom yang dikirim ikut disimpan. Jangan ditiru.
	const accepted: FlatBody = version === "leaky" ? body : (parseInput(editable, body) as FlatBody);
	const { name, address, role, balance } = { ...PROFILE, ...accepted };
	return { profile: { name, address, role, balance }, saved: Object.keys(accepted), ignored: Object.keys(body).filter((key) => !(key in accepted)) };
}
