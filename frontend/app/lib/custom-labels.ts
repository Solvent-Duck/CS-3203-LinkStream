/**
 * CustomLabels helpers for the comma-separated label input.
 */

// Label rules. Keep these in sync with backend/app/validators/tag.ts
export const MIN_LABEL_LENGTH = 2;
export const MAX_LABEL_LENGTH = 15;
export const MAX_LABELS_PER_LINK = 10

/** Turns "Planning, devops, " into ["planning", "devops"], skipping empty entries. */
export function parseLabels(input: string) {
  return input
    .split(",")
    .map((label) => label.trim().toLowerCase())
    .filter(Boolean);
}

/** Returns a readable message for each problem with the labels, or [] when they are fine. */
export function labelErrors(input: string) {
  const labels = parseLabels(input);
  const errors: string[] = [];

  if (labels.length > MAX_LABELS_PER_LINK) {
    errors.push(`Too many labels: ${labels.length} (max ${MAX_LABELS_PER_LINK})`);
  }

  const seen = new Set<string>();
  for (const label of labels) {
    if (/\s/.test(label)) {
      errors.push(`"${label}" can't contain spaces`);
    }
    if (label.length < MIN_LABEL_LENGTH) {
      errors.push(`"${label}" is too short (min ${MIN_LABEL_LENGTH} characters)`);
    } else if (label.length > MAX_LABEL_LENGTH) {
      errors.push(`"${label}" is too long (max ${MAX_LABEL_LENGTH} characters)`);
    }
    if (seen.has(label)) {
      errors.push(`"${label}" is listed more than once`);
    }
    seen.add(label);
  }

  return [...new Set(errors)];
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