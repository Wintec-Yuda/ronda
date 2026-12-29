import { notifyInput } from "@/modules/lessons/payment-webhook/notification";
import { receive } from "@/modules/lessons/payment-webhook/payment";
import { localRoute, readJson } from "@/shared/local-route";
import { parseInput } from "@/shared/problem";

export const POST = localRoute(async (request) => receive(parseInput(notifyInput, await readJson(request))));
