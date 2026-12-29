import { buildPrizePage, versionInput } from "@/modules/lessons/security-headers/pages";
import { otherHost } from "@/modules/lessons/two-sites";
import { localRoute } from "@/shared/local-route";
import { parseInput } from "@/shared/problem";

export const GET = localRoute(async (request) => {
	const { version } = parseInput(versionInput, Object.fromEntries(new URL(request.url).searchParams));
	// Host sudah dipastikan milik laptop ini oleh localRoute.
	const { html, csp } = buildPrizePage(version, `http://${otherHost(request.headers.get("host")!)}`);
	return new Response(html, { headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store", "content-security-policy": csp } });
});
