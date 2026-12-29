import { isLocalEnabled, isLoopbackHost } from "./local-mode";
import { Problem } from "./problem";

type Context<P> = { params: Promise<P> };
type Handler<P> = (request: Request, params: P) => Promise<unknown>;
/** acceptsOtherSites: hanya untuk latihan CSRF, dan tidak boleh dipakai route yang menyentuh data sungguhan. */
type Options = { acceptsOtherSites?: boolean };

/** Semua route versi laptop lewat sini: penjaga mode, asal permintaan, dan bentuk error. */
export function localRoute<P = Record<string, never>>(handler: Handler<P>, successStatus = 200, { acceptsOtherSites = false }: Options = {}) {
	return async (request: Request, context: Context<P>): Promise<Response> => {
		try {
			const host = request.headers.get("host");
			// Host dicek supaya situs lain tidak bisa menyamar lewat DNS yang diarahkan ke 127.0.0.1.
			if (!isLocalEnabled() || !isLoopbackHost(host)) throw new Problem("not_found");
			if (!acceptsOtherSites && request.method !== "GET" && request.headers.get("origin") !== `http://${host}`) throw new Problem("wrong_origin");
			const data = await handler(request, await context.params);
			// Untuk jawaban yang butuh bentuk atau header sendiri. Penjaganya di atas tetap berlaku.
			if (data instanceof Response) return data;
			if (data === undefined) return new Response(null, { status: 204 });
			return Response.json(data, { status: successStatus, headers: { "cache-control": "no-store" } });
		} catch (error) {
			if (error instanceof Problem) return error.toResponse();
			console.error(error);
			return new Problem("internal_error").toResponse();
		}
	};
}

export async function readJson(request: Request): Promise<unknown> {
	try {
		return await request.json();
	} catch {
		throw new Problem("validation_failed", { form: "Isi permintaan bukan JSON" });
	}
}
