import type { Metadata } from "next";
import { TokenLesson } from "@/components/lessons/token";

export const metadata: Metadata = { title: "Login dan token", description: "Coba sendiri bagaimana token yang tidak diperiksa bisa dipakai masuk sebagai orang lain, dan cara menahannya." };

export default function TokenPage() {
	return <TokenLesson />;
}
