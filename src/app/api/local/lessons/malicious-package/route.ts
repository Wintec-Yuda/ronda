import { installInput } from "@/modules/lessons/malicious-package/install";
import { installPackage } from "@/modules/lessons/malicious-package/install-package";
import { localRoute, readJson } from "@/shared/local-route";
import { parseInput } from "@/shared/problem";

export const POST = localRoute(async (request) => installPackage(parseInput(installInput, await readJson(request))));
