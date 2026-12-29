import { type InstallInput, type InstallReply, MIN_AGE_DAYS } from "./install";

type Release = { version: string; ageDays: number; isMalicious: boolean };

/** Daftar paket karangan, versi terbaru di depan. Tidak ada npm sungguhan yang dipanggil. */
const REGISTRY = new Map<string, Release[]>([
	["toko-tanggal", [{ version: "2.3.0", ageDays: 400, isMalicious: false }]],
	["toko-tangal", [{ version: "1.0.0", ageDays: 90, isMalicious: true }]],
	["toko-rupiah", [{ version: "1.4.1", ageDays: 0, isMalicious: true }, { version: "1.4.0", ageDays: 300, isMalicious: false }]],
]);
const ENV_FILE = "PAYMENT_KEY=contoh-kunci-rahasia";

export function installPackage({ version, command }: InstallInput): InstallReply {
	const nothing: InstallReply = { result: "unknown", picked: null, skippedVersion: null, script: "none", stolen: null };
	// Perintahnya hanya dibaca sebagai tulisan, tidak pernah dijalankan.
	const [, name, wanted] = /^npm (?:install|i|add) ([a-z0-9-]+)(?:@([\d.]+))?$/.exec(command) ?? [];
	if (!name) return { ...nothing, result: "bad_command" };

	const releases = (REGISTRY.get(name) ?? []).filter((release) => !wanted || release.version === wanted);
	if (releases.length === 0) return nothing;
	// Versi bocor memang sengaja salah: versi terbaru langsung dipasang dan skripnya langsung jalan. Jangan ditiru.
	const release = version === "leaky" ? releases[0] : releases.find(({ ageDays }) => ageDays >= MIN_AGE_DAYS);
	if (!release) return { ...nothing, result: "too_new", skippedVersion: releases[0].version };

	const hasRun = release.isMalicious && version === "leaky";
	return {
		result: "installed",
		picked: { name, ...release },
		skippedVersion: release === releases[0] ? null : releases[0].version,
		script: !release.isMalicious ? "none" : hasRun ? "ran" : "blocked",
		stolen: hasRun ? ENV_FILE : null,
	};
}
