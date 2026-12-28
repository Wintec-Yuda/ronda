import { assertNotRunning } from "@/modules/run/run.service";
import { accountPatchSchema } from "@/modules/target/target.schema";
import { deleteAccount, updateAccount } from "@/modules/target/target.service";
import { localRoute, readJson } from "@/shared/local-route";
import { parseInput } from "@/shared/problem";

type Params = { id: string; accountId: string };

export const PATCH = localRoute<Params>(async (request, { id, accountId }) => {
	const input = parseInput(accountPatchSchema, await readJson(request));
	assertNotRunning(id);
	return updateAccount(id, accountId, input);
});

export const DELETE = localRoute<Params>(async (_request, { id, accountId }) => {
	assertNotRunning(id);
	await deleteAccount(id, accountId);
});
