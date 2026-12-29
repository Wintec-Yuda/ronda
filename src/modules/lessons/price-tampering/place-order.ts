import { z } from "zod";
import { parseInput } from "@/shared/problem";
import { BALANCE, MAX_QUANTITY, type OrderInput, type OrderReply, PRODUCT } from "./order";

const cart = z.object({ product: z.string(), quantity: z.number(), price: z.number().optional() });
const isSensible = (quantity: number) => Number.isInteger(quantity) && quantity >= 1 && quantity <= MAX_QUANTITY;

/** Hasilnya hanya dikirim balik, tidak disimpan. Jadi saldonya selalu mulai dari awal. */
export function placeOrder({ version, body }: OrderInput): OrderReply {
	const { product, quantity, price } = parseInput(cart, body);
	// Versi bocor memang sengaja salah: harga dari pengirim dipercaya, dan jumlahnya tidak diperiksa. Jangan ditiru.
	const unitPrice = version === "leaky" ? (price ?? PRODUCT.price) : PRODUCT.price;
	const total = Math.round(unitPrice * quantity);
	const order = { quantity, unitPrice, sentPrice: price ?? null, total, balance: BALANCE };

	if (product !== PRODUCT.id) return { ...order, result: "no_product" };
	if (version === "safe" && !isSensible(quantity)) return { ...order, result: "bad_quantity" };
	if (total > BALANCE) return { ...order, result: "low_balance" };
	return { ...order, result: "accepted", balance: BALANCE - total };
}
