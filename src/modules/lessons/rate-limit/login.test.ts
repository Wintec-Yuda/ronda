import { describe, expect, it } from "vitest";
import { attemptInput, LOCK_MINUTES, MAX_WRONG } from "./attempt";
import { createLogin, SAMPLE_PIN } from "./login";

const visit = "5b0c9b1e-6f0a-4c39-9a57-0d4b8f1f7a11";
const other = "0e3a4f52-9a7c-4b0e-8a35-3a3f3f0a9c22";

function lockedShop() {
	let time = 0;
	const login = createLogin(() => time);
	const results = Array.from({ length: MAX_WRONG }, () => login({ version: "safe", visit, pin: "9999" }));
	return { login, results, wait: (minutes: number) => (time += minutes * 60_000) };
}

describe("pelajaran rate limit", () => {
	it("versi bocor menerima tebakan tanpa batas sampai PIN-nya ketemu", () => {
		const login = createLogin();
		let tries = 0;
		while (login({ version: "leaky", visit, pin: String(tries).padStart(4, "0") }) !== "success") tries++;
		expect(tries).toBe(Number(SAMPLE_PIN));
	});
	it("versi aman mengunci setelah batasnya, juga untuk PIN yang benar", () => {
		const { login, results } = lockedShop();
		expect(results).toEqual(Array(MAX_WRONG).fill("wrong"));
		expect(login({ version: "safe", visit, pin: SAMPLE_PIN })).toBe("blocked");
	});
	it("kuncinya terbuka setelah waktunya habis", () => {
		const { login, wait } = lockedShop();
		wait(LOCK_MINUTES - 1);
		expect(login({ version: "safe", visit, pin: SAMPLE_PIN })).toBe("blocked");
		wait(1);
		expect(login({ version: "safe", visit, pin: SAMPLE_PIN })).toBe("success");
	});
	it("putaran lain tidak ikut terkunci", () => expect(lockedShop().login({ version: "safe", visit: other, pin: SAMPLE_PIN })).toBe("success"));
	it.each(["12", "12345", "abcd", ""])("isian %j ditolak", (pin) => expect(attemptInput.safeParse({ version: "leaky", visit, pin }).success).toBe(false));
});
