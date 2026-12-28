import { closeAssistant } from "@/modules/assistant/assistant.service";
import { assertNotRunning, forgetRuns } from "@/modules/run/run.service";
import { targetPatchSchema } from "@/modules/target/target.schema";
import { deleteTarget, getSecretStatus, getTarget, updateTarget } from "@/modules/target/target.service";
import { localRoute, readJson } from "@/shared/local-route";
import { parseInput } from "@/shared/problem";

type Params = { id: string };

export const GET = localRoute<Params>(async (_request, { id }) => ({ ...(await getTarget(id)), secrets: await getSecretStatus(id) }));

export const PATCH = localRoute<Params>(async (request, { id }) => {
	const input = parseInput(targetPatchSchema, await readJson(request));
	assertNotRunning(id);
	return updateTarget(id, input, request.headers.get("host"));
});

export const DELETE = localRoute<Params>(async (_request, { id }) => {
	assertNotRunning(id);
	await closeAssistant(id);
	await deleteTarget(id);
	await forgetRuns(id);
});
