import { Button as ButtonPrimitive } from "@base-ui/react/button";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

/**
 * WRepTrack button. Heavy Bebas Neue label, square-ish industrial shape.
 * `primary` uses the signature chamfered corner. Sizes keep touch targets ≥ 44px (lg/xl for gym use).
 */
const buttonVariants = cva(
  "group/button relative inline-flex shrink-0 items-center justify-center gap-2 font-heading whitespace-nowrap transition-[background-color,color,border-color,transform] duration-150 outline-none select-none active:translate-y-px disabled:pointer-events-none disabled:opacity-40 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-[1.1em]",
  {
    variants: {
      variant: {
        primary: "cut-corner bg-platinum text-obsidian hover:bg-titanium focus-visible:outline-offset-4",
        outline:
          "rounded-sm border border-gunmetal bg-carbon/60 text-platinum hover:border-titanium hover:bg-carbon-raised",
        ghost: "rounded-sm text-titanium hover:bg-carbon-raised hover:text-platinum",
        link: "text-titanium underline-offset-4 hover:text-platinum hover:underline",
      },
      size: {
        sm: "h-9 px-3 text-base tracking-[0.06em]",
        md: "h-11 px-5 text-lg tracking-[0.06em]",
        lg: "h-12 px-6 text-xl tracking-[0.06em]",
        xl: "h-14 px-8 text-2xl tracking-[0.06em]",
        icon: "size-11 rounded-sm",
      },
    },
    defaultVariants: { variant: "primary", size: "md" },
  },
);

function Button({
  className,
  variant,
  size,
  ...props
}: ButtonPrimitive.Props & VariantProps<typeof buttonVariants>) {
  return (
    <ButtonPrimitive
      data-slot="button"
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  );
}

export { Button, buttonVariants };
