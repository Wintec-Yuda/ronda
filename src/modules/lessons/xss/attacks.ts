/** Serangan yang dicoba pembaca. Hanya berjalan di bingkai terkurung milik halaman pelajaran. */
export const ATTACKS = {
	takeover: `<img src=x onerror="judul.innerText='Toko ini dibajak'">`,
	steal: `<img src=x onerror="parent.postMessage(kode.innerText, '*')">`,
};
