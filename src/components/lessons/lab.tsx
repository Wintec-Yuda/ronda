import { type ReactNode, useState } from "react";
import { Button, inputClass } from "../ui";

export type Verdict = { tone: "leak" | "safe" | "plain"; text: string };

const TONES = { leak: "border-leak bg-leak-soft text-leak", safe: "border-safe bg-safe-soft text-safe", plain: "border-line bg-code text-fg" };

/** Kotak latihan yang dipakai semua pelajaran: isi, kirim, lalu hasilnya muncul di bawah. */
export function Lab({ children }: { children: ReactNode }) {
	return <div className="overflow-hidden rounded-xl border border-line bg-surface text-base">{children}</div>;
}

type FormProps = { label: string; start: string; submitLabel: string; isBusy?: boolean; isLong?: boolean; error?: string | null; onSend: (text: string) => void };

export function LabForm({ label, start, submitLabel, isBusy, isLong, error, onSend }: FormProps) {
	const [text, setText] = useState(start);
	const field = { id: "lab-input", value: text, maxLength: 200, autoComplete: "off", autoCapitalize: "off", spellCheck: false };
	const fieldClass = `${inputClass} min-h-12 min-w-0 flex-1 basis-60 font-mono`;
	return (
		<form
			className="p-5"
			onSubmit={(event) => {
				event.preventDefault();
				onSend(text);
			}}
		>
			<label htmlFor="lab-input" className="font-semibold">
				{label}
			</label>
			<div className="mt-1 flex flex-wrap items-end gap-2">
				{isLong ? <textarea {...field} rows={3} onChange={(event) => setText(event.target.value)} className={`${fieldClass} py-2.5`} /> : <input {...field} onChange={(event) => setText(event.target.value)} className={fieldClass} />}
				<Button type="submit" disabled={isBusy} className="min-h-12 px-6 text-base">
					{submitLabel}
				</Button>
			</div>
			{text !== start && (
				<button type="button" onClick={() => setText(start)} className="mt-1 min-h-11 text-sm font-medium text-accent underline underline-offset-4">
					Kembalikan isian contoh
				</button>
			)}
			{error && (
				<p role="alert" className="mt-3 text-leak">
					{error}
				</p>
			)}
		</form>
	);
}

export function VerdictBox({ tone, text }: Verdict) {
	return <p className={`rounded-lg border-l-4 px-4 py-3 font-semibold ${TONES[tone]}`}>{text}</p>;
}

/** Yang benar-benar sampai ke server atau browser. Bagian dari pembaca diberi warna lewat Typed. */
export function Received({ title, note, children }: { title: string; note: string; children: ReactNode }) {
	return (
		<div>
			<p className="text-sm font-semibold">{title}</p>
			<pre className="mt-2 rounded-lg bg-code p-4 font-mono text-sm leading-relaxed break-words whitespace-pre-wrap">{children}</pre>
			<p className="mt-2 text-sm text-muted">{note}</p>
		</div>
	);
}

export const Typed = ({ children }: { children: string }) => <mark className="rounded bg-lamp px-0.5 text-[#141b2d]">{children}</mark>;

/** Daftar nama dan isinya. Merah kalau itu data orang lain. */
export function FactList({ facts, isStolen }: { facts: [string, string][]; isStolen?: boolean }) {
	return (
		<dl className={`divide-y divide-line ${isStolen ? "text-leak" : ""}`}>
			{facts.map(([label, value]) => (
				<div key={label} className="flex flex-wrap justify-between gap-x-4 py-2.5">
					<dt className={isStolen ? "" : "text-muted"}>{label}</dt>
					<dd className="font-medium break-all">{value}</dd>
				</div>
			))}
		</dl>
	);
}
