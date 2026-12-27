import * as React from "react";
import { cn } from "@/lib/utils";

export const Input = React.forwardRef<
  HTMLInputElement,
  React.InputHTMLAttributes<HTMLInputElement>
>(({ className, ...props }, ref) => (
  <input
    ref={ref}
    className={cn(
      "h-11 sm:h-10 w-full rounded-xl border border-[#E8E0D5] bg-white px-3.5 text-base sm:text-sm text-[#1F1B18] placeholder:text-[#9A8F86] focus:border-[#C85A32] focus:outline-none focus:ring-2 focus:ring-[#C85A32]/15",
      className
    )}
    {...props}
  />
));
Input.displayName = "Input";

export const Textarea = React.forwardRef<
  HTMLTextAreaElement,
  React.TextareaHTMLAttributes<HTMLTextAreaElement>
>(({ className, ...props }, ref) => (
  <textarea
    ref={ref}
    className={cn(
      "w-full rounded-xl border border-[#E8E0D5] bg-white px-3.5 py-2.5 text-base sm:text-sm text-[#1F1B18] placeholder:text-[#9A8F86] focus:border-[#C85A32] focus:outline-none focus:ring-2 focus:ring-[#C85A32]/15",
      className
    )}
    {...props}
  />
));
Textarea.displayName = "Textarea";

export const Select = React.forwardRef<
  HTMLSelectElement,
  React.SelectHTMLAttributes<HTMLSelectElement>
>(({ className, ...props }, ref) => (
  <select
    ref={ref}
    className={cn(
      "h-11 sm:h-10 w-full rounded-xl border border-[#E8E0D5] bg-white px-3 text-base sm:text-sm text-[#1F1B18] focus:border-[#C85A32] focus:outline-none focus:ring-2 focus:ring-[#C85A32]/15",
      className
    )}
    {...props}
  />
));
Select.displayName = "Select";
