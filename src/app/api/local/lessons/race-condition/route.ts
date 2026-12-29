import { claimInput, visitInput } from "@/modules/lessons/race-condition/claim";
import { claimShop } from "@/modules/lessons/race-condition/claim-shop";
import { localRoute, readJson } from "@/shared/local-route";
import { parseInput } from "@/shared/problem";

/** GET dan POST satu file, supaya keduanya melihat saldo yang sama. */
export const GET = localRoute(async (request) => claimShop.read(parseInput(visitInput, Object.fromEntries(new URL(request.url).searchParams)).visit));
export const POST = localRoute(async (request) => claimShop.claim(parseInput(claimInput, await readJson(request))));
