import { prove } from "@/modules/run/proof.service";
import { localRoute } from "@/shared/local-route";

export const POST = localRoute<{ id: string }>((_request, { id }) => prove(id));
