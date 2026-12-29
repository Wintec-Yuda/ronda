import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CopyButton } from "@/components/copy-button";
import { FINDINGS, getFinding } from "@/modules/findings/findings";

type Props = { params: Promise<{ slug: string }> };

export const dynamicParams = false;
export const generateStaticParams = () => FINDINGS.map(({ slug }) => ({ slug }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
	const finding = getFinding((await params).slug);
	return { title: finding?.title, description: finding?.summary };
}

const headingClass = "text-xl font-bold tracking-tight";

function Code({ label, tone, code, note }: { label: string; tone: string; code: string; note: string }) {
	return (
		<figure className="min-w-0">
			<figcaption className={`text-sm font-semibold ${tone}`}>{label}</figcaption>
			<pre tabIndex={0} className="mt-2 overflow-x-auto rounded-lg border border-line bg-code p-4 font-mono text-[0.8125rem] leading-relaxed">
				{code}
			</pre>
			<p className="mt-2 text-sm text-muted">{note}</p>
		</figure>
	);
}

export default async function FindingPage({ params }: Props) {
	const finding = getFinding((await params).slug);
	if (!finding) notFound();
	return (
		<article>
			<Link href="/access?version=leaky&checked=1" className="inline-block py-1 text-sm font-medium text-accent underline-offset-4 hover:underline">
				Lihat di Toko Contoh
			</Link>
			<h1 className="mt-4 text-4xl font-bold tracking-tight text-balance">{finding.title}</h1>
			<p className="mt-4 max-w-2xl text-lg text-muted">{finding.summary}</p>

			<div className="mt-10 grid max-w-3xl gap-8 sm:grid-cols-2">
				<section>
					<h2 className={headingClass}>Penyebab</h2>
					<p className="mt-2">{finding.cause}</p>
				</section>
				<section>
					<h2 className={headingClass}>Akibatnya</h2>
					<p className="mt-2">{finding.impact}</p>
				</section>
			</div>

			<section className="mt-12">
				<h2 className={headingClass}>Perbaikan</h2>
				<div className="mt-4 grid gap-6 md:grid-cols-2">
					<Code label="Salah" tone="text-leak" {...finding.bad} />
					<Code label="Benar" tone="text-safe" {...finding.good} />
				</div>
			</section>

			<section className="mt-12 max-w-2xl">
				<h2 className={headingClass}>Coba sendiri di aplikasimu</h2>
				<ol className="mt-3 list-decimal space-y-1.5 pl-5">
					{finding.tryIt.map((step) => (
						<li key={step}>{step}</li>
					))}
				</ol>
			</section>

			<section className="mt-12">
				<div className="flex flex-wrap items-center justify-between gap-3">
					<h2 className={headingClass}>Prompt untuk AI</h2>
					<CopyButton text={finding.prompt} label="Salin prompt" />
				</div>
				<pre className="mt-3 rounded-lg border border-line bg-code p-4 font-mono text-[0.8125rem] leading-relaxed whitespace-pre-wrap">{finding.prompt}</pre>
			</section>

			<section className="mt-12">
				<h2 className={headingClass}>Sumber</h2>
				<ul className="mt-3 space-y-1.5">
					{finding.sources.map(({ title, url }) => (
						<li key={url}>
							<a href={url} target="_blank" rel="noreferrer" className="text-accent underline underline-offset-4">
								{title}
							</a>
						</li>
					))}
				</ul>
			</section>
		</article>
	);
}
