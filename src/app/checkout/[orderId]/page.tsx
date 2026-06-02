import { Suspense } from "react";
import { CheckoutClient } from "@/components/checkout-client";

interface CheckoutOrderPageProps {
  params: Promise<{ orderId: string }>;
}

export default async function CheckoutOrderPage({ params }: CheckoutOrderPageProps) {
  const { orderId } = await params;
  return (
    <Suspense>
      <CheckoutClient orderId={orderId} />
    </Suspense>
  );
}
