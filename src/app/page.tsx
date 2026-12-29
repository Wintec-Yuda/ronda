import Link from "next/link";
import { LESSONS } from "@/modules/lessons/lessons";

export default function HomePage() {
	return (
		<div className="mx-auto max-w-2xl">
			<h1 className="text-4xl leading-[1.1] font-bold tracking-tight text-balance sm:text-5xl">Belajar pentesting, satu tes satu waktu</h1>
			<p className="mt-5 text-lg text-muted">Serang toko contoh, lihat apa yang bocor, lalu lihat cara menahannya. Datanya karangan, jadi aman dicoba.</p>
			<ol className="mt-10 divide-y divide-line overflow-hidden rounded-xl border border-line bg-surface">
				{LESSONS.map(({ slug, title, question }, index) => (
					<li key={slug}>
						<Link href={`/lessons/${slug}`} className="flex items-center gap-4 px-4 py-4 hover:bg-code sm:px-5">
							<span aria-hidden className="grid size-9 shrink-0 place-items-center rounded-full bg-accent text-sm font-bold text-on-accent">
								{index + 1}
							</span>
							<span className="min-w-0 flex-1">
								<span className="block font-semibold">{title}</span>
								<span className="block text-muted">{question}</span>
							</span>
							<span className="text-sm font-semibold text-accent">Mulai</span>
						</Link>
					</li>
				))}
			</ol>
			<p className="mt-8 text-sm text-muted">
				Mencari pemeriksa akses API yang lama?{" "}
				<Link href="/access" className="font-medium text-accent underline underline-offset-4">
					Buka di sini
				</Link>
			</p>
		</div>
	);
}
