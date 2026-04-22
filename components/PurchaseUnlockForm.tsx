"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const unlockSchema = z.object({
  email: z.string().email("Enter the same billing email used at Stripe checkout.")
});

type UnlockFormValues = z.infer<typeof unlockSchema>;

export function PurchaseUnlockForm() {
  const router = useRouter();
  const [feedback, setFeedback] = useState<string>("");
  const [isError, setIsError] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting }
  } = useForm<UnlockFormValues>({
    resolver: zodResolver(unlockSchema),
    defaultValues: {
      email: ""
    }
  });

  const onSubmit = async (values: UnlockFormValues) => {
    const response = await fetch("/api/access/grant", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify(values)
    });

    const payload = (await response.json()) as { message: string };

    if (!response.ok) {
      setIsError(true);
      setFeedback(payload.message);
      return;
    }

    setIsError(false);
    setFeedback(payload.message);
    router.push("/dashboard");
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-3 rounded-xl border border-slate-800 bg-slate-900/80 p-4">
      <div className="space-y-1">
        <Label htmlFor="unlock-email">Already purchased? Unlock instantly</Label>
        <Input
          id="unlock-email"
          placeholder="founder@yourcompany.com"
          autoComplete="email"
          {...register("email")}
        />
        {errors.email ? <p className="text-xs text-rose-300">{errors.email.message}</p> : null}
      </div>
      <Button type="submit" className="w-full" disabled={isSubmitting}>
        {isSubmitting ? "Validating purchase..." : "Unlock Dashboard"}
      </Button>
      {feedback ? <p className={`text-xs ${isError ? "text-rose-300" : "text-emerald-300"}`}>{feedback}</p> : null}
    </form>
  );
}
