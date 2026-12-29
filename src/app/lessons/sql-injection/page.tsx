import type { Metadata } from "next";
import { SqlInjectionLesson } from "@/components/lessons/sql-injection";

export const metadata: Metadata = { title: "SQL injection", description: "Coba sendiri bagaimana kotak pencarian bisa membocorkan isi database, dan cara menahannya." };

export default function SqlInjectionPage() {
	return <SqlInjectionLesson />;
}
