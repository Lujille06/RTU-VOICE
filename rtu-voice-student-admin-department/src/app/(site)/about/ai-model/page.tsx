import type { Metadata } from "next";
import Link from "next/link";
import { Callout, LegalBody, LegalHero, LegalSection } from "@/components/legal/Legal";
import styles from "./ai-model.module.css";

export const metadata: Metadata = {
  title: "About our AI model",
  description: "How RTU Voice's complaint-analysis model works, its evaluation results, and its limitations.",
};

const DATASET_STATS = [
  { value: "700", label: "sample records" },
  { value: "619", label: "training records" },
  { value: "81", label: "validation records" },
  { value: "137", label: "Taglish records" },
];

const SCENARIO_STATS = [
  { value: "85%", label: "accuracy (51/60)" },
  { value: "96.3%", label: "high recall (26/27)" },
  { value: "18/20", label: "consistent across runs" },
  { value: "16/20", label: "correct in all runs" },
];

const PRIVACY_STATS = [
  { value: "70%", label: "accuracy (14/20)" },
  { value: "75%", label: "high recall (9/12)" },
  { value: "20", label: "public test complaints" },
  { value: "1", label: "name leak in current run" },
];

const LIMITATIONS = [
  "The dataset and tests are small (20–50 complaints), so results have wide uncertainty.",
  "Mid is the hardest class: 8 of 21 mid scenario results were labelled low, usually suggestions; none were labelled high.",
  "Deadline-based priorities are borderline, and two scenario reference labels were revised during evaluation.",
  "High-priority cases can be missed: 1 of 27 in the scenario test and 3–5 of 12 across privacy-test runs.",
  "Depersonalization is not guaranteed; personal information appeared in the privacy test and varied between runs. Summaries can also misstate facts.",
  "Testing was mostly in English; Taglish performance is not fully measured, and results can vary between runs.",
];

export default function AiModelPage() {
  return (
    <>
      <LegalHero
        eyebrow="TRANSPARENCY"
        title="About our AI model"
        lead="What RTU Voice's complaint-analysis model does, how it was developed, and where it can fail."
        chips={[
          { icon: "laptop", label: "Complaint triage" },
          { icon: "shield", label: "Human review required" },
        ]}
      />
      <LegalBody>
        <LegalSection n={1} title="How AI is used">
          <p>
            The model assigns high, mid, or low priority using a rubric covering safety, health, personal-data exposure,
            study impact, and deadlines. For public complaints it also writes a title and summary intended to remove
            personal details; for private complaints it returns priority only.
          </p>
          <Callout tone="warning">
            AI assists triage; it does not make decisions. Staff should review priorities and check titles and summaries
            before relying on or sharing them.
          </Callout>
        </LegalSection>

        <LegalSection n={2} title="Model and training data">
          <ul className={styles.datasetStats} aria-label="Dataset summary">
            {DATASET_STATS.map((stat) => (
              <li key={stat.label} className={styles.datasetStat}>
                <strong>{stat.value}</strong>
                <span>{stat.label}</span>
              </li>
            ))}
          </ul>
          <ul>
            <li>
              <strong>Model:</strong> <code>complaint-model-v7</code>, fine-tuned from{" "}
              <a href="https://huggingface.co/Qwen/Qwen2.5-1.5B-Instruct">Qwen2.5-1.5B-Instruct</a> (Apache 2.0).
            </li>
            <li>
              <strong>Training:</strong> LoRA/QLoRA with Unsloth on a Colab T4; rank 16, 3 epochs, learning rate
              2e-4, batch 2 with accumulation 4, max length 2048, assistant answers only. Exported as a roughly
              1 GB GGUF q4_k_m model. Settings match v6; dataset and prompt differ.
            </li>
            <li>
              <strong>Hosting:</strong> Ollama at temperature 0.2 on a personal PC, reached through a Cloudflare
              Tunnel. When configured, the app tries this endpoint first, then OpenRouter and Groq fallbacks. Model
              configuration may vary by deployment.
            </li>
            <li>
              <strong>Dataset:</strong> Sample complaints only; the group confirmed none came from real submissions.
              There are 385 public-format and 315 private-format records. Labels were drafted by an LLM pipeline and
              reviewed by the group. Training priorities were 191 high / 245 mid / 183 low; validation priorities
              were 28 / 31 / 22.
            </li>
            <li>
              <strong>Privacy and rubric:</strong> 132 public samples contain made-up personal details; automated
              checks found no copied personal data in expected answers. V7 added rubric tie-breakers and realigned
              22 labels: 20 high to mid without a near deadline, and two mid to high (a clinic without a nurse and
              staff asking for payment). Raw training records are not published.
            </li>
          </ul>
        </LegalSection>

        <LegalSection n={3} title="Evaluation results">
          <h3 className={styles.subhead}>Scenario test</h3>
          <ul className={styles.resultStats} aria-label="Scenario test results">
            {SCENARIO_STATS.map((stat) => (
              <li key={stat.label} className={styles.resultStat}>
                <strong>{stat.value}</strong>
                <span>{stat.label}</span>
              </li>
            ))}
          </ul>
          <p>
            The test used 20 English campus scenarios, each submitted three times (60 outputs). One portal outage near
            an enrollment deadline was labelled mid once; no high case was labelled low. Two reference labels were
            revised during evaluation; using the original labels, accuracy was 75% and high recall was 86.7%.
          </p>

          <h3 className={styles.subhead}>Privacy test</h3>
          <p>
            The test used 20 public complaints containing personal data (10 Taglish) and was run with the current
            prompt in all three runs. The current run leaked one instructor&apos;s full name; earlier runs leaked a
            student ID in a title and two full names in summaries. No other personal-data types were found in the
            current run.
          </p>
          <ul className={styles.resultStats} aria-label="Privacy test results">
            {PRIVACY_STATS.map((stat) => (
              <li key={stat.label} className={styles.resultStat}>
                <strong>{stat.value}</strong>
                <span>{stat.label}</span>
              </li>
            ))}
          </ul>
          <p>
            Missed high cases mostly involved enrollment, grades, or payment without a near deadline, which the
            training labels classify as mid. One clear error—another student receiving someone&apos;s grades—was
            labelled mid.
          </p>
          <p>
            All tested outputs were valid JSON. Public requests took about 6–7 seconds in the scenario test and
            8–9 seconds in the privacy test.
          </p>
        </LegalSection>

        <LegalSection n={4} title="Limitations and responsible use">
          <ul>
            {LIMITATIONS.map((limitation) => (
              <li key={limitation}>{limitation}</li>
            ))}
            <li>
              Privacy testing found inaccurate summaries, including errors about graduation status and where grades
              were sent; review summaries before sharing.
            </li>
          </ul>
          <p>
            Follow university rules and the Philippines Data Privacy Act. See the <Link href="/privacy">Privacy Notice</Link>{" "}
            for how complaint information is processed.
          </p>
        </LegalSection>
      </LegalBody>
    </>
  );
}