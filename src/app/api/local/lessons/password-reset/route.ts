import { resetInput } from "@/modules/lessons/password-reset/reset";
import { resetPassword } from "@/modules/lessons/password-reset/reset-password";
import { localRoute, readJson } from "@/shared/local-route";
import { parseInput } from "@/shared/problem";

export const POST = localRoute(async (request) => resetPassword(parseInput(resetInput, await readJson(request))));
