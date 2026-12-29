"use client";

import { useEffect, useRef, useState } from "react";
import { buildShopPage, COMMENT_HTML, renderComment, SHOP_TITLE, type Version } from "@/modules/lessons/xss/shop-page";
import { Lab, LabForm, Received, Typed, type Verdict, VerdictBox } from "./lab";

export type Outcome = { isChanged: boolean; stolen: string | null };
type Props = { version: Version; start: string; submitLabel: string; explain: (outcome: Outcome) => Verdict };

/** Komentar toko contoh. Halaman Budi dibuka di bingkai terkurung, jadi skripnya sungguh berjalan tapi tidak bisa menyentuh Ronda. */
export function CommentLab({ version, start, submitLabel, explain }: Props) {
	const [sent, setSent] = useState<{ text: string; turn: number } | null>(null);
	const [title, setTitle] = useState<string | null>(null);
	const [stolen, setStolen] = useState<string | null>(null);
	const frame = useRef<HTMLIFrameElement>(null);

	useEffect(() => {
		function onMessage({ source, data }: MessageEvent) {
			if (!frame.current || source !== frame.current.contentWindow) return;
			if (typeof data === "string") setStolen(data.slice(0, 200));
			else if (typeof data?.title === "string") setTitle(data.title);
		}
		window.addEventListener("message", onMessage);
		return () => window.removeEventListener("message", onMessage);
	}, []);

	function send(text: string) {
		setTitle(null);
		setStolen(null);
		setSent({ text, turn: (sent?.turn ?? 0) + 1 });
	}

	return (
		<Lab>
			<LabForm label="Tulis komentar di toko contoh" start={start} submitLabel={submitLabel} isLong onSend={send} />
			{sent && (
				<div className="space-y-5 border-t border-line p-5">
					<div aria-live="polite">{title !== null && <VerdictBox {...explain({ isChanged: title !== SHOP_TITLE, stolen })} />}</div>
					<div>
						<p className="text-sm font-semibold">Yang dilihat Budi di browsernya</p>
						<iframe key={sent.turn} ref={frame} title="Halaman toko yang dibuka Budi" sandbox="allow-scripts" srcDoc={buildShopPage(version, sent.text)} className="mt-2 h-56 w-full rounded-lg border border-line bg-white" />
					</div>
					{stolen && (
						<div>
							<p className="text-sm font-semibold">Yang diterima penyerang</p>
							<p className="mt-2 rounded-lg bg-leak-soft p-4 font-mono text-sm break-all text-leak">{stolen}</p>
						</div>
					)}
					<Received title="Yang diterima browser Budi" note={version === "leaky" ? "Yang kuning adalah komentarmu. Browser membacanya sebagai bagian dari halaman." : "Tanda < berubah menjadi &lt;. Browser menampilkannya sebagai tulisan, bukan menjalankannya."}>
						{COMMENT_HTML.before}
						<Typed>{renderComment(version, sent.text)}</Typed>
						{COMMENT_HTML.after}
					</Received>
				</div>
			)}
		</Lab>
	);
}
