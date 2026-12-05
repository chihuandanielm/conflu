import type { ButtonHTMLAttributes } from "react";

/** design/tokens.css: solid (the one call to action per screen), outline, and text (an underlined link-like button). */
export type Variant = "solid" | "outline" | "text";
/** `small` is the 42px button, allowed only in the results header (design/DESIGN.md §9); `tight` is 48px with narrow sides. */
const styles: Record<Variant, string> = { solid: "btn btn--solid", outline: "btn", text: "btn btn--text" };

export function Button({ variant = "solid", small = false, tight = false, className = "", ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; small?: boolean; tight?: boolean }) {
  return <button type="button" className={`${styles[variant]}${small ? " btn--small" : tight ? " btn--tight" : ""} ${className}`.trim()} {...props} />;
}
