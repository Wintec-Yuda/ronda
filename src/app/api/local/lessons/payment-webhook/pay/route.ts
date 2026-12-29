import { payInput } from "@/modules/lessons/payment-webhook/notification";
import { pay } from "@/modules/lessons/payment-webhook/payment";
import { localRoute, readJson } from "@/shared/local-route";
import { parseInput } from "@/shared/problem";

export const POST = localRoute(async (request) => pay(parseInput(payInput, await readJson(request)).order));
