import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Demo } from "@/components/demo";
import { FINDINGS, SEVERITY_LABELS } from "@/modules/findings/findings";
import { isLocalEnabled } from "@/shared/local-mode";

export const metadata: Metadata = { title: "Pemeriksa akses API" };

export default function AccessPage() {
	return (
		<>
			<div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-6">
				<div>
					<h1 className="max-w-2xl text-4xl leading-[1.1] font-bold tracking-tight text-balance sm:text-5xl">Siapa bisa melihat data siapa di API-mu?</h1>
					<p className="mt-5 max-w-xl text-lg text-muted">Izin yang bocor tidak memunculkan error. Ronda membuka alamat yang sama sebagai beberapa akun dan sebagai tamu, lalu menunjukkan siapa yang melihat lebih dari haknya.</p>
				</div>
				{isLocalEnabled() && (
					<Link href="/local" className="inline-flex min-h-11 items-center rounded-md border border-accent px-5 font-semibold text-accent hover:bg-code">
						Periksa API-mu
					</Link>
				)}
			</div>
			<div className="mt-10 border-t border-line pt-8">
				<Suspense>
					<Demo />
				</Suspense>
			</div>
			<section className="mt-14 border-t border-line pt-8">
				<h2 className="text-lg font-semibold">Yang dicari</h2>
				<ul className="mt-3 divide-y divide-line rounded-lg border border-line bg-surface">
					{FINDINGS.map(({ slug, title, summary, severity }) => (
						<li key={slug}>
							<Link href={`/findings/${slug}`} className="grid gap-x-4 gap-y-0.5 px-4 py-3 hover:bg-code sm:grid-cols-[5rem_1fr]">
								<span className="text-sm font-semibold text-muted">{SEVERITY_LABELS[severity]}</span>
								<span>
									<span className="font-medium">{title}</span>
									<span className="block text-sm text-muted">{summary}</span>
								</span>
							</Link>
						</li>
					))}
				</ul>
			</section>
			<section className="mt-14 max-w-xl border-t border-line pt-8">
				<h2 className="text-lg font-semibold">Yang tidak dilakukan</h2>
				<p className="mt-2 text-muted">Ronda tidak mengubah data dan tidak memeriksa server yang belum terbukti milikmu. Halaman web, GraphQL, dan aksi yang menyimpan atau menghapus belum diperiksa. Contoh di halaman ini berjalan di browsermu, tanpa memanggil situs lain.</p>
			</section>
		</>
	);
}
