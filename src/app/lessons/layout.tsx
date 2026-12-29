import { isLocalRequest } from "@/shared/local-mode";

export default async function LessonLayout({ children }: { children: React.ReactNode }) {
	if (await isLocalRequest()) return children;
	return (
		<div className="max-w-xl">
			<h1 className="text-3xl font-bold tracking-tight">Pelajaran ini berjalan di laptopmu</h1>
			<p className="mt-4 text-lg text-muted">Latihannya memakai database sungguhan, jadi hanya aktif kalau Ronda dinyalakan di laptop.</p>
			<pre className="mt-5 rounded-lg border border-line bg-code p-4 font-mono text-sm">npm run local</pre>
		</div>
	);
}
