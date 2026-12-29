import type { Metadata } from "next";
import { PaymentWebhookLesson } from "@/components/lessons/payment-webhook";

export const metadata: Metadata = { title: "Notifikasi pembayaran", description: "Coba sendiri bagaimana pesanan bisa dianggap lunas tanpa dibayar, dan cara menahannya." };

export default function PaymentWebhookPage() {
	return <PaymentWebhookLesson />;
}
