import type { Metadata } from "next";
import { PriceTamperingLesson } from "@/components/lessons/price-tampering";

export const metadata: Metadata = { title: "Akal-akalan harga", description: "Coba sendiri bagaimana pembeli bisa menentukan harganya sendiri, dan cara menahannya." };

export default function PriceTamperingPage() {
	return <PriceTamperingLesson />;
}
