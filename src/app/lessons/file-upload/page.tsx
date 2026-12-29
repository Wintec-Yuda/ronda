import type { Metadata } from "next";
import { FileUploadLesson } from "@/components/lessons/file-upload";

export const metadata: Metadata = { title: "Unggah file", description: "Coba sendiri bagaimana foto profil palsu bisa menjalankan skrip atau menimpa halaman depan, dan cara menahannya." };

export default function FileUploadPage() {
	return <FileUploadLesson />;
}
