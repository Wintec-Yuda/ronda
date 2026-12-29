import { profileInput } from "@/modules/lessons/mass-assignment/profile";
import { saveProfile } from "@/modules/lessons/mass-assignment/save-profile";
import { localRoute, readJson } from "@/shared/local-route";
import { parseInput } from "@/shared/problem";

export const POST = localRoute(async (request) => saveProfile(parseInput(profileInput, await readJson(request))));
