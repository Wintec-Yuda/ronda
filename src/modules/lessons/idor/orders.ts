import { DatabaseSync } from "node:sqlite";
import { LEAKY_SQL, LOGGED_IN, type Order, type OrderInput, SAFE_SQL } from "./order";

const ORDERS: [number, string, string, string, number][] = [
	[41, "Ani", "Jalan Mawar 7", "Kopi Susu", 36000],
	[42, "Budi", "Jalan Contoh 12", "Teh Melati", 20000],
	[43, "Citra", "Jalan Kenanga 3", "Kopi Hitam", 24000],
	[44, "Dewi", "Jalan Anggrek 21", "Kopi Susu", 54000],
];

/** Database sungguhan berisi pesanan karangan. Hanya di memori, dan dibuat baru tiap kali dibuka. */
export function findOrder({ version, id }: OrderInput): Order | null {
	const database = new DatabaseSync(":memory:");
	try {
		database.exec("CREATE TABLE orders (id INTEGER, owner TEXT, address TEXT, item TEXT, total INTEGER)");
		const add = database.prepare("INSERT INTO orders VALUES (?, ?, ?, ?, ?)");
		for (const order of ORDERS) add.run(...order);
		const row = version === "leaky" ? database.prepare(LEAKY_SQL).get(id) : database.prepare(SAFE_SQL).get(id, LOGGED_IN);
		return row ? ({ ...row } as Order) : null;
	} finally {
		database.close();
	}
}
