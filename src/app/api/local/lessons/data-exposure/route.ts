import { addressInput } from "@/modules/lessons/data-exposure/address";
import { openAddress } from "@/modules/lessons/data-exposure/open-address";
import { localRoute } from "@/shared/local-route";
import { parseInput } from "@/shared/problem";

/** Jawaban toko dikirim apa adanya, supaya pembaca bisa membukanya juga di tab baru. */
export const GET = localRoute(async (request) => {
	const { status, type, body } = openAddress(parseInput(addressInput, Object.fromEntries(new URL(request.url).searchParams)));
	return new Response(body, { status, headers: { "content-type": `${type}; charset=utf-8`, "cache-control": "no-store", "x-content-type-options": "nosniff" } });
});
