import { START_BALANCE, type TransferInput, type TransferState } from "./transfer";

const MAX_VISITS = 500;

export function createTransferShop() {
	const visits = new Map<string, TransferState>();
	const read = (visit: string): TransferState => visits.get(visit) ?? { balance: START_BALANCE, last: null };

	return {
		read,
		/** origin: asal kiriman, diisi oleh browser dan tidak bisa dipalsukan oleh halaman. */
		transfer({ version, visit, to, amount }: TransferInput, origin: string | null, ownOrigin: string): TransferState {
			const { balance } = read(visit);
			// Versi bocor memang sengaja salah: asal kirimannya tidak pernah dilihat. Jangan ditiru.
			const isAccepted = (version === "leaky" || origin === ownOrigin) && amount <= balance;
			const state = { balance: isAccepted ? balance - amount : balance, last: { to, amount, origin: origin ?? "tidak disebutkan", ownOrigin, isAccepted } };
			if (!visits.has(visit) && visits.size >= MAX_VISITS) visits.delete(visits.keys().next().value!);
			visits.set(visit, state);
			return state;
		},
	};
}

export const transferShop = createTransferShop();
