import type { ApiError } from "./api";

/** Error yang tidak punya field sendiri. */
export function FormError({ error, fields = [] }: { error: ApiError | null; fields?: string[] }) {
	if (!error) return null;
	const isShownInField = Object.keys(error.errors).some((name) => fields.includes(name));
	return (
		<p role="alert" className="text-sm text-leak">
			{isShownInField ? "Belum tersimpan. Perbaiki isian yang ditandai." : error.message}
		</p>
	);
}
