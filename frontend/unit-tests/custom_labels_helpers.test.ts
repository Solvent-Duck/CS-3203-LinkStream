import { describe, expect, it } from "vitest";
import {
  MAX_LABELS_PER_LINK,
  applySuggestion,
  labelErrors,
  labelSuggestions,
  parseLabels,
} from "../app/lib/custom-labels";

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

describe("labelErrors", () => {
  it("accepts valid labels", () => {
    expect(labelErrors("planning, devops")).toEqual([]);
  });

  it("flags labels that are too short or too long", () => {
    expect(labelErrors("a, documentation-links")).toEqual([
      '"a" is too short (min 2 characters)',
      '"documentation-links" is too long (max 15 characters)',
    ]);
  });

  it("flags labels with spaces", () => {
    expect(labelErrors("dev ops, planning")).toEqual(['"dev ops" can\'t contain spaces']);
  });

  it("flags duplicate labels", () => {
    expect(labelErrors("devops, DevOps")).toEqual(['"devops" is listed more than once']);
  });

  it("flags too many labels", () => {
    const labels = Array.from({ length: MAX_LABELS_PER_LINK + 1 }, (_, i) => `tag${i}`);
    expect(labelErrors(labels.join(", "))).toEqual([
      `Too many labels: ${MAX_LABELS_PER_LINK + 1} (max ${MAX_LABELS_PER_LINK})`,
    ]);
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