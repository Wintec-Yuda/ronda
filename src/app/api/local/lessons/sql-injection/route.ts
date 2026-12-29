import { searchInput } from "@/modules/lessons/sql-injection/query";
import { searchProducts } from "@/modules/lessons/sql-injection/search";
import { localRoute, readJson } from "@/shared/local-route";
import { parseInput } from "@/shared/problem";

export const POST = localRoute(async (request) => searchProducts(parseInput(searchInput, await readJson(request))));
