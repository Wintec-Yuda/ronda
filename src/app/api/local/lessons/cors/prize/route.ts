import { buildPrizePage } from "@/modules/lessons/cors/prize-page";
import { versionInput } from "@/modules/lessons/cors/sites";
import { otherHost } from "@/modules/lessons/two-sites";
import { localRoute } from "@/shared/local-route";
import { parseInput } from "@/shared/problem";

export const GET = localRoute(async (request) => {
	const { version } = parseInput(versionInput, { version: new URL(request.url).searchParams.get("version") });
	// Host sudah dipastikan milik laptop ini oleh localRoute.
	const { html, csp } = buildPrizePage(version, `http://${otherHost(request.headers.get("host")!)}`);
	return new Response(html, { headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store", "content-security-policy": csp } });
});
