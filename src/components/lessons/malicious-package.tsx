"use client";

import { COMMANDS } from "@/modules/lessons/malicious-package/install";
import { CopyButton } from "../copy-button";
import { InstallLab } from "./install-lab";
import { LessonSteps } from "./lesson-steps";
import { TwoAttacks } from "./two-attacks";

const PROMPT = `Periksa paket npm di proyek saya. Jangan memasang atau menghapus apa pun sebelum saya setuju.
- Buat daftar paket langsung di package.json, dan jelaskan kegunaan masing-masing dalam satu kalimat.
- Tandai nama yang mirip paket terkenal, paket yang baru dibuat, dan yang tidak punya repo atau pemilik yang jelas.
- Tandai paket yang tidak dipakai di kode, atau bisa diganti fitur bawaan.
- Buat daftar paket yang punya skrip pemasangan, dan jelaskan mana yang memang membutuhkannya.
- Pastikan package-lock.json ada di git, dan server serta CI memakai npm ci.
- Usulkan .npmrc dengan ignore-scripts=true dan min-release-age=7. Cek dulu versi npm saya mendukungnya, dan sebutkan apa yang bisa berhenti bekerja.
- Jalankan npm audit, lalu jelaskan mana yang benar-benar berpengaruh ke aplikasi saya.
- Sebelum menyarankan paket baru, buktikan paketnya ada dan tunjukkan repo resminya. Jangan menebak nama.
Tunjukkan hasilnya sebagai daftar, dari yang paling mendesak.`;

const STEPS = [
	{
		id: "normal",
		name: "Kenali",
		title: "Memasang paket orang lain",
		content: (
			<>
				<p>Sari membuat toko online dan butuh paket untuk menulis tanggal. Satu perintah, dan kode buatan orang lain masuk ke proyeknya.</p>
				<InstallLab version="leaky" start={COMMANDS.normal} submitLabel="Jalankan" />
				<p>Yang jarang diketahui: paket boleh menitipkan skrip yang langsung jalan saat dipasang, sebelum kodenya kamu pakai.</p>
				<p className="text-base text-muted">Semua paket di sini karangan. Tidak ada yang sungguh dipasang di laptopmu.</p>
			</>
		),
	},
	{
		id: "attack",
		name: "Serang",
		title: "Satu huruf yang hilang",
		content: (
			<>
				<TwoAttacks
					first={{ intro: "Budi membuat paket bernama toko-tangal, dengan satu g. Lalu ia menunggu ada yang salah ketik.", lab: <InstallLab version="leaky" start={COMMANDS.typo} submitLabel="Jalankan" /> }}
					second={{ intro: "Kali ini namanya benar, dan paketnya memang terpercaya. Tapi akun pembuatnya dibobol, dan Budi merilis versi baru tiga jam lalu.", lab: <InstallLab version="leaky" start={COMMANDS.update} submitLabel="Jalankan" /> }}
					more="Coba serangan yang lebih licik: paket asli yang dibajak"
				/>
				<details className="rounded-xl border border-line bg-surface p-5 text-base">
					<summary className="cursor-pointer font-semibold">Kenapa bisa begitu?</summary>
					<ul className="mt-3 list-disc space-y-2 pl-5">
						<li>Siapa pun boleh menerbitkan paket, dengan nama apa pun yang belum dipakai.</li>
						<li>Skrip pemasangan berjalan sebagai kamu. Ia bisa membaca .env, kunci, dan file lain di laptopmu.</li>
						<li>npm memasang versi terbaru yang cocok, walaupun baru dirilis beberapa menit lalu.</li>
						<li>AI kadang mengarang nama paket. Kalau ada orang yang lebih dulu mendaftarkan nama itu, isinya terserah dia.</li>
					</ul>
				</details>
			</>
		),
	},
	{
		id: "defend",
		name: "Tahan",
		title: "Perintah yang sama, npm yang lebih hati-hati",
		content: (
			<>
				<TwoAttacks
					first={{ intro: "Sari masih salah ketik. Tapi sekarang skrip dari paket tidak boleh jalan otomatis.", lab: <InstallLab version="safe" start={COMMANDS.typo} submitLabel="Jalankan lagi" /> }}
					second={{ intro: "npm hanya mengambil versi yang umurnya minimal 7 hari. Versi bajakan biasanya ketahuan dan dihapus sebelum itu.", lab: <InstallLab version="safe" start={COMMANDS.update} submitLabel="Jalankan lagi" /> }}
					more="Coba juga paket asli yang dibajak"
				/>
				<p className="text-base">Ini mengurangi risiko, bukan menghilangkannya. Kode jahat di dalam paket tetap bisa jalan saat aplikasimu memakainya, jadi nama paketnya tetap harus dicek.</p>
			</>
		),
	},
	{
		id: "fix",
		name: "Perbaiki",
		title: "Cara memasang paket dengan aman",
		content: (
			<>
				<p>Aturannya satu: setiap paket adalah kode orang asing yang kamu undang masuk. Cek dulu orangnya.</p>
				<div className="space-y-4 text-base">
					<figure>
						<figcaption className="font-semibold text-leak">Salah, langsung pasang nama dari saran atau ingatan</figcaption>
						<pre className="mt-2 overflow-x-auto rounded-lg border border-line bg-code p-4 font-mono text-sm">npm install nama-paket</pre>
					</figure>
					<figure>
						<figcaption className="font-semibold text-safe">Benar, lihat dulu siapa pembuatnya dan mana reponya</figcaption>
						<pre className="mt-2 overflow-x-auto rounded-lg border border-line bg-code p-4 font-mono text-sm">npm view nama-paket</pre>
					</figure>
					<figure>
						<figcaption className="font-semibold text-safe">Benar, isi file .npmrc di proyekmu</figcaption>
						<pre className="mt-2 overflow-x-auto rounded-lg border border-line bg-code p-4 font-mono text-sm">{`ignore-scripts=true
min-release-age=7`}</pre>
					</figure>
					<figure>
						<figcaption className="font-semibold text-safe">Benar, di server pasang persis isi package-lock.json</figcaption>
						<pre className="mt-2 overflow-x-auto rounded-lg border border-line bg-code p-4 font-mono text-sm">npm ci</pre>
					</figure>
				</div>
				<p className="text-base">Pengaturan min-release-age butuh npm yang cukup baru. Beberapa paket juga memang perlu skripnya, misalnya untuk mengolah gambar, jadi coba dulu aplikasimu setelah mengubahnya.</p>
				<p className="text-base">Terlanjur memasang paket jahat? Menghapusnya tidak cukup. Ganti semua kunci dan password yang ada di laptop itu.</p>
				<div className="rounded-xl border border-line bg-surface p-5 text-base">
					<p className="font-semibold">Biar AI yang memeriksa paketmu</p>
					<p className="mt-1 mb-4 text-muted">Salin prompt ini, lalu tempel ke AI yang bisa membaca proyekmu.</p>
					<CopyButton text={PROMPT} label="Salin prompt" />
				</div>
			</>
		),
	},
];

export const MaliciousPackageLesson = () => <LessonSteps title="Paket berbahaya" steps={STEPS} />;
