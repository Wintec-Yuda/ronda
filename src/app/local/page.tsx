import { TargetList } from "@/components/local/target-list";

export default function LocalPage() {
	return (
		<>
			<h1 className="text-4xl font-bold tracking-tight">API milikku</h1>
			<p className="mt-3 mb-8 max-w-xl text-muted">Periksa aplikasi yang berjalan di laptop ini, dengan dua akun uji.</p>
			<TargetList />
		</>
	);
}
