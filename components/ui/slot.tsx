import * as React from "react";

/**
 * Minimal "asChild" helper — merges className/props onto a single child
 * element instead of wrapping it, so <Button asChild><Link .../></Button> works.
 */
export const Slot = React.forwardRef<HTMLElement, React.HTMLAttributes<HTMLElement>>(
  ({ children, ...props }, ref) => {
    if (!React.isValidElement(children)) return null;
    const child = children as React.ReactElement<Record<string, unknown>>;
    return React.cloneElement(child, {
      ...props,
      ...child.props,
      className: [props.className, (child.props as { className?: string }).className]
        .filter(Boolean)
        .join(" "),
      ref,
    });
  }
);
Slot.displayName = "Slot";
