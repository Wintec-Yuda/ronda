import type { Metadata } from "next";
import { RateLimitLesson } from "@/components/lessons/rate-limit";

export const metadata: Metadata = { title: "Rate limit", description: "Coba sendiri bagaimana PIN bisa ditebak komputer dalam hitungan detik, dan cara menahannya." };

export default function RateLimitPage() {
	return <RateLimitLesson />;
}
