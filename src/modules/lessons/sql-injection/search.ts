import { DatabaseSync } from "node:sqlite";
import { LEAKY_SQL, SAFE_SQL, type SearchInput, type SearchReply } from "./query";

const PUBLIC = [["Kopi Susu", 18000], ["Kopi Hitam", 12000], ["Teh Melati", 10000]] as const;
const SECRET = [["Kopi Edisi Rahasia", 95000], ["Teh Belum Diumumkan", 80000]] as const;
const USERS = [["ani@example.com", "contoh-hash-ani"], ["budi@example.com", "contoh-hash-budi"]] as const;

/** Database sungguhan berisi data karangan. Hanya di memori, dibuat baru tiap pencarian, dan tidak bisa ditulisi. */
function openShop(): DatabaseSync {
	const database = new DatabaseSync(":memory:");
	database.exec("CREATE TABLE products (name TEXT, price INTEGER, is_public INTEGER); CREATE TABLE users (email TEXT, password_hash TEXT)");
	const addProduct = database.prepare("INSERT INTO products VALUES (?, ?, ?)");
	for (const [name, price] of PUBLIC) addProduct.run(name, price, 1);
	for (const [name, price] of SECRET) addProduct.run(name, price, 0);
	const addUser = database.prepare("INSERT INTO users VALUES (?, ?)");
	for (const user of USERS) addUser.run(...user);
	database.exec("PRAGMA query_only = ON");
	return database;
}

export function searchProducts({ version, text }: SearchInput): SearchReply {
	const database = openShop();
	try {
		// Versi bocor memang sengaja salah: isian pemakai ditempel langsung ke perintah. Jangan ditiru.
		const found = version === "leaky" ? database.prepare(LEAKY_SQL.before + text + LEAKY_SQL.after).all() : database.prepare(SAFE_SQL).all(text);
		return {
			error: null,
			rows: found.slice(0, 50).map((row) => {
				const [name, price] = Object.values(row).map(String);
				const isPublic = PUBLIC.some(([known]) => known === name);
				return { name, price, leak: isPublic ? null : SECRET.some(([known]) => known === name) ? "secret" : "user" };
			}),
		};
	} catch (error) {
		return { rows: [], error: (error as Error).message };
	} finally {
		database.close();
	}
}
