"use client";

import { useMemo } from "react";

import { Button } from "@/components/ui/button";

declare global {
  interface Window {
    LemonSqueezy?: {
      Url?: {
        Open: (url: string) => void;
      };
    };
  }
}

interface LemonCheckoutProps {
  checkoutUrl: string | null;
}

export function LemonCheckout({ checkoutUrl }: LemonCheckoutProps) {
  const disabled = useMemo(() => !checkoutUrl, [checkoutUrl]);

  const openCheckout = () => {
    if (!checkoutUrl) return;

    if (typeof window !== "undefined" && window.LemonSqueezy?.Url?.Open) {
      window.LemonSqueezy.Url.Open(checkoutUrl);
      return;
    }

    window.open(checkoutUrl, "_blank", "noopener,noreferrer");
  };

  return (
    <Button onClick={openCheckout} size="lg" className="w-full sm:w-auto" disabled={disabled}>
      {disabled ? "Set Lemon env vars to enable checkout" : "Start Protected Checkout - $19/mo"}
    </Button>
  );
}
