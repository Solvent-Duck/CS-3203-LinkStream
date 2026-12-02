/**
 * CustomLabels helpers for the comma-separated label input.
 */

/** Turns "Planning, devops, " into ["planning", "devops"], skipping empty entries. */
export function parseLabels(input: string) {
  return input
    .split(",")
    .map((label) => label.trim().toLowerCase())
    .filter(Boolean);
}

/** Suggests existing labels that match the label being typed (the text after the last comma). */
export function labelSuggestions(input: string, existing: string[], limit = 5) {
  const parts = input.split(",");
  const typing = parts[parts.length - 1].trim().toLowerCase();
  if (!typing) return [];

  const alreadyEntered = new Set(parts.slice(0, -1).map((part) => part.trim().toLowerCase()));
  return existing
    .filter((label) => label.includes(typing) && label !== typing && !alreadyEntered.has(label))
    .slice(0, limit);
}

/** Replaces the label being typed with the chosen suggestion. */
export function applySuggestion(input: string, label: string) {
  const finished = input
    .split(",")
    .slice(0, -1)
    .map((part) => part.trim())
    .filter(Boolean);
  return [...finished, label].join(", ") + ", ";
}