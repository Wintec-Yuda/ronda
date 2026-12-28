import { Suspense } from "react";
import { Demo } from "@/components/demo";

export default function HomePage() {
	return (
		<>
			<h1 className="max-w-2xl text-4xl leading-[1.1] font-bold tracking-tight text-balance sm:text-5xl">Siapa bisa melihat data siapa?</h1>
			<p className="mt-5 max-w-xl text-lg text-muted">
				Izin yang bocor tidak memunculkan error. Ronda membuka alamat API yang sama sebagai Ani, Budi, dan tamu, lalu menunjukkan siapa yang melihat lebih dari haknya.
			</p>
			<div className="mt-10">
				<Suspense>
					<Demo />
				</Suspense>
			</div>
			<section className="mt-14 max-w-xl border-t border-line pt-8">
				<h2 className="text-lg font-semibold">Yang tidak dilakukan Ronda</h2>
				<p className="mt-2 text-muted">
					Halaman ini hanya memeriksa toko contoh, langsung di browsermu. Tidak ada alamat atau token yang diminta, dan tidak ada situs lain yang dipanggil. Halaman web, GraphQL, dan aksi yang mengubah data tidak ikut diperiksa.
				</p>
			</section>
		</>
	);
}
