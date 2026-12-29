import { z } from "zod";

export const ORDERS = { 40: { name: "Stiker", amount: 10000 }, 41: { name: "Sepatu lari", amount: 450000 } } as const;
export type OrderId = keyof typeof ORDERS;
export const TARGET: OrderId = 41;
/** Pesanan murah yang sungguh dibayar, lalu notifikasinya disalin. */
export const CHEAP: OrderId = 40;

export const payInput = z.object({ order: z.union([z.literal(40), z.literal(41)]) });
export type Notification = { body: string; signature: string | null };
/** body dikirim sebagai tulisan, karena tanda tangannya dihitung dari tulisan itu persis. */
export const notifyInput = z.object({ version: z.enum(["leaky", "safe"]), body: z.string().max(200), signature: z.string().max(200).nullable() });
export type NotifyInput = z.infer<typeof notifyInput>;

export type NotifyReply = { result: "paid" | "bad_signature" | "wrong_amount" | "no_order" | "not_paid"; order: OrderId | null; isSigned: boolean };

export const buildBody = (order: OrderId) => `{ "order": ${order}, "status": "paid", "amount": ${ORDERS[order].amount} }`;
export const API = "/api/local/lessons/payment-webhook";
