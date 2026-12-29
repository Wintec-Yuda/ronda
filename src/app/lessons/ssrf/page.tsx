import type { Metadata } from "next";
import { SsrfLesson } from "@/components/lessons/ssrf";

export const metadata: Metadata = { title: "SSRF", description: "Coba sendiri bagaimana server bisa disuruh membuka halaman dalamnya sendiri, dan cara menahannya." };

export default function SsrfPage() {
	return <SsrfLesson />;
}
