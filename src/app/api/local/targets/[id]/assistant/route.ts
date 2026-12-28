import { planInput } from "@/modules/assistant/assistant.schema";
import { approvePlan, closeAssistant, getAssistant, retryAssistant, startPlan } from "@/modules/assistant/assistant.service";
import { assertNotRunning } from "@/modules/run/run.service";
import { importSchema } from "@/modules/target/target.schema";
import { localRoute, readJson } from "@/shared/local-route";
import { parseInput } from "@/shared/problem";

type Params = { id: string };

export const GET = localRoute<Params>((_request, { id }) => getAssistant(id));

export const POST = localRoute<Params>(async (request, { id }) => {
	const { text } = parseInput(planInput, await readJson(request));
	assertNotRunning(id);
	return startPlan(id, text);
}, 202);

export const PUT = localRoute<Params>(async (request, { id }) => {
	const { endpoints, confirmedSafe } = parseInput(importSchema, await readJson(request));
	assertNotRunning(id);
	return approvePlan(id, endpoints, confirmedSafe ?? false);
}, 202);

export const PATCH = localRoute<Params>(async (_request, { id }) => {
	assertNotRunning(id);
	return retryAssistant(id);
}, 202);

export const DELETE = localRoute<Params>((_request, { id }) => closeAssistant(id));
