import { useSyncExternalStore } from "react";

function subscribe(onChange: () => void) {
	window.addEventListener("hashchange", onChange);
	return () => window.removeEventListener("hashchange", onChange);
}

/** Bagian yang terbuka disimpan di URL, jadi tombol kembali dan muat ulang tetap benar. */
export const useHash = () => useSyncExternalStore(subscribe, () => window.location.hash.slice(1), () => "");
