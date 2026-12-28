import type { Account } from "@/modules/check/types";

export function importPrompt(accounts: Account[], isOnline: boolean): string {
	const names = accounts.length > 0 ? accounts : [{ id: "a", name: "Pengguna A" }, { id: "b", name: "Pengguna B" }];
	const [first] = names;
	const people = names.map(({ name, seesAll }) => `"${name}"${seesAll ? " (boleh melihat data akun lain)" : ""}`).join(", ");
	const post = `,\n  { "method": "POST", "path": "/rpc/get_order", "body": "{\\"id\\": \\"{id}\\"}", "sampleId": "42", "allowed": ["${first.name}"] }`;
	return `Buat daftar endpoint yang hanya membaca data di proyek ini, untuk diperiksa izinnya. Jangan mengubah kode.

Balas hanya dengan JSON berbentuk:
[
  { "method": "GET", "path": "/orders/{id}", "sampleId": "42", "allowed": ["${first.name}"], "markers": { "${first.name}": "Jalan Mawar 1" } }${isOnline ? "" : post}
]

Aturan:
- Hanya endpoint yang membaca. Lewati semua yang menyimpan, mengubah, menghapus, mengirim, atau menjalankan job.
${isOnline ? "- Hanya GET." : "- POST hanya kalau memang dipakai untuk membaca, misalnya fungsi database yang ditandai stable."}
- allowed berisi siapa yang SEHARUSNYA boleh menurut dokumen atau aturan bisnis, bukan menurut kode sekarang. Pilihannya: ${people}, dan "guest" untuk tanpa login. Kalau tidak pasti, tanyakan dulu.
- Id ditulis {id}, dan sampleId diisi contoh milik akun yang boleh di data uji.
- markers berisi teks yang hanya ada di data satu akun, minimal 4 huruf, dan tidak boleh sama dengan sampleId. Wajib untuk endpoint yang isinya berbeda per akun.
- Jangan menulis token, password, atau data pengguna asli.`;
}
