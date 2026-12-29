import type { Metadata } from "next";
import { XssLesson } from "@/components/lessons/xss";

export const metadata: Metadata = { title: "XSS", description: "Coba sendiri bagaimana sebuah komentar bisa menjalankan kode di browser orang lain, dan cara menahannya." };

export default function XssPage() {
	return <XssLesson />;
}
