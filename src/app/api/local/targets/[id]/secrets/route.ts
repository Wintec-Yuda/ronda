import { assertNotRunning } from "@/modules/run/run.service";
import { secretsSchema } from "@/modules/target/target.schema";
import { deleteSecrets, saveSecrets } from "@/modules/target/target.service";
import { localRoute, readJson } from "@/shared/local-route";
import { parseInput } from "@/shared/problem";

type Params = { id: string };

export const PUT = localRoute<Params>(async (request, { id }) => {
	const input = parseInput(secretsSchema, await readJson(request));
	assertNotRunning(id);
	await saveSecrets(id, input);
});

export const DELETE = localRoute<Params>(async (_request, { id }) => {
	assertNotRunning(id);
	await deleteSecrets(id);
});
