import type { Metadata } from "next";
import { MassAssignmentLesson } from "@/components/lessons/mass-assignment";

export const metadata: Metadata = { title: "Mass assignment", description: "Coba sendiri bagaimana pengguna bisa mengangkat dirinya jadi admin lewat formulir profil, dan cara menahannya." };

export default function MassAssignmentPage() {
	return <MassAssignmentLesson />;
}
