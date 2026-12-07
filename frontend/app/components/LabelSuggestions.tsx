"use client";

import { applySuggestion, labelSuggestions } from "@/app/lib/custom-labels";

/**
 * CustomLabels: shows the user's existing labels that match what they are typing.
 * Clicking one fills it in, so the same label is spelled the same way every time.
 */
export default function LabelSuggestions({
  value,
  labels,
  onChange,
}: {
  value: string;
  labels: string[];
  onChange: (value: string) => void;
}) {
  const suggestions = labelSuggestions(value, labels);
  if (suggestions.length === 0) return null;

  return (
    <div className="label-suggestions" role="group" aria-label="Label suggestions">
      {suggestions.map((label) => (
        <button
          key={label}
          type="button"
          className="link-tag"
          onClick={() => onChange(applySuggestion(value, label))}
        >
          {label}
        </button>
      ))}
    </div>
  );
}