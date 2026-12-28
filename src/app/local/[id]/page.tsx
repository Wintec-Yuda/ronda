import { TargetPage } from "@/components/local/target-page";

export default async function LocalTargetPage({ params }: { params: Promise<{ id: string }> }) {
	return <TargetPage id={(await params).id} />;
}
