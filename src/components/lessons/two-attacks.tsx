"use client";

import { type ReactNode, useState } from "react";

type Attack = { intro: string; lab: ReactNode };

/** Satu serangan tampil lebih dulu. Yang kedua dibuka lewat tautan, supaya layarnya tetap berisi satu hal. */
export function TwoAttacks({ first, second, more, back = "Kembali ke serangan pertama" }: { first: Attack; second: Attack; more: string; back?: string }) {
	const [isSecond, setIsSecond] = useState(false);
	const { intro, lab } = isSecond ? second : first;
	return (
		<>
			<p>{intro}</p>
			<div key={String(isSecond)}>{lab}</div>
			<p className="text-base">
				<button type="button" onClick={() => setIsSecond(!isSecond)} className="min-h-11 text-left font-medium text-accent underline underline-offset-4">
					{isSecond ? back : more}
				</button>
			</p>
		</>
	);
}
