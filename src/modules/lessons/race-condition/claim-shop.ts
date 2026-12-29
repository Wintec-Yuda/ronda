import { type ClaimInput, type ClaimState, SHOES_PRICE, START_BALANCE, VOUCHER_AMOUNT } from "./claim";

const MAX_VISITS = 500;
/** Lama database menjawab. Dibuat agak lama, supaya kiriman yang barengan selalu bertemu. */
const DATABASE_MS = 150;

export function createClaimShop(wait = () => new Promise<void>((resolve) => setTimeout(resolve, DATABASE_MS))) {
	const visits = new Map<string, ClaimState>();
	function open(visit: string): ClaimState {
		const known = visits.get(visit);
		if (known) return known;
		if (visits.size >= MAX_VISITS) visits.delete(visits.keys().next().value!);
		const state: ClaimState = { balance: START_BALANCE, accepted: 0, log: [] };
		visits.set(visit, state);
		return state;
	}

	return {
		read: (visit: string): ClaimState => open(visit),
		async claim({ version, action, visit, number }: ClaimInput): Promise<ClaimState> {
			const state = open(visit);
			const isAllowed = () => (action === "voucher" ? state.accepted === 0 : state.balance >= SHOES_PRICE);
			const refuse = () => state.log.push({ number, event: "refused" });
			function accept() {
				state.balance += action === "voucher" ? VOUCHER_AMOUNT : -SHOES_PRICE;
				state.accepted += 1;
				state.log.push({ number, event: "accepted" });
			}

			if (version === "safe") {
				// Memeriksa dan mencatat dalam satu langkah, seperti satu perintah update di database.
				await wait();
				if (isAllowed()) accept();
				else refuse();
				return state;
			}
			// Versi bocor memang sengaja salah: ada jeda antara memeriksa dan mencatat. Jangan ditiru.
			const wasAllowed = isAllowed();
			if (wasAllowed) state.log.push({ number, event: "checked" });
			await wait();
			if (wasAllowed) accept();
			else refuse();
			return state;
		},
	};
}

export const claimShop = createClaimShop();
