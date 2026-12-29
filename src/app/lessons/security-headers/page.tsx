import type { Metadata } from "next";
import { SecurityHeadersLesson } from "@/components/lessons/security-headers";

export const metadata: Metadata = { title: "Header keamanan", description: "Coba sendiri bagaimana tombol yang tidak terlihat bisa menghapus akunmu, dan header apa yang menahannya." };

export default function SecurityHeadersPage() {
	return <SecurityHeadersLesson />;
}
