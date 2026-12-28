import { createServer } from "node:http";
import { createShop, type ShopVersion } from "../src/modules/sample-shop/shop.ts";

// Toko Contoh sebagai server sungguhan, untuk mencoba versi laptop. Pakai: npm run shop -- safe 3701
const version: ShopVersion = process.argv[2] === "safe" ? "safe" : "leaky";
const port = Number(process.argv[3] ?? 3700);
const shop = createShop(version);

createServer(async (request, response) => {
	const token = request.headers.authorization;
	const persona = token === "Bearer ani-demo" ? "ani" : token === "Bearer budi-demo" ? "budi" : "guest";
	const chunks: Buffer[] = [];
	for await (const chunk of request) chunks.push(chunk as Buffer);
	const { pathname } = new URL(request.url ?? "/", "http://localhost");
	const method = request.method === "POST" ? "POST" : "GET";
	const { status, body } = await shop.send({ persona, method, path: decodeURIComponent(pathname), body: Buffer.concat(chunks).toString() || undefined });
	response.writeHead(status, { "content-type": "application/json" });
	response.end(body);
}).listen(port, "127.0.0.1", () => console.log(`Toko Contoh versi ${version} siap di http://127.0.0.1:${port}. Token uji: "Bearer ani-demo" dan "Bearer budi-demo".`));
