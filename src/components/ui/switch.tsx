"use client";

import { Switch as SwitchPrimitive } from "@base-ui/react/switch";
import { cn } from "@/lib/utils";

/**
 * On and off differ in three ways, so no one has to tell two greys apart: the word, the thumb's side, and a
 * filled or an empty track. The switch must be controlled for the word to follow it.
 */
function Switch({ className, checked, ...props }: SwitchPrimitive.Root.Props & { checked: boolean }) {
  return (
    <span className={cn("inline-flex shrink-0 items-center gap-2", className)}>
      <span aria-hidden className="w-[1.75em] text-right text-small font-semibold">
        {checked ? "On" : "Off"}
      </span>
      <SwitchPrimitive.Root
        data-slot="switch"
        checked={checked}
        className="peer relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center border-2 border-foreground p-0.5 transition-colors outline-none after:absolute after:-inset-x-3 after:-inset-y-2.5 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:ring-offset-2 aria-invalid:border-destructive data-checked:bg-foreground data-unchecked:bg-background data-disabled:cursor-not-allowed data-disabled:opacity-50"
        {...props}
      >
        <SwitchPrimitive.Thumb
          data-slot="switch-thumb"
          className="pointer-events-none block size-4 transition-transform data-checked:translate-x-5 data-checked:bg-background data-unchecked:translate-x-0 data-unchecked:bg-foreground"
        />
      </SwitchPrimitive.Root>
    </span>
  );
}

export { Switch };
