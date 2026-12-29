import { openInput } from "@/modules/lessons/token/token";
import { tokenShop } from "@/modules/lessons/token/token-shop";
import { localRoute, readJson } from "@/shared/local-route";
import { parseInput } from "@/shared/problem";

/** GET membuat token, POST memakainya. Satu file, supaya keduanya memakai kunci yang sama. */
export const GET = localRoute(async (request) => ({ token: tokenShop.issue(new URL(request.url).searchParams.has("expired")) }));

export const POST = localRoute(async (request) => tokenShop.open(parseInput(openInput, await readJson(request))));
