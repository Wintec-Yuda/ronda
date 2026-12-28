import { describe, expect, it } from "vitest";
import { readOpenApi } from "./openapi";

const doc = {
	openapi: "3.1.0",
	servers: [{ url: "https://api.example.com/v1/" }],
	components: { parameters: { Shop: { name: "shop", in: "path", required: true, example: "kopi" } } },
	paths: {
		"/products": { get: { summary: "Katalog", security: [] }, post: {} },
		"/orders/{orderId}": { parameters: [{ name: "orderId", in: "path", schema: { type: "integer", example: 42 } }], get: {} },
		"/shops/{shop}/orders/{orderId}": { get: { parameters: [{ $ref: "#/components/parameters/Shop" }] } },
		"/a/{x}/b/{y}": { get: {} },
		"/search": { get: { parameters: [{ name: "q", in: "query", required: true, example: "a b" }, { name: "page", in: "query" }] } },
		"/report": { get: { parameters: [{ name: "month", in: "query", required: true }] } },
		"/logout": { post: {} },
	},
};

describe("readOpenApi", () => {
	it("mengambil GET saja dan mengisi contohnya", () => {
		const { rows, skipped } = readOpenApi(JSON.stringify(doc), ["kasir"]);
		expect(rows.map(({ path, sampleId, allowed }) => [path, sampleId, allowed])).toEqual([
			["/v1/products", undefined, ["kasir", "guest"]],
			["/v1/orders/{id}", "42", []],
			["/v1/shops/kopi/orders/{id}", undefined, []],
			["/v1/search?q=a+b", undefined, []],
		]);
		expect(skipped).toEqual(["/a/{x}/b/{y}", "/report"]);
	});
	it("menolak yang bukan OpenAPI dengan alasan", () => {
		expect(() => readOpenApi("openapi: 3.1.0", [])).toThrow("bukan JSON");
		expect(() => readOpenApi("[]", [])).toThrow("paths");
	});
});
