import { orderInput } from "@/modules/lessons/idor/order";
import { findOrder } from "@/modules/lessons/idor/orders";
import { localRoute } from "@/shared/local-route";
import { parseInput } from "@/shared/problem";

export const GET = localRoute<{ version: string; id: string }>(async (_request, params) => {
	const order = findOrder(parseInput(orderInput, params));
	return Response.json({ order }, { status: order ? 200 : 404, headers: { "cache-control": "no-store" } });
});
