import { cva, type VariantProps } from "class-variance-authority";
import type { HTMLAttributes } from "react";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium border",
  {
    variants: {
      variant: {
        neutral: "bg-[#f2f0e8] text-[#455048] border-[#dcd9ce]",
        forest: "bg-[#345e43]/10 text-[#294b35] border-[#345e43]/25",
        terracotta: "bg-[#a76b46]/10 text-[#865232] border-[#a76b46]/25",
        warning: "bg-amber-50 text-amber-900 border-amber-200",
        danger: "bg-red-50 text-red-900 border-red-200",
      },
    },
    defaultVariants: {
      variant: "neutral",
    },
  },
);

export interface BadgeProps
  extends HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />;
}
