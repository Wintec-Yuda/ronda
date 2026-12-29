"use client";

import Link from "next/link";
import { type ReactNode, useEffect, useRef } from "react";
import { useHash } from "../use-hash";

export type LessonStep = { id: string; name: string; title: string; content: ReactNode };

const link = "inline-flex min-h-12 items-center rounded-md px-6 font-semibold";

/** Satu layar satu langkah. Semua pelajaran memakai susunan ini. */
export function LessonSteps({ title, steps }: { title: string; steps: LessonStep[] }) {
	const hash = useHash();
	const index = Math.max(0, steps.findIndex(({ id }) => id === hash));
	const step = steps[index];
	const heading = useRef<HTMLHeadingElement>(null);
	const shown = useRef(step.id);
	useEffect(() => {
		if (shown.current === step.id) return;
		shown.current = step.id;
		window.scrollTo(0, 0);
		heading.current?.focus();
	}, [step.id]);

	return (
		<div className="mx-auto max-w-2xl">
			<div className="flex items-center justify-between gap-4 text-sm">
				<Link href="/" className="py-1 font-medium text-accent underline-offset-4 hover:underline">
					Semua tes
				</Link>
				<p className="font-medium text-muted">{title}</p>
			</div>
			<ol aria-label="Langkah" className="mt-4 grid grid-cols-4 gap-2">
				{steps.map(({ id, name }, position) => (
					<li key={id}>
						<a href={`#${id}`} aria-current={position === index ? "step" : undefined} className={`block border-t-4 pt-2 pb-1 text-sm ${position <= index ? "border-accent" : "border-line"} ${position === index ? "font-bold" : "text-muted hover:text-fg"}`}>
							{position + 1}. {name}
						</a>
					</li>
				))}
			</ol>
			<h1 ref={heading} tabIndex={-1} className="mt-10 text-3xl leading-tight font-bold tracking-tight text-balance outline-none! sm:text-4xl">
				{step.title}
			</h1>
			<div key={step.id} className="mt-4 space-y-6 text-lg">
				{step.content}
			</div>
			<div className="mt-10 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-6">
				{index > 0 ? (
					<a href={`#${steps[index - 1].id}`} className={`${link} border border-line bg-surface hover:border-muted`}>
						Kembali
					</a>
				) : (
					<span />
				)}
				{index < steps.length - 1 ? (
					<a href={`#${steps[index + 1].id}`} className={`${link} bg-accent text-on-accent hover:opacity-90`}>
						Lanjut: {steps[index + 1].name}
					</a>
				) : (
					<Link href="/" className={`${link} bg-accent text-on-accent hover:opacity-90`}>
						Selesai
					</Link>
				)}
			</div>
		</div>
	);
}
