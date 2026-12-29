import type { Metadata } from "next";
import { MaliciousPackageLesson } from "@/components/lessons/malicious-package";

export const metadata: Metadata = { title: "Paket berbahaya", description: "Lihat bagaimana satu huruf yang salah saat memasang paket bisa membocorkan isi .env, dan cara menahannya." };

export default function MaliciousPackagePage() {
	return <MaliciousPackageLesson />;
}
