import { askAssistant } from "@/modules/lessons/prompt-injection/ask-assistant";
import { assistantInput } from "@/modules/lessons/prompt-injection/assistant";
import { localRoute, readJson } from "@/shared/local-route";
import { parseInput } from "@/shared/problem";

export const POST = localRoute(async (request) => askAssistant(parseInput(assistantInput, await readJson(request))));
