import { attemptInput } from "@/modules/lessons/rate-limit/attempt";
import { login } from "@/modules/lessons/rate-limit/login";
import { localRoute, readJson } from "@/shared/local-route";
import { parseInput } from "@/shared/problem";

export const POST = localRoute(async (request) => ({ result: login(parseInput(attemptInput, await readJson(request))) }));
