import type { Metadata } from "next";
import { DataExposureLesson } from "@/components/lessons/data-exposure";

export const metadata: Metadata = { title: "Data bocor", description: "Coba sendiri bagaimana data pribadi dan isi file .env bisa terbuka lewat alamat web, dan cara menahannya." };

export default function DataExposurePage() {
	return <DataExposureLesson />;
}
