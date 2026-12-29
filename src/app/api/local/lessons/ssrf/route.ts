import { openPreview } from "@/modules/lessons/ssrf/open-preview";
import { previewInput } from "@/modules/lessons/ssrf/preview";
import { localRoute, readJson } from "@/shared/local-route";
import { parseInput } from "@/shared/problem";

export const POST = localRoute(async (request) => openPreview(parseInput(previewInput, await readJson(request))));
