import type { Metadata } from "next";
import { JetBrains_Mono, Schibsted_Grotesk } from "next/font/google";
import Link from "next/link";
import { isLocalEnabled } from "@/shared/local-mode";
import "./globals.css";

const schibsted = Schibsted_Grotesk({ variable: "--font-schibsted", subsets: ["latin"] });
const jetbrains = JetBrains_Mono({ variable: "--font-jetbrains", subsets: ["latin"] });

export const metadata: Metadata = {
	title: { default: "Ronda: siapa bisa melihat data siapa di API-mu", template: "%s · Ronda" },
	description: "Pemeriksa keamanan akses API. Buka alamat yang sama sebagai beberapa akun, temukan data yang bocor, penyebabnya, dan cara memperbaikinya.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
	return (
		<html lang="id" className={`${schibsted.variable} ${jetbrains.variable} antialiased`}>
			<body className="flex min-h-dvh flex-col font-sans">
				<a href="#content" className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-md focus:bg-surface focus:px-3 focus:py-2">
					Langsung ke isi
				</a>
				<header className="border-b border-line">
					<div className="mx-auto flex h-14 max-w-5xl items-center gap-6 px-4 sm:px-6">
						<Link href="/" className="flex items-center gap-2 text-lg font-bold tracking-tight">
							<span aria-hidden className="size-2.5 rounded-full bg-lamp" />
							Ronda
						</Link>
						{isLocalEnabled() && (
							<Link href="/local" className="ml-auto rounded-md py-2 text-sm font-medium text-accent underline-offset-4 hover:underline">
								Periksa API
							</Link>
						)}
					</div>
				</header>
				<main id="content" className="mx-auto w-full max-w-5xl flex-1 px-4 py-10 sm:px-6 sm:py-14">
					{children}
				</main>
				<footer className="border-t border-line">
					<div className="mx-auto max-w-5xl px-4 py-6 text-sm text-muted sm:px-6">
						Dibuat oleh{" "}
						<a href="https://m-yuda.vercel.app" target="_blank" rel="noreferrer" className="text-fg underline underline-offset-4">
							Mochamad Yuda Trinurais
						</a>
						. Cara membangunnya dengan aman ada di{" "}
						<a href="https://fondasi.vercel.app" target="_blank" rel="noreferrer" className="text-fg underline underline-offset-4">
							Fondasi
						</a>
						.
					</div>
				</footer>
			</body>
		</html>
	);
}
