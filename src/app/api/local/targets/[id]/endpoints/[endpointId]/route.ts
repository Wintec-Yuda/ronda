import { assertNotRunning } from "@/modules/run/run.service";
import { endpointSchema } from "@/modules/target/target.schema";
import { deleteEndpoint, saveEndpoint } from "@/modules/target/target.service";
import { localRoute, readJson } from "@/shared/local-route";
import { parseInput } from "@/shared/problem";

type Params = { id: string; endpointId: string };

export const PATCH = localRoute<Params>(async (request, { id, endpointId }) => {
	const input = parseInput(endpointSchema, await readJson(request));
	assertNotRunning(id);
	return saveEndpoint(id, input, endpointId);
});

export const DELETE = localRoute<Params>(async (_request, { id, endpointId }) => {
	assertNotRunning(id);
	await deleteEndpoint(id, endpointId);
});
