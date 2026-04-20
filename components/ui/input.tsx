import * as React from "react";

import { cn } from "@/lib/utils";

const Input = React.forwardRef<HTMLInputElement, React.ComponentProps<"input">>(({ className, type, ...props }, ref) => {
  return (
    <input
      type={type}
      className={cn(
        "flex h-10 w-full rounded-md border border-[#2a3a4d] bg-[#0f1620] px-3 py-2 text-sm text-[#f3f8ff] ring-offset-[#0d1117] file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-[#6f8498] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ffd166] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50",
        className
      )}
      ref={ref}
      {...props}
    />
  );
});
Input.displayName = "Input";

export { Input };
