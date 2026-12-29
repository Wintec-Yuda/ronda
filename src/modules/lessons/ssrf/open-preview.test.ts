import { afterEach, describe, expect, it, vi } from "vitest";
import { openPreview } from "./open-preview";
import { ADDRESSES } from "./preview";
import { isPrivateIp } from "./private-ip";

const result = (version: "leaky" | "safe", address: string) => openPreview({ version, address }).result;

describe("pelajaran SSRF", () => {
	afterEach(() => void vi.unstubAllGlobals());

	it.each(["leaky", "safe"] as const)("situs umum terbuka di versi %s", (version) => expect(openPreview({ version, address: ADDRESSES.normal }).page?.title).toBe("Kopi Nusantara"));
	it.each([ADDRESSES.internal, ADDRESSES.cloud, ADDRESSES.disguised])("%s terbuka di versi bocor, ditahan di versi aman", (address) => {
		expect(result("leaky", address)).toBe("opened");
		expect(openPreview({ version: "safe", address })).toMatchObject({ result: "blocked", page: null });
	});
	it.each(["http://127.1:9000/admin", "http://2130706433:9000/admin", "http://0x7f000001:9000/admin", "http://[::1]:9000/admin", "http://[::ffff:127.0.0.1]:9000/admin"])("penulisan lain untuk alamat dalam ikut ditahan: %s", (address) => expect(result("safe", address)).toBe("blocked"));
	it.each(["", "kopi", "file:///etc/passwd", "javascript:alert(1)"])("%j bukan alamat web", (address) => expect(result("leaky", address)).toBe("invalid"));
	it("tidak pernah menghubungi jaringan sungguhan", () => {
		const fetch = vi.fn();
		vi.stubGlobal("fetch", fetch);
		expect(result("leaky", "https://example.com/")).toBe("missing");
		expect(fetch).not.toHaveBeenCalled();
	});
	it("membedakan alamat umum dan alamat dalam", () => {
		for (const ip of ["10.1.2.3", "172.31.0.1", "192.168.1.1", "fd00::1"]) expect(isPrivateIp(ip)).toBe(true);
		for (const ip of ["8.8.8.8", "172.32.0.1", "203.0.113.10", "2606:4700::1"]) expect(isPrivateIp(ip)).toBe(false);
	});
});
