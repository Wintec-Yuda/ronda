import { assertNotRunning } from "@/modules/run/run.service";
import { endpointSchema } from "@/modules/target/target.schema";
import { saveEndpoint } from "@/modules/target/target.service";
import { localRoute, readJson } from "@/shared/local-route";
import { parseInput } from "@/shared/problem";

export const POST = localRoute<{ id: string }>(async (request, { id }) => {
	const input = parseInput(endpointSchema, await readJson(request));
	assertNotRunning(id);
	return saveEndpoint(id, input);
}, 201);
