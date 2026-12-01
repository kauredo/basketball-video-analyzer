/** The values a clip's quarter can hold. */
export const QUARTERS = ["Q1", "Q2", "Q3", "Q4", "OT"] as const;
export type Quarter = (typeof QUARTERS)[number];
