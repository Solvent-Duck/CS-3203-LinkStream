import { describe, expect, it } from "vitest";
import { safeNextPath } from "../app/lib/next-path";

describe("safeNextPath", () => {
  it("returns a same-site path from ?next", () => {
    expect(safeNextPath("?next=%2Fdashboard%3Fsearch%3Ddocs%26notFound%3Dtrue")).toBe(
      "/dashboard?search=docs&notFound=true"
    );
  });

  it("falls back to the dashboard without ?next", () => {
    expect(safeNextPath("")).toBe("/dashboard");
  });

  it("ignores off-site and protocol-relative targets", () => {
    expect(safeNextPath("?next=https%3A%2F%2Fevil.example")).toBe("/dashboard");
    expect(safeNextPath("?next=%2F%2Fevil.example")).toBe("/dashboard");
    expect(safeNextPath("?next=%2F%5Cevil.example")).toBe("/dashboard");
  });
});
