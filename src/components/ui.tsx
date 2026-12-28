import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode } from "react";

const BUTTONS = {
	primary: "bg-accent text-on-accent hover:opacity-90",
	secondary: "border border-line bg-surface text-fg hover:border-muted",
	danger: "border border-leak text-leak hover:bg-leak-soft",
};

export function Button({ look = "primary", className = "", type = "button", ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { look?: keyof typeof BUTTONS }) {
	return <button type={type} className={`min-h-11 rounded-md px-4 text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${BUTTONS[look]} ${className}`} {...props} />;
}

export const inputClass = "mt-1.5 block min-h-11 w-full rounded-md border border-line bg-surface px-3 text-base text-fg placeholder:text-muted/70 aria-invalid:border-leak";

export function Field({ label, hint, error, mono, ...props }: InputHTMLAttributes<HTMLInputElement> & { label: string; hint?: ReactNode; error?: string; mono?: boolean; id: string }) {
	const note = `${props.id}-note`;
	return (
		<div>
			<label htmlFor={props.id} className="text-sm font-medium">
				{label}
			</label>
			<input className={`${inputClass} ${mono ? "font-mono text-sm" : ""}`} aria-invalid={error ? true : undefined} aria-describedby={error || hint ? note : undefined} {...props} />
			{(error || hint) && (
				<p id={note} className={`mt-1 text-sm ${error ? "text-leak" : "text-muted"}`}>
					{error ?? hint}
				</p>
			)}
		</div>
	);
}
