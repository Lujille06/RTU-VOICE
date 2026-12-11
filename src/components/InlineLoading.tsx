import styles from "./InlineLoading.module.css";

export function InlineLoading({ label = "Updating results..." }: { label?: string }) {
  return (
    <div className={styles.loading} role="status" aria-live="polite">
      <span className="spinner" aria-hidden="true" />
      <span>{label}</span>
    </div>
  );
}
