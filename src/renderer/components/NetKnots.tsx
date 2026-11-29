import React from "react";

/** The net's knots hanging under the mark's hoop in the empty well, fading row by row. Inherits `currentColor`. */
export const NetKnots: React.FC<{ className?: string }> = ({ className }) => (
  <svg
    className={className}
    width={30}
    height={36}
    viewBox="0 0 30 36"
    fill="currentColor"
    aria-hidden="true"
    focusable="false"
  >
    <path d="M4.5 1.4l1.6 1.6-1.6 1.6-1.6-1.6zM11.5 1.4l1.6 1.6-1.6 1.6-1.6-1.6zM18.5 1.4l1.6 1.6-1.6 1.6-1.6-1.6zM25.5 1.4l1.6 1.6-1.6 1.6-1.6-1.6z" />
    <path d="M8 7.4l1.6 1.6-1.6 1.6-1.6-1.6zM15 7.4l1.6 1.6-1.6 1.6-1.6-1.6zM22 7.4l1.6 1.6-1.6 1.6-1.6-1.6z" />
    <path fillOpacity={0.85} d="M4.5 13.4l1.6 1.6-1.6 1.6-1.6-1.6zM11.5 13.4l1.6 1.6-1.6 1.6-1.6-1.6zM18.5 13.4l1.6 1.6-1.6 1.6-1.6-1.6zM25.5 13.4l1.6 1.6-1.6 1.6-1.6-1.6z" />
    <path fillOpacity={0.7} d="M8 19.4l1.6 1.6-1.6 1.6-1.6-1.6zM15 19.4l1.6 1.6-1.6 1.6-1.6-1.6zM22 19.4l1.6 1.6-1.6 1.6-1.6-1.6z" />
    <path fillOpacity={0.55} d="M11.5 25.4l1.6 1.6-1.6 1.6-1.6-1.6zM18.5 25.4l1.6 1.6-1.6 1.6-1.6-1.6z" />
    <path fillOpacity={0.4} d="M15 31.4l1.6 1.6-1.6 1.6-1.6-1.6z" />
  </svg>
);
