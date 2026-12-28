import { assertNotRunning } from "@/modules/run/run.service";
import { importSchema } from "@/modules/target/target.schema";
import { importEndpoints } from "@/modules/target/target.service";
import { localRoute, readJson } from "@/shared/local-route";
import { parseInput } from "@/shared/problem";

export const POST = localRoute<{ id: string }>(async (request, { id }) => {
	const { endpoints, confirmedSafe } = parseInput(importSchema, await readJson(request));
	assertNotRunning(id);
	return importEndpoints(id, endpoints, confirmedSafe ?? false);
});
