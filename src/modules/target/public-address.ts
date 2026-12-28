import { lookup } from "node:dns/promises";
import { BlockList, isIP } from "node:net";

const blocked = new BlockList();
for (const [address, prefix] of [["0.0.0.0", 8], ["10.0.0.0", 8], ["100.64.0.0", 10], ["127.0.0.0", 8], ["169.254.0.0", 16], ["172.16.0.0", 12], ["192.0.0.0", 24], ["192.168.0.0", 16], ["198.18.0.0", 15], ["224.0.0.0", 3]] as const) blocked.addSubnet(address, prefix, "ipv4");
// Hanya 2000::/3 yang dipakai di internet, jadi sisanya dianggap jaringan dalam.
const publicV6 = new BlockList();
publicV6.addSubnet("2000::", 3, "ipv6");

export function isPublicAddress(address: string): boolean {
	if (isIP(address) === 4) return !blocked.check(address, "ipv4");
	return isIP(address) === 6 && publicV6.check(address, "ipv6");
}

/** Domain online tidak boleh mengarah ke laptop atau jaringan rumah. */
export async function pointsToInternet(hostname: string): Promise<boolean> {
	const addresses = await lookup(hostname, { all: true });
	return addresses.length > 0 && addresses.every(({ address }) => isPublicAddress(address));
}
