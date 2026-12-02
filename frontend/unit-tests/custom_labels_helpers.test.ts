import { describe, expect, it } from "vitest";
import { applySuggestion, labelSuggestions, parseLabels } from "../app/lib/custom-labels";

const MY_LABELS = ["devops", "devtools", "kubernetes", "planning"];

describe("parseLabels", () => {
  it("trims, lowercases, and skips empty entries", () => {
    expect(parseLabels(" Planning, DevOps, ")).toEqual(["planning", "devops"]);
  });

  it("returns an empty list for blank input", () => {
    expect(parseLabels("")).toEqual([]);
    expect(parseLabels(" , ")).toEqual([]);
  });
});

describe("labelSuggestions", () => {
  it("suggests labels that match what is being typed", () => {
    expect(labelSuggestions("dev", MY_LABELS)).toEqual(["devops", "devtools"]);
  });

  it("only looks at the label after the last comma", () => {
    expect(labelSuggestions("planning, ku", MY_LABELS)).toEqual(["kubernetes"]);
  });

  it("skips labels that are already entered", () => {
    expect(labelSuggestions("devops, dev", MY_LABELS)).toEqual(["devtools"]);
  });

  it("suggests nothing for an empty label or an exact match", () => {
    expect(labelSuggestions("planning, ", MY_LABELS)).toEqual([]);
    expect(labelSuggestions("devops", MY_LABELS)).toEqual([]);
  });
});

describe("applySuggestion", () => {
  it("replaces the label being typed and adds a comma for the next one", () => {
    expect(applySuggestion("planning, ku", "kubernetes")).toBe("planning, kubernetes, ");
  });

  it("works for the first label", () => {
    expect(applySuggestion("ku", "kubernetes")).toBe("kubernetes, ");
  });
});