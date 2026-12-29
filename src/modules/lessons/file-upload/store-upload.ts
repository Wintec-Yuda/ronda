import { posix } from "node:path";
import type { UploadInput, UploadReply } from "./upload";

/** Penyimpanan tiruan. Tidak ada file yang ditulis ke laptop pemakainya. */
const EXISTING = new Set(["/toko/beranda.html"]);
const FOLDER = "/toko/unggahan";

/** Jenis foto dibaca dari awal isinya, karena nama file bisa ditulis sesuka pengirim. */
export function photoType(bytes: Buffer): "png" | "jpg" | "webp" | null {
	if (bytes.subarray(0, 8).equals(Buffer.from("89504e470d0a1a0a", "hex"))) return "png";
	if (bytes.subarray(0, 3).equals(Buffer.from("ffd8ff", "hex"))) return "jpg";
	if (bytes.toString("latin1", 0, 4) === "RIFF" && bytes.toString("latin1", 8, 12) === "WEBP") return "webp";
	return null;
}

function opensAs(path: string): UploadReply["opensAs"] {
	if (/\.(png|jpe?g|webp)$/i.test(path)) return "photo";
	return /\.html?$/i.test(path) ? "page" : "other";
}

export function storeUpload({ version, name, data }: UploadInput, createName: () => string = () => crypto.randomUUID()): UploadReply {
	const type = photoType(Buffer.from(data, "base64"));
	if (version === "safe" && !type) return { path: null, opensAs: "other", isPhoto: false, isReplaced: false };
	// Versi bocor memang sengaja salah: nama dari pengirim dipakai apa adanya, dan isinya tidak dilihat. Jangan ditiru.
	const path = posix.join(FOLDER, version === "leaky" ? name : `${createName()}.${type}`);
	return { path, opensAs: opensAs(path), isPhoto: type !== null, isReplaced: EXISTING.has(path) };
}
