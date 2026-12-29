import type { Metadata } from "next";
import { IdorLesson } from "@/components/lessons/idor";

export const metadata: Metadata = { title: "IDOR", description: "Coba sendiri bagaimana mengganti angka di alamat bisa membuka data orang lain, dan cara menahannya." };

export default function IdorPage() {
	return <IdorLesson />;
}
