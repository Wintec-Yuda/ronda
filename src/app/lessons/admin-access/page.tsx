import type { Metadata } from "next";
import { AdminAccessLesson } from "@/components/lessons/admin-access";

export const metadata: Metadata = { title: "Hak admin", description: "Coba sendiri bagaimana pembeli biasa bisa memakai fitur admin, dan cara menahannya." };

export default function AdminAccessPage() {
	return <AdminAccessLesson />;
}
