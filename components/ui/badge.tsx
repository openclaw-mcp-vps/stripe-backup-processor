import { cva, type VariantProps } from "class-variance-authority";
import type { HTMLAttributes } from "react";

import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold transition-colors",
  {
    variants: {
      variant: {
        default: "border-transparent bg-[#1e2e41] text-[#d7e3f0]",
        success: "border-transparent bg-[#183f2f] text-[#88edc3]",
        warning: "border-transparent bg-[#4a3a1d] text-[#ffd166]",
        danger: "border-transparent bg-[#4a2323] text-[#ff9f9f]",
        outline: "border-[#2b3b4c] text-[#9eb1c3]"
      }
    },
    defaultVariants: {
      variant: "default"
    }
  }
);

export interface BadgeProps extends HTMLAttributes<HTMLDivElement>, VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return <div className={cn(badgeVariants({ variant }), className)} {...props} />;
}

export { Badge, badgeVariants };
