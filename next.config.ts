import type { NextConfig } from "next";

const nextConfig: NextConfig = {
	poweredByHeader: false,
	// LangGraph memuat paket opsional yang tidak dipasang, jadi dijalankan langsung oleh Node tanpa dibungkus.
	serverExternalPackages: ["@langchain/langgraph", "@langchain/core", "@langchain/google-genai"],
	turbopack: {
		rules: {
			"*.css": { loaders: ["@tailwindcss/turbopack"], as: "*.css" },
		},
	},
	async headers() {
		return [
			{
				source: "/:path*",
				headers: [
					{ key: "X-Content-Type-Options", value: "nosniff" },
					{ key: "X-Frame-Options", value: "DENY" },
					{ key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
				],
			},
		];
	},
};

export default nextConfig;
