import { z } from "zod";
import { flatBody } from "../flat-body";

export const orderInput = z.object({ version: z.enum(["leaky", "safe"]), body: flatBody });
export type OrderInput = z.infer<typeof orderInput>;
export type Version = OrderInput["version"];

export const PRODUCT = { id: "kopi", name: "Kopi Nusantara", price: 45000 };
export const BALANCE = 250000;
export const MAX_QUANTITY = 20;

export type OrderReply = {
	result: "accepted" | "no_product" | "bad_quantity" | "low_balance";
	quantity: number;
	/** Harga satuan yang dipakai menghitung, dan harga yang ditulis pengirim kalau ada. */
	unitPrice: number;
	sentPrice: number | null;
	total: number;
	balance: number;
};

export const ATTACKS = {
	price: '{ "product": "kopi", "quantity": 2, "price": 1 }',
	quantity: '{ "product": "kopi", "quantity": -2 }',
};
/** Yang dikirim formulir biasa. Harganya ikut terkirim, padahal server sudah tahu. */
export const normalOrder = (quantity: number) => `{ "product": "kopi", "quantity": ${quantity}, "price": ${PRODUCT.price} }`;
