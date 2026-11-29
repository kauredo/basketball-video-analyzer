import React from "react";
import Chevron from "./Chevron";

interface SelectFieldProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  /** The wrapper, which positions the chevron over the select's right edge. */
  wrapClassName?: string;
  chevronClassName?: string;
  /** Drawn before the select inside the wrapper, such as a status glyph. */
  before?: React.ReactNode;
}

/** A native select with the app's chevron over it; the select keeps its keyboard and screen-reader behaviour. */
export function SelectField({ wrapClassName, chevronClassName, before, children, ...select }: SelectFieldProps) {
  return (
    <span className={wrapClassName}>
      {before}
      <select {...select}>{children}</select>
      <Chevron className={chevronClassName} />
    </span>
  );
}

export default SelectField;
