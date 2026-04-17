"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Script from "next/script";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

export function AccessGate() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const storeId = process.env.NEXT_PUBLIC_LEMON_SQUEEZY_STORE_ID;
  const productId = process.env.NEXT_PUBLIC_LEMON_SQUEEZY_PRODUCT_ID;

  async function unlock() {
    setLoading(true);
    setMessage(null);

    const response = await fetch("/api/access", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email })
    });

    const data = (await response.json()) as { message?: string; ok?: boolean };

    setLoading(false);

    if (!response.ok || !data.ok) {
      setMessage(data.message || "Access not found yet. Complete checkout first.");
      return;
    }

    router.push("/dashboard");
    router.refresh();
  }

  function openLemonCheckout() {
    if (!storeId || !productId) {
      setMessage("Set Lemon Squeezy Store and Product IDs in env variables first.");
      return;
    }

    const checkoutUrl = `https://app.lemonsqueezy.com/checkout/buy/${productId}?embed=1&logo=0&store=${storeId}`;
    const anchor = document.createElement("a");
    anchor.href = checkoutUrl;
    anchor.className = "lemonsqueezy-button";
    anchor.style.display = "none";
    document.body.append(anchor);
    anchor.click();
    anchor.remove();
  }

  return (
    <>
      <Script src="https://app.lemonsqueezy.com/js/lemon.js" strategy="afterInteractive" />
      <Card className="w-full border-blue-500/30 bg-blue-500/5">
        <CardHeader>
          <CardTitle>Activate Instant Failover Access - $19/mo</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm text-zinc-300">
            Complete checkout with Lemon Squeezy, then unlock your dashboard using
            the same billing email.
          </p>
          <div className="flex flex-col gap-3 sm:flex-row">
            <Button onClick={openLemonCheckout} className="sm:w-auto">
              Open Checkout Overlay
            </Button>
            <Input
              type="email"
              placeholder="Billing email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
            />
            <Button onClick={unlock} variant="secondary" disabled={loading || !email}>
              {loading ? "Verifying..." : "Unlock Dashboard"}
            </Button>
          </div>
          {message ? <p className="text-sm text-amber-300">{message}</p> : null}
        </CardContent>
      </Card>
    </>
  );
}
