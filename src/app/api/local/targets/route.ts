import { countVerdicts } from "@/modules/check/run-checks";
import { readLastRuns } from "@/modules/run/run.service";
import { targetSchema } from "@/modules/target/target.schema";
import { createTarget, listTargets } from "@/modules/target/target.service";
import { localRoute, readJson } from "@/shared/local-route";
import { parseInput } from "@/shared/problem";

export const GET = localRoute(async () => {
	const [targets, runs] = await Promise.all([listTargets(), readLastRuns()]);
	return targets.map(({ id, name, baseUrl, endpoints }) => {
		const run = runs[id];
		return { id, name, baseUrl, endpointCount: endpoints.length, last: run ? { finishedAt: run.finishedAt, counts: countVerdicts(run.results) } : null };
	});
});

export const POST = localRoute(async (request) => createTarget(parseInput(targetSchema, await readJson(request)), request.headers.get("host")), 201);
