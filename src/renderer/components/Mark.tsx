import React from "react";

/**
 * The product mark: a backboard that is also a video screen, from
 * `marketing/brand-package`. At 24px and below it draws the brand's
 * small-size cut, whose net survives that size. Inherits `currentColor`.
 */
export const Mark: React.FC<{ size?: number; className?: string }> = ({
  size = 30,
  className,
}) =>
  size <= 24 ? (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 16 16"
      fill="currentColor"
      aria-hidden="true"
      focusable="false"
    >
      <path fillRule="evenodd" d="M1 2h14v9h-3l-2 3H6l-2-3H1zM3 4v5h10V4zM6 11l2 2 2-2z"/>
      <rect x="3" y="6" width="7" height="2"/>
      <circle cx="10" cy="7" r="1.65"/>
    </svg>
  ) : (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 100 100"
      fill="currentColor"
      aria-hidden="true"
      focusable="false"
    >
      <path
        fillRule="evenodd"
        d="M14,13h72c5.33333,0 8,2.66667 8,8v37c0,4.66667 -2.33333,7 -7,7l-12.90011,0c-4.18828,7.02241 -8.28879,13.5112 -9.09989,20c-9.33333,4 -19.33333,4 -30,0c-1.58408,-7.12837 -5.05015,-13.62942 -8.9076,-20h-13.0924c-4.66667,0 -7,-2.33333 -7,-7v-37c0,-5.33333 2.66667,-8 8,-8zM87,20h-74v25.5l45.45963,0c1.00642,-2.63137 3.55518,-4.5 6.54037,-4.5c3.86599,0 7,3.13401 7,7c0,3.86599 -3.13401,7 -7,7c-2.9852,0 -5.53395,-1.86863 -6.54037,-4.5l-45.45963,0v8.5h74zM39,73l4.44444,-8h-10.66667zM61,73l6.22222,-8h-10.66667zM50,85l9,-7l-9,-10l-9,10z"
      />
    </svg>
  );
