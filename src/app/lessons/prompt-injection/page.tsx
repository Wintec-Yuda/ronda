import type { Metadata } from "next";
import { PromptInjectionLesson } from "@/components/lessons/prompt-injection";

export const metadata: Metadata = { title: "Prompt injection", description: "Coba sendiri bagaimana asisten AI ditipu lewat tulisan biasa, dan cara membatasi akibatnya." };

export default function PromptInjectionPage() {
	return <PromptInjectionLesson />;
}
