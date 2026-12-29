import { describe, expect, it } from "vitest";
import { COMMANDS } from "./install";
import { installPackage } from "./install-package";

describe("pelajaran paket berbahaya", () => {
	it.each(["leaky", "safe"] as const)("paket asli terpasang tanpa skrip di versi %s", (version) => expect(installPackage({ version, command: COMMANDS.normal })).toMatchObject({ result: "installed", script: "none", stolen: null }));
	it("salah ketik: bocor mencuri .env, aman tidak menjalankan skripnya", () => {
		expect(installPackage({ version: "leaky", command: COMMANDS.typo })).toMatchObject({ script: "ran", stolen: expect.stringContaining("PAYMENT_KEY") });
		expect(installPackage({ version: "safe", command: COMMANDS.typo })).toMatchObject({ result: "installed", picked: { isMalicious: true }, script: "blocked", stolen: null });
	});
	it("versi baru yang dibajak: bocor memasangnya, aman memilih versi lama", () => {
		expect(installPackage({ version: "leaky", command: COMMANDS.update })).toMatchObject({ picked: { version: "1.4.1" }, script: "ran" });
		expect(installPackage({ version: "safe", command: COMMANDS.update })).toMatchObject({ picked: { version: "1.4.0", isMalicious: false }, skippedVersion: "1.4.1", stolen: null });
	});
	it("versi terlalu baru yang diminta langsung ditolak", () => expect(installPackage({ version: "safe", command: "npm install toko-rupiah@1.4.1" }).result).toBe("too_new"));
	it("paket yang tidak ada", () => expect(installPackage({ version: "leaky", command: "npm i toko-ongkir" }).result).toBe("unknown"));
	it.each(["ls", "npm install toko-tanggal; ls", "npm install $(whoami)"])("perintah lain tidak dikenali: %s", (command) => expect(installPackage({ version: "leaky", command }).result).toBe("bad_command"));
});
