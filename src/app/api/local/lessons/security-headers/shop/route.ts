import { randomBytes } from "node:crypto";
import { buildShopPage, shopHeaders, shopInput } from "@/modules/lessons/security-headers/pages";
import { localRoute } from "@/shared/local-route";
import { parseInput } from "@/shared/problem";

export const GET = localRoute(async (request) => {
	const { version, page } = parseInput(shopInput, Object.fromEntries(new URL(request.url).searchParams));
	const nonce = randomBytes(12).toString("base64url");
	return new Response(buildShopPage(page, nonce, `http://${request.headers.get("host")}`), { headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store", ...shopHeaders(version, nonce) } });
});
