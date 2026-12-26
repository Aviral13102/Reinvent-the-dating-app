import * as React from "react";
import { cn } from "@/lib/utils";

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "sage" | "outline" | "ghost" | "danger";
  size?: "sm" | "md" | "lg";
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = "primary", size = "md", type = "button", ...props }, ref) => {
    const variants: Record<NonNullable<ButtonProps["variant"]>, string> = {
      primary:
        "bg-[#C85A32] text-white hover:bg-[#AE4924] active:bg-[#9B401E] shadow-xs",
      secondary:
        "bg-[#F3EDE4] text-[#1F1B18] hover:bg-[#E8E0D5]",
      sage:
        "bg-[#2D5A43] text-white hover:bg-[#234735] shadow-xs",
      outline:
        "border border-[#E8E0D5] bg-white text-[#1F1B18] hover:bg-[#F3EDE4]",
      ghost:
        "text-[#6B625B] hover:bg-[#F3EDE4] hover:text-[#1F1B18]",
      danger:
        "bg-[#B4382A] text-white hover:bg-[#972C20]",
    };

    const sizes: Record<NonNullable<ButtonProps["size"]>, string> = {
      sm: "h-8 px-3 text-xs rounded-lg gap-1.5",
      md: "h-10 px-4 text-sm rounded-xl gap-2",
      lg: "h-12 px-5 text-sm font-semibold rounded-xl gap-2",
    };

    return (
      <button
        ref={ref}
        type={type}
        className={cn(
          "inline-flex items-center justify-center font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-[#C85A32]/30 disabled:pointer-events-none disabled:opacity-50 cursor-pointer whitespace-nowrap",
          variants[variant],
          sizes[size],
          className
        )}
        {...props}
      />
    );
  }
);
Button.displayName = "Button";
