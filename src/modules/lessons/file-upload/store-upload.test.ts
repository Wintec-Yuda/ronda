import { describe, expect, it } from "vitest";
import { photoType, storeUpload } from "./store-upload";
import { buildOpenedPage, SAMPLES, type SampleId, uploadInput } from "./upload";

const store = (version: "leaky" | "safe", id: SampleId) => storeUpload({ version, name: SAMPLES[id].name, data: SAMPLES[id].data }, () => "acak");

describe("pelajaran unggah file", () => {
	it("foto asli diterima di kedua versi, dan versi aman memberi nama baru", () => {
		expect(store("leaky", "photo")).toEqual({ path: "/toko/unggahan/kucing.png", opensAs: "photo", isPhoto: true, isReplaced: false });
		expect(store("safe", "photo")).toEqual({ path: "/toko/unggahan/acak.png", opensAs: "photo", isPhoto: true, isReplaced: false });
	});
	it("versi bocor menyimpan halaman web, dan bisa menimpa halaman depan", () => {
		expect(store("leaky", "page")).toMatchObject({ path: "/toko/unggahan/kucing.html", opensAs: "page" });
		expect(store("leaky", "replace")).toMatchObject({ path: "/toko/beranda.html", isReplaced: true });
	});
	it.each(["page", "disguised", "replace"] as const)("versi aman menolak %s", (id) => expect(store("safe", id).path).toBeNull());
	it.each(["../beranda.html", "/toko/beranda.html", "a.png/../../beranda.html"])("nama %s tidak dipakai versi aman walaupun isinya foto", (name) => expect(storeUpload({ version: "safe", name, data: SAMPLES.photo.data }, () => "acak").path).toBe("/toko/unggahan/acak.png"));
	it("mengenali jenis foto dari isinya", () => {
		expect(photoType(Buffer.from("ffd8ffe000", "hex"))).toBe("jpg");
		expect(photoType(Buffer.from("RIFF0000WEBPVP8 "))).toBe("webp");
		expect(photoType(Buffer.from("<svg onload=alert(1)>"))).toBeNull();
		expect(photoType(Buffer.alloc(0))).toBeNull();
	});
	it("isi yang bukan base64 atau terlalu besar ditolak", () => {
		expect(uploadInput.safeParse({ version: "safe", name: "a.png", data: "<svg>" }).success).toBe(false);
		expect(uploadInput.safeParse({ version: "safe", name: "a.png", data: "A".repeat(4004) }).success).toBe(false);
	});
	it("halaman yang dibuka tidak punya jalur ke internet", () => expect(buildOpenedPage(SAMPLES.page, "page")).toContain("default-src 'none'"));
});
