"use client";

import { type ReactNode, useId, useState } from "react";
import { type CellState, cellState } from "@/modules/check/cell-state";
import { ACCESS_LABELS, type Account, type CheckResult, type Endpoint, GUEST_ACCOUNT, whoMaySee } from "@/modules/check/types";
import { VerdictBadge } from "./badges";

const CELL: Record<CellState | "rule", string> = {
	leak: "bg-leak text-bg font-bold",
	doubt: "bg-unclear-soft text-unclear font-semibold",
	ok: "bg-code text-fg",
	none: "text-muted",
	rule: "border border-dashed border-line text-muted",
};

const columnsFor = (people: number) => ({ "--columns": `minmax(0,1fr) repeat(${people}, minmax(4.75rem, 7rem)) 6.5rem 1.25rem` }) as React.CSSProperties;
const rowClass = "grid w-full grid-cols-[minmax(0,1fr)_auto_1.25rem] items-center gap-x-1.5 gap-y-2 px-4 py-2 text-left text-sm md:grid-cols-(--columns)";

function Cell({ name, tone, children }: { name: string; tone: keyof typeof CELL; children: ReactNode }) {
	return (
		<span className={`flex min-h-9 items-center justify-center gap-1 rounded px-2 text-center ${CELL[tone]}`}>
			<span className="font-normal md:sr-only">{name}: </span>
			{children}
		</span>
	);
}

function Head({ people }: { people: Account[] }) {
	return (
		<div aria-hidden style={columnsFor(people.length)} className={`${rowClass} hidden border-b border-line text-muted md:grid`}>
			<span>Alamat</span>
			{people.map(({ id, name }) => (
				<span key={id} title={name} className="truncate text-center">
					{name}
				</span>
			))}
			<span className="text-right">Hasil</span>
			<span />
		</div>
	);
}

/** Di ponsel, kotak akunnya turun ke baris kedua dan memakai nama. */
const cellsClass = "order-last col-span-full flex flex-wrap gap-1.5 md:order-none md:contents";

export function Legend() {
	return (
		<ul aria-label="Arti warna" className="flex flex-wrap gap-x-5 gap-y-1 text-sm text-muted">
			{([["ok", "Sesuai aturan"], ["leak", "Melihat yang bukan haknya"], ["doubt", "Belum bisa dipastikan"]] as const).map(([tone, text]) => (
				<li key={tone} className="flex items-center gap-2">
					<span aria-hidden className={`size-3 rounded-sm ${{ ok: "border border-muted bg-code", leak: "bg-leak", doubt: "bg-unclear" }[tone]}`} />
					{text}
				</li>
			))}
		</ul>
	);
}

type Row = { result: CheckResult; mark?: ReactNode; note?: string; detail?: ReactNode };

const rowKey = ({ endpointId, label }: CheckResult) => endpointId ?? label;

/** Tabel akun x alamat. Tiap baris bisa dibuka untuk melihat bukti dan perbaikannya. */
export function Matrix({ rows, accounts }: { rows: Row[]; accounts: Account[] }) {
	const people = [...accounts, GUEST_ACCOUNT];
	const id = useId();
	const [open, setOpen] = useState<string | null>(() => {
		const first = rows.find(({ result }) => result.verdict === "leaky")?.result ?? null;
		return first && rowKey(first);
	});
	return (
		<div className="overflow-hidden rounded-lg border border-line bg-surface">
			<Head people={people} />
			<ul className="divide-y divide-line">
				{rows.map(({ result, mark, note, detail }, index) => {
					const isOpen = open === rowKey(result) && Boolean(detail);
					const perAccount = Object.keys(result.access).length > 0;
					const cells = (
						<>
							<span className="min-w-0 py-1 font-mono break-all">
								{result.label} {mark}
								{note && <span className="mt-0.5 block font-sans text-muted">{note}</span>}
							</span>
							{perAccount ? (
								<span className={cellsClass}>
									{people.map(({ id: persona, name }) => {
										const access = result.access[persona];
										const state = cellState(result, persona);
										return (
											<Cell key={persona} name={name} tone={state}>
												{access ? ACCESS_LABELS[access] : "-"}
												{state === "leak" && <span className="sr-only">, padahal tidak boleh</span>}
											</Cell>
										);
									})}
								</span>
							) : (
								<span className="hidden text-center text-muted md:block" style={{ gridColumn: `span ${people.length}` }}>
									tidak dibedakan per akun
								</span>
							)}
							<span className="text-right">
								<VerdictBadge verdict={result.verdict} />
							</span>
							<svg aria-hidden viewBox="0 0 16 16" className={`size-4 text-muted transition-transform motion-reduce:transition-none ${isOpen ? "rotate-90" : ""} ${detail ? "" : "invisible"}`}>
								<path d="m6 4 4 4-4 4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
							</svg>
						</>
					);
					return (
						<li key={rowKey(result)}>
							{detail ? (
								<button type="button" aria-expanded={isOpen} aria-controls={`${id}-${index}`} onClick={() => setOpen(isOpen ? null : rowKey(result))} style={columnsFor(people.length)} className={`${rowClass} hover:bg-bg focus-visible:-outline-offset-2`}>
									{cells}
								</button>
							) : (
								<div style={columnsFor(people.length)} className={rowClass}>
									{cells}
								</div>
							)}
							{isOpen && (
								<div id={`${id}-${index}`} className="border-t border-line bg-bg px-4 py-5">
									{detail}
								</div>
							)}
						</li>
					);
				})}
			</ul>
		</div>
	);
}

/** Bentuk yang sama sebelum diperiksa: isinya aturan, bukan hasil. */
export function RuleMatrix({ endpoints, accounts }: { endpoints: (Pick<Endpoint, "id" | "method" | "path" | "sampleId" | "allowed"> & { note?: string })[]; accounts: Account[] }) {
	const people = [...accounts, GUEST_ACCOUNT];
	return (
		<div className="overflow-hidden rounded-lg border border-line bg-surface">
			<Head people={people} />
			<ul className="divide-y divide-line">
				{endpoints.map(({ id, method, path, sampleId, allowed, note }) => (
					<li key={id} style={columnsFor(people.length)} className={rowClass}>
						<span className="min-w-0 py-1">
							<span className="block font-mono break-all">
								{method} {path.replace("{id}", sampleId ?? "")}
							</span>
							{note && <span className="block text-muted">{note}</span>}
						</span>
						<span className={cellsClass}>
							{people.map((person) => (
								<Cell key={person.id} name={person.name} tone="rule">
									{whoMaySee(allowed, accounts).includes(person.id) ? "boleh" : "tidak"}
								</Cell>
							))}
						</span>
					</li>
				))}
			</ul>
		</div>
	);
}
