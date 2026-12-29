import { type AdminInput, type AdminReply, PEOPLE, type User } from "./admin";

const USERS: User[] = [
	{ name: "Ani", email: "ani@example.com", role: "pembeli" },
	{ name: "Budi", email: "budi@example.com", role: PEOPLE.Budi },
	{ name: "Citra", email: "citra@example.com", role: "pembeli" },
	{ name: "Sari", email: "sari@example.com", role: PEOPLE.Sari },
];

/** Tidak ada yang disimpan. Harga baru hanya dikirim balik, jadi latihannya selalu mulai dari harga semula. */
export function runAdmin(input: AdminInput): AdminReply {
	const role = PEOPLE[input.person];
	const checks = [{ question: "Sudah masuk?", answer: `ya, ${input.person}` }];
	// Versi bocor memang sengaja salah: siapa pun yang sudah masuk dianggap boleh. Jangan ditiru.
	if (input.version === "safe") {
		checks.push({ question: "Perannya admin?", answer: role === "admin" ? "ya" : `bukan, ${role}` });
		if (role !== "admin") return { isAllowed: false, checks, users: [], price: null };
	}
	return { isAllowed: true, checks, users: input.action === "users" ? USERS : [], price: input.action === "price" ? input.price : null };
}
