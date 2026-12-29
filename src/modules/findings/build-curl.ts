import { GUEST, type Persona, type Proof } from "@/modules/check/types";

export type HeaderNames = { shared?: string; accounts: Record<Persona, string> };

const quote = (text: string) => `'${text.replaceAll("'", `'\\''`)}'`;
export const tokenName = (persona: Persona) => `TOKEN_${persona.toUpperCase().replace(/[^A-Z0-9]+/g, "_")}`;

/** Perintah untuk mengulang temuannya. Token ditulis sebagai variabel, jadi aman disalin ke mana saja. */
export function buildCurl({ persona, method, path, body, origin }: Proof, baseUrl: string, headers: HeaderNames): { command: string; variables: string[] } {
	const variables: string[] = [];
	const parts = [`curl -i ${quote(`${baseUrl}${path}`)}`];
	const secret = (header: string, name: string) => {
		variables.push(name);
		parts.push(`-H "${header}: $${name}"`);
	};
	if (headers.shared) secret(headers.shared, "HEADER_BERSAMA");
	if (persona !== GUEST) secret(headers.accounts[persona] ?? "Authorization", tokenName(persona));
	if (origin) parts.push(`-H ${quote(`Origin: ${origin}`)}`);
	if (method === "POST") parts.push(`-H 'Content-Type: application/json'`, `-d ${quote(body ?? "{}")}`);
	return { command: parts.join(" \\\n  "), variables };
}
