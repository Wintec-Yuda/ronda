import { assertNotRunning } from "@/modules/run/run.service";
import { secretsSchema } from "@/modules/target/target.schema";
import { saveSharedHeader } from "@/modules/target/target.service";
import { localRoute, readJson } from "@/shared/local-route";
import { parseInput } from "@/shared/problem";

export const PUT = localRoute<{ id: string }>(async (request, { id }) => {
	const { shared } = parseInput(secretsSchema, await readJson(request));
	assertNotRunning(id);
	await saveSharedHeader(id, shared);
});
