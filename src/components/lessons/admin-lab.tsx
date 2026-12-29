"use client";

import { useState } from "react";
import { ADMIN_ADDRESS, type AdminInput, type AdminReply, PEOPLE, type Person, PRODUCT } from "@/modules/lessons/admin-access/admin";
import { Lab, LabForm, Received, type Verdict, VerdictBox } from "./lab";

const OFFLINE = "Toko contoh tidak menjawab. Pastikan Ronda dinyalakan dengan npm run local, lalu coba lagi.";
const rupiah = (price: number) => `Rp${price.toLocaleString("id-ID")}`;

function PersonPicker({ person, onPick }: { person: Person; onPick: (person: Person) => void }) {
	return (
		<fieldset className="flex flex-wrap items-center gap-x-5 border-b border-line px-5 py-3">
			<legend className="float-left mr-5 w-full font-semibold sm:w-auto">Masuk sebagai</legend>
			{(Object.keys(PEOPLE) as Person[]).map((name) => (
				<label key={name} className="inline-flex min-h-11 cursor-pointer items-center gap-2">
					<input type="radio" name="person" checked={person === name} onChange={() => onPick(name)} className="size-4 accent-accent" />
					{name} ({PEOPLE[name]})
				</label>
			))}
		</fieldset>
	);
}

/** Menu toko berubah mengikuti peran. Menyembunyikan tombol terlihat seperti pengaman, padahal bukan. */
export function ShopMenu() {
	const [person, setPerson] = useState<Person>("Budi");
	const isAdmin = PEOPLE[person] === "admin";
	const menu = ["Belanja", "Pesanan saya", ...(isAdmin ? ["Kelola pengguna", "Ubah harga"] : [])];
	return (
		<Lab>
			<PersonPicker person={person} onPick={setPerson} />
			<div className="space-y-4 p-5" aria-live="polite">
				<p className="text-sm font-semibold">Menu yang dilihat {person}</p>
				<ul className="flex flex-wrap gap-2">
					{menu.map((name, index) => (
						<li key={name} className={`rounded-md border px-4 py-2 ${index > 1 ? "border-accent font-semibold text-accent" : "border-line"}`}>
							{name}
						</li>
					))}
				</ul>
				<p className="text-muted">{isAdmin ? `“Kelola pengguna” membuka alamat ${ADMIN_ADDRESS}.` : "Tidak ada tombol admin. Aman?"}</p>
			</div>
		</Lab>
	);
}

type Sent = { person: Person; reply: AdminReply };

function explain({ person, reply }: Sent): Verdict {
	if (!reply.isAllowed) return { tone: "safe", text: `Tertahan. Server tahu ${person} bukan admin.` };
	const change = reply.price === null ? null : `harga ${PRODUCT.name} dari ${rupiah(PRODUCT.price)} menjadi ${rupiah(reply.price)}`;
	if (PEOPLE[person] === "admin") return { tone: "plain", text: change ? `Berhasil mengubah ${change}. ${person} memang admin, jadi wajar.` : `Terbuka. ${person} memang admin, jadi wajar.` };
	return { tone: "leak", text: change ? `Berhasil! ${person} cuma pembeli, tapi bisa mengubah ${change}.` : `Bocor! ${person} cuma pembeli, tapi daftar semua pengguna terbuka.` };
}

/** Memanggil fitur admin langsung, tanpa lewat tombolnya. */
export function AdminLab({ version, action, canSwitch, submitLabel }: { version: AdminInput["version"]; action: AdminInput["action"]; canSwitch?: boolean; submitLabel: string }) {
	const [person, setPerson] = useState<Person>("Budi");
	const [sent, setSent] = useState<Sent | null>(null);
	const [error, setError] = useState<string | null>(null);
	const [isBusy, setIsBusy] = useState(false);

	async function send(text: string) {
		const typed = text.trim();
		if (action === "users" && typed !== ADMIN_ADDRESS) return setError(`Di latihan ini alamat adminnya ${ADMIN_ADDRESS}.`);
		if (action === "price" && !/^\d{1,6}$/.test(typed)) return setError("Harganya angka saja, misalnya 100.");
		setError(null);
		setIsBusy(true);
		try {
			const input: AdminInput = action === "users" ? { version, person, action } : { version, person, action, price: Number(typed) };
			const response = await fetch("/api/local/lessons/admin-access", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(input) });
			if (!response.ok && response.status !== 403) throw new Error();
			setSent({ person, reply: await response.json() });
		} catch {
			setError(OFFLINE);
		} finally {
			setIsBusy(false);
		}
	}

	const reply = sent?.reply;
	return (
		<Lab>
			{canSwitch && (
				<PersonPicker
					person={person}
					onPick={(next) => {
						setPerson(next);
						setSent(null);
					}}
				/>
			)}
			<LabForm label={action === "users" ? `Ketik alamatnya sebagai ${person}` : `Harga baru ${PRODUCT.name}, dikirim sebagai ${person}`} start={action === "users" ? ADMIN_ADDRESS : "100"} submitLabel={submitLabel} isBusy={isBusy} error={error} onSend={(text) => void send(text)} />
			<div aria-live="polite">
				{sent && reply && (
					<div className="space-y-5 border-t border-line p-5">
						<VerdictBox {...explain(sent)} />
						{reply.users.length > 0 && (
							<ul aria-label="Daftar pengguna" className={`divide-y divide-line ${PEOPLE[sent.person] === "admin" ? "" : "text-leak"}`}>
								{reply.users.map(({ name, email, role }) => (
									<li key={email} className="flex flex-wrap justify-between gap-x-4 py-2.5">
										<span>
											<span className="font-medium">{name}</span>, {role}
										</span>
										<span className="break-all">{email}</span>
									</li>
								))}
							</ul>
						)}
						<Received title="Yang diperiksa server" note={version === "leaky" ? "Hanya ditanya sudah masuk atau belum. Perannya tidak pernah ditanyakan." : "Perannya dibaca dari data di server, bukan dari halaman."}>
							{reply.checks.map(({ question, answer }) => `${question} ${answer}\n`).join("")}
							{"\n"}Jawaban: {reply.isAllowed ? "200 boleh" : "403 dilarang"}
						</Received>
					</div>
				)}
			</div>
		</Lab>
	);
}
