import { stopRun } from "@/modules/run/run.service";
import { localRoute } from "@/shared/local-route";

export const POST = localRoute<{ id: string }>((_request, { id }) => stopRun(id));
