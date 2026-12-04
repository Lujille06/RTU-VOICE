"use client";

import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import styles from "./BackButton.module.css";

export function BackButton() {
  return (
    <Link href="/" className={styles.button} aria-label="Back to landing page">
      <ArrowLeft size={16} aria-hidden="true" />
      <span>Back</span>
    </Link>
  );
}
