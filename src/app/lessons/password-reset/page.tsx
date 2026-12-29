import type { Metadata } from "next";
import { PasswordResetLesson } from "@/components/lessons/password-reset";

export const metadata: Metadata = { title: "Lupa password", description: "Coba sendiri bagaimana link reset yang bisa ditebak membuka akun orang lain, dan cara menahannya." };

export default function PasswordResetPage() {
	return <PasswordResetLesson />;
}
