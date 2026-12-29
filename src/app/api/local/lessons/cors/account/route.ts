import { ACCOUNT, corsHeaders, versionInput } from "@/modules/lessons/cors/sites";
import { localRoute } from "@/shared/local-route";
import { parseInput } from "@/shared/problem";

export const GET = localRoute(async (request) => {
	const { version } = parseInput(versionInput, { version: new URL(request.url).searchParams.get("version") });
	return Response.json(ACCOUNT, { headers: { "cache-control": "no-store", vary: "Origin", ...corsHeaders(version, request.headers.get("origin")) } });
});
