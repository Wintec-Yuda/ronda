import { createHmac, timingSafeEqual } from "node:crypto";
import { readBody } from "../flat-body";
import { buildBody, type Notification, type NotifyInput, type NotifyReply, type OrderId, ORDERS } from "./notification";

/** Hanya diketahui toko dan layanan pembayaran. Ini karangan, kunci sungguhan disimpan di .env. */
const SECRET = "contoh-kunci-notifikasi";
const sign = (body: string) => createHmac("sha256", SECRET).update(body).digest("hex");

function isSignedByService(body: string, signature: string | null): boolean {
	const expected = Buffer.from(sign(body));
	const sent = Buffer.from(signature ?? "");
	return sent.length === expected.length && timingSafeEqual(sent, expected);
}

/** Layanan pembayaran tiruan: pesanan dibayar, lalu notifikasinya ditandatangani. */
export function pay(order: OrderId): Notification {
	const body = buildBody(order);
	return { body, signature: sign(body) };
}

/** Toko menerima notifikasi. Hasilnya hanya dikirim balik, tidak disimpan. */
export function receive({ version, body, signature }: NotifyInput): NotifyReply {
	const isSigned = isSignedByService(body, signature);
	const { order: sentOrder, status, amount } = readBody(body) ?? {};
	const order = sentOrder === 40 || sentOrder === 41 ? sentOrder : null;
	const reply = (result: NotifyReply["result"]): NotifyReply => ({ result, order, isSigned });

	// Versi bocor memang sengaja salah: siapa pun yang mengirim notifikasi langsung dipercaya. Jangan ditiru.
	if (version === "safe" && !isSigned) return reply("bad_signature");
	if (!order) return reply("no_order");
	if (status !== "paid") return reply("not_paid");
	if (version === "safe" && amount !== ORDERS[order].amount) return reply("wrong_amount");
	return reply("paid");
}
