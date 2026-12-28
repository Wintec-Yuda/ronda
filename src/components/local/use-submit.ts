import { useState } from "react";
import { type ApiError, toApiError } from "./api";

/** Mengunci tombol selama menyimpan dan menyimpan error per field. */
export function useSubmit() {
	const [isBusy, setBusy] = useState(false);
	const [error, setError] = useState<ApiError | null>(null);
	async function submit(work: () => Promise<void>) {
		setBusy(true);
		setError(null);
		try {
			await work();
		} catch (cause) {
			setError(toApiError(cause));
		} finally {
			setBusy(false);
		}
	}
	return { isBusy, error, errors: error?.errors ?? {}, submit, clear: () => setError(null) };
}
