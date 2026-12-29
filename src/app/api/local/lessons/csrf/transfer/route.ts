import { transferInput, visitInput } from "@/modules/lessons/csrf/transfer";
import { transferShop } from "@/modules/lessons/csrf/transfer-shop";
import { localRoute } from "@/shared/local-route";
import { parseInput } from "@/shared/problem";

/** GET dan POST satu file, supaya keduanya melihat saldo yang sama. */
export const GET = localRoute(async (request) => transferShop.read(parseInput(visitInput, Object.fromEntries(new URL(request.url).searchParams)).visit));

/** Satu-satunya route yang menerima kiriman dari situs lain, karena itulah yang dipelajari. Isinya hanya saldo karangan. */
export const POST = localRoute(
	async (request) => {
		const input = parseInput(transferInput, Object.fromEntries(await request.formData()));
		const state = transferShop.transfer(input, request.headers.get("origin"), `http://${request.headers.get("host")}`);
		return Response.json(state, { status: state.last?.isAccepted ? 200 : 403, headers: { "cache-control": "no-store" } });
	},
	200,
	{ acceptsOtherSites: true },
);
