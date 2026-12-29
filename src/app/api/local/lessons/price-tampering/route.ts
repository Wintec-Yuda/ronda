import { orderInput } from "@/modules/lessons/price-tampering/order";
import { placeOrder } from "@/modules/lessons/price-tampering/place-order";
import { localRoute, readJson } from "@/shared/local-route";
import { parseInput } from "@/shared/problem";

export const POST = localRoute(async (request) => placeOrder(parseInput(orderInput, await readJson(request))));
