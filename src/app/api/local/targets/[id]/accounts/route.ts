import { assertNotRunning } from "@/modules/run/run.service";
import { accountSchema } from "@/modules/target/target.schema";
import { addAccount } from "@/modules/target/target.service";
import { localRoute, readJson } from "@/shared/local-route";
import { parseInput } from "@/shared/problem";

export const POST = localRoute<{ id: string }>(async (request, { id }) => {
	const input = parseInput(accountSchema, await readJson(request));
	assertNotRunning(id);
	return addAccount(id, input);
}, 201);
