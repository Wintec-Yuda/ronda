"use client";

import { useState } from "react";
import { LEAKY_SQL, LOGGED_IN, type Order, type OrderInput, orderPath, readOrderId, SAFE_SQL } from "@/modules/lessons/idor/order";
import { Button } from "../ui";
import { FactList, Lab, LabForm, Received, Typed, type Verdict, VerdictBox } from "./lab";

const OFFLINE = "Toko contoh tidak menjawab. Pastikan Ronda dinyalakan dengan npm run local, lalu coba lagi.";
const SCAN = [40, 41, 42, 43, 44, 45];
const rupiah = (total: number) => `Rp${total.toLocaleString("id-ID")}`;

async function openOrder(version: OrderInput["version"], id: number): Promise<Order | null> {
	const response = await fetch(orderPath(version, id));
	if (!response.ok && response.status !== 404) throw new Error();
	return (await response.json()).order;
}

function explain(id: number, order: Order | null, version: OrderInput["version"]): Verdict {
	if (order?.owner === LOGGED_IN) return { tone: "plain", text: "Pesananmu tampil. Ini memang milikmu, jadi wajar." };
	if (order) return { tone: "leak", text: `Bocor! Ini pesanan ${order.owner}, padahal kamu masuk sebagai ${LOGGED_IN}.` };
	if (version === "safe") return { tone: "safe", text: `Tertahan. Server menjawab pesanan ${id} tidak ditemukan.` };
	return { tone: "plain", text: `Pesanan ${id} memang tidak ada. Coba nomor lain di sekitar 42.` };
}

/** Kolom alamat seperti di browser. Pembaca mengganti angkanya sendiri. */
export function OrderAddress({ version, start, submitLabel }: { version: OrderInput["version"]; start: string; submitLabel: string }) {
	const [opened, setOpened] = useState<{ id: number; order: Order | null } | null>(null);
	const [error, setError] = useState<string | null>(null);
	const [isBusy, setIsBusy] = useState(false);

	async function open(address: string) {
		const id = readOrderId(address);
		if (id === null) return setError("Alamatnya harus seperti /orders/42.");
		setError(null);
		setIsBusy(true);
		try {
			setOpened({ id, order: await openOrder(version, id) });
		} catch {
			setError(OFFLINE);
		} finally {
			setIsBusy(false);
		}
	}

	const order = opened?.order;
	return (
		<Lab>
			<LabForm label={`Alamat pesanan (kamu masuk sebagai ${LOGGED_IN})`} start={start} submitLabel={submitLabel} isBusy={isBusy} error={error} onSend={(address) => void open(address)} />
			<div aria-live="polite">
				{opened && (
					<div className="space-y-5 border-t border-line p-5">
						<VerdictBox {...explain(opened.id, opened.order, version)} />
						{order && (
							<FactList
								isStolen={order.owner !== LOGGED_IN}
								facts={[
									["Pesanan", String(order.id)],
									["Pemesan", order.owner],
									["Alamat", order.address],
									["Barang", order.item],
									["Total", rupiah(order.total)],
								]}
							/>
						)}
						<Received title="Yang diminta server ke database" note={version === "leaky" ? "Yang kuning adalah angka dari alamat. Tidak ada yang mengecek pesanan itu milik siapa." : `Pemiliknya ikut dicek. ${LOGGED_IN} diambil dari login, bukan dari alamat, jadi tidak bisa kamu ganti.`}>
							{version === "leaky" ? LEAKY_SQL : SAFE_SQL}
							{"\n\n"}id = <Typed>{String(opened.id)}</Typed>
							{version === "safe" && `\nowner = ${LOGGED_IN}`}
						</Received>
					</div>
				)}
			</div>
		</Lab>
	);
}

/** Mencoba beberapa nomor berurutan. Hanya mengenai pesanan contoh. */
export function OrderScan() {
	const [found, setFound] = useState<Order[] | null>(null);
	const [state, setState] = useState<"idle" | "busy" | "failed">("idle");

	async function scan() {
		setState("busy");
		try {
			const orders: Order[] = [];
			for (const id of SCAN) {
				const order = await openOrder("leaky", id);
				if (order) orders.push(order);
			}
			setFound(orders);
			setState("idle");
		} catch {
			setState("failed");
		}
	}

	const others = found?.filter(({ owner }) => owner !== LOGGED_IN).length;
	return (
		<Lab>
			<div className="flex flex-wrap items-center justify-between gap-4 p-5">
				<div>
					<p className="font-semibold">
						Buka /orders/{SCAN[0]} sampai /orders/{SCAN.at(-1)}
					</p>
					<p className="mt-1 text-muted">Satu per satu, otomatis.</p>
				</div>
				<Button type="button" disabled={state === "busy"} onClick={() => void scan()} className="min-h-12 px-6 text-base">
					Ambil semua
				</Button>
				{state === "failed" && (
					<p role="alert" className="basis-full text-leak">
						{OFFLINE}
					</p>
				)}
			</div>
			<div aria-live="polite">
				{found && (
					<div className="space-y-5 border-t border-line p-5">
						<VerdictBox tone="leak" text={`Bocor! Nama dan alamat ${others} pelanggan lain terkumpul.`} />
						<ul aria-label="Yang terkumpul" className="divide-y divide-line">
							{found.map(({ id, owner, address, total }) => (
								<li key={id} className={`flex flex-wrap justify-between gap-x-4 py-2.5 ${owner === LOGGED_IN ? "text-muted" : "text-leak"}`}>
									<span>
										{id}. <span className="font-medium">{owner}</span>, {address}
									</span>
									<span>{owner === LOGGED_IN ? "milikmu" : rupiah(total)}</span>
								</li>
							))}
						</ul>
					</div>
				)}
			</div>
		</Lab>
	);
}
