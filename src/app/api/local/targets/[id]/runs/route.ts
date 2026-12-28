import { getRunState, startRun } from "@/modules/run/run.service";
import { localRoute } from "@/shared/local-route";

type Params = { id: string };

export const GET = localRoute<Params>((_request, { id }) => getRunState(id));
export const POST = localRoute<Params>((_request, { id }) => startRun(id), 202);
