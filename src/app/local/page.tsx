import { TargetList } from "@/components/local/target-list";

export default function LocalPage() {
	return (
		<>
			<h1 className="text-4xl font-bold tracking-tight">Periksa API</h1>
			<p className="mt-3 mb-8 max-w-xl text-muted">Cari tahu siapa yang bisa melihat data yang bukan haknya, di API online atau lokal.</p>
			<TargetList />
		</>
	);
}
