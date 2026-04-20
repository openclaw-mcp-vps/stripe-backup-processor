"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function AccessGate() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [isError, setIsError] = useState(false);

  const unlockDashboard = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setLoading(true);
    setMessage(null);
    setIsError(false);

    const response = await fetch("/api/access", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ email })
    });

    const result = (await response.json()) as { error?: string };

    if (!response.ok) {
      setIsError(true);
      setMessage(result.error ?? "Unable to unlock dashboard.");
      setLoading(false);
      return;
    }

    setMessage("Access granted. Opening your failover dashboard...");
    setLoading(false);
    router.push("/dashboard");
    router.refresh();
  };

  return (
    <form onSubmit={unlockDashboard} className="space-y-3">
      <label htmlFor="access-email" className="block text-sm font-medium text-[#b7c7d8]">
        Already purchased? Enter billing email to unlock dashboard
      </label>
      <div className="flex flex-col gap-3 sm:flex-row">
        <Input
          id="access-email"
          type="email"
          required
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          placeholder="founder@company.com"
          className="sm:max-w-md"
        />
        <Button type="submit" variant="secondary" disabled={loading}>
          {loading ? "Checking purchase..." : "Unlock Dashboard"}
        </Button>
      </div>
      {message ? (
        <p className={`text-sm ${isError ? "text-[#ff9f9f]" : "text-[#88edc3]"}`}>{message}</p>
      ) : null}
    </form>
  );
}
