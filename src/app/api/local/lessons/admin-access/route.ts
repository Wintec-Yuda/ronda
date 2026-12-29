import { adminInput } from "@/modules/lessons/admin-access/admin";
import { runAdmin } from "@/modules/lessons/admin-access/admin-shop";
import { localRoute, readJson } from "@/shared/local-route";
import { parseInput } from "@/shared/problem";

export const POST = localRoute(async (request) => {
	const reply = runAdmin(parseInput(adminInput, await readJson(request)));
	return Response.json(reply, { status: reply.isAllowed ? 200 : 403, headers: { "cache-control": "no-store" } });
});
