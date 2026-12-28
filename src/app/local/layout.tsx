import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { isLocalRequest } from "@/shared/local-mode";

export const metadata: Metadata = { title: "API milikku", robots: { index: false } };

export default async function LocalLayout({ children }: { children: React.ReactNode }) {
	if (!(await isLocalRequest())) notFound();
	return children;
}
