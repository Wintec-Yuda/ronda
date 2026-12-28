import Link from "next/link";

export default function NotFound() {
	return (
		<div className="py-16">
			<h1 className="text-3xl font-bold tracking-tight">Halaman ini tidak ada</h1>
			<p className="mt-3 text-muted">Alamatnya mungkin salah ketik atau sudah dipindah.</p>
			<Link href="/" className="mt-6 inline-block font-medium text-accent underline underline-offset-4">
				Ke halaman utama
			</Link>
		</div>
	);
}
