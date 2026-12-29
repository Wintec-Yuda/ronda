import type { Metadata } from "next";
import { CsrfLesson } from "@/components/lessons/csrf";

export const metadata: Metadata = { title: "CSRF", description: "Coba sendiri bagaimana situs lain bisa menyuruh browsermu mengirim saldo, dan cara menahannya." };

export default function CsrfPage() {
	return <CsrfLesson />;
}
