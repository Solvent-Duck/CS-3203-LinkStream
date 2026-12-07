/**
 * CustomLabels: lists problems with the labels while the user types.
 */
export default function LabelErrors({ errors }: { errors: string[] }) {
  if (errors.length === 0) return null;

  return (
    <ul className="label-errors" role="alert">
      {errors.map((error) => (
        <li key={error}>{error}</li>
      ))}
    </ul>
  );
}