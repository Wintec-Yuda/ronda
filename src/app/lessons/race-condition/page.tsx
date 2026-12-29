import type { Metadata } from "next";
import { RaceConditionLesson } from "@/components/lessons/race-condition";

export const metadata: Metadata = { title: "Klik bersamaan", description: "Coba sendiri bagaimana voucher sekali pakai bisa terpakai lima kali, dan cara menahannya." };

export default function RaceConditionPage() {
	return <RaceConditionLesson />;
}
