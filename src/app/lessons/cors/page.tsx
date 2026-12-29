import type { Metadata } from "next";
import { CorsLesson } from "@/components/lessons/cors";

export const metadata: Metadata = { title: "CORS", description: "Coba sendiri bagaimana situs lain bisa membaca data akunmu, dan cara menahannya." };

export default function CorsPage() {
	return <CorsLesson />;
}
