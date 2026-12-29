import { storeUpload } from "@/modules/lessons/file-upload/store-upload";
import { uploadInput } from "@/modules/lessons/file-upload/upload";
import { localRoute, readJson } from "@/shared/local-route";
import { parseInput } from "@/shared/problem";

export const POST = localRoute(async (request) => storeUpload(parseInput(uploadInput, await readJson(request))));
