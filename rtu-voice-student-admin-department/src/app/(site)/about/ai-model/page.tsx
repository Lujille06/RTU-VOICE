import type { Metadata } from "next";
import Link from "next/link";
import { Callout, LegalBody, LegalHero, LegalSection } from "@/components/legal/Legal";
import styles from "./ai-model.module.css";

export const metadata: Metadata = {
  title: "About our AI model",
  description: "How RTU Voice's complaint-analysis model works, what it was tested on, and where it can fail.",
};

const DATASET_STATS = [
  { value: "700", label: "sample records" },
  { value: "385", label: "public-format records" },
  { value: "315", label: "private-format records" },
  { value: "137", label: "Taglish records" },
];

const LIMITATIONS = [
  "The dataset and test sets are small. The benchmarks use only 20 to 50 complaints, so results have a wide margin of error.",
  "Mid is the hardest class: v7 labelled 8 of 21 mid-priority scenario results as low, most often suggestions for campus programs, and none as high.",
  "Deadline-based cases can be borderline. Whether a case is high or mid depends on how close the deadline is, and the group revised some reference labels during testing.",
  "The model can miss high-priority complaints: it missed 1 of 27 in the scenario test and 4 to 5 of 12 in the privacy test. Staff must review complaints and not rely on the label alone.",
  "Depersonalization is not guaranteed. The v7 privacy test detected personal data in two of three runs: full names in summaries and a student ID in a title. Review titles and summaries before showing or sharing them.",
  "Summaries can misstate facts. In the privacy test, one summary said a student had graduated when the complaint said they were about to, and another misdescribed who received a student's grades.",
  "Testing was mostly in English. Taglish performance is not fully measured, and results can vary between runs, including whether a privacy leak occurs.",
];

export default function AiModelPage() {
  return (
    <>
      <LegalHero
        eyebrow="TRANSPARENCY"
        title="About our AI model"
        lead="What RTU Voice's complaint-analysis model does, how version 7 was developed, and what its test results do—and do not—tell us."
        chips={[
          { icon: "laptop", label: "Complaint triage" },
          { icon: "shield", label: "Human review required" },
        ]}
      />
      <LegalBody>
        <LegalSection n={1} title="What the model does">
          <p>
            RTU Voice uses AI to help staff triage student concerns. It assigns a priority of high, mid, or low using a
            rubric that considers safety, health, personal-data exposure, impact on studies, and stated deadlines. A
            high-priority result is a signal for staff to review the complaint; it is not a decision or a substitute for
            staff judgment.
          </p>
          <ul>
            <li>
              <strong>Public complaints:</strong> the model returns a title, a short summary, and a priority. The title
              and summary are intended to remove names, student IDs, emails, phone numbers, addresses, year level, and
              section.
            </li>
            <li>
              <strong>Private complaints:</strong> the model returns a priority only. It does not create a title or
              summary for these complaints.
            </li>
          </ul>
          <Callout tone="warning">
            The model can miss urgent cases, include personal information, or misstate details. Staff must review
            priorities and any AI-written title or summary before relying on or sharing them.
          </Callout>
        </LegalSection>

        <LegalSection n={2} title="The model described here">
          <p>
            Version 7 (<code>complaint-model-v7</code>) is a fine-tuned{" "}
            <a href="https://huggingface.co/Qwen/Qwen2.5-1.5B-Instruct">Qwen2.5-1.5B-Instruct</a> model. Its base model
            is listed as Apache 2.0 on{" "}
            <a href="https://huggingface.co/Qwen/Qwen2.5-1.5B-Instruct">Hugging Face</a>.
          </p>
          <p>
            The group fine-tuned it with LoRA/QLoRA using Unsloth on a free Google Colab T4 GPU. The run used rank 16,
            three epochs, a learning rate of 2e-4, batch size 2 with accumulation 4, a maximum sequence length of 2048,
            and trained on assistant answers only. The model was exported as a roughly 1 GB GGUF q4_k_m file.
          </p>
          <p>
            The intended hosting setup uses Ollama at temperature 0.2, reached by the deployed site through a Cloudflare
            Tunnel. In the application flow, the configured self-hosted model is tried first, with OpenRouter and Groq
            models as fallbacks. The results on this page are specifically for the v7 model; deployments can have
            different model configuration.
          </p>
        </LegalSection>

        <LegalSection n={3} title="Training data and privacy">
          <p>
            The group confirms the 700 records were sample complaints and did not come from real submitted complaints.
            Labels were drafted by an LLM pipeline, then reviewed and corrected by the group. Training and validation
            records were split into 619 training and 81 validation records.
          </p>
          <ul className={styles.datasetStats}>
            {DATASET_STATS.map((stat) => (
              <li key={stat.label} className={styles.datasetStat}>
                <strong>{stat.value}</strong>
                <span>{stat.label}</span>
              </li>
            ))}
          </ul>
          <p>
            The training set priority counts were 191 high, 245 mid, and 183 low. Validation counts were 28 high, 31
            mid, and 22 low. Some sample public records contain made-up personal details so the model could be tested
            on removing them; 132 public records contain personal data such as IDs, emails, phone numbers, names, or
            sections. The expected answers were automatically checked for copied personal data, with none found. The
            training setup was the same as v6, but the dataset and prompt differed. The raw training files and
            individual records are not published.
          </p>
          <p>
            Version 7 uses a rewritten priority rubric with tie-breakers. Twenty-two priorities were realigned to it:
            20 high labels became mid where no deadline within about seven days was stated, and two mid labels became
            high for a clinic without a nurse and staff asking for a payment. The complaint text, titles, and summaries
            were unchanged from v6.
          </p>
        </LegalSection>

        <LegalSection n={4} title="Evaluation results">
          <h3 className={styles.subhead}>Scenario test</h3>
          <p>
            The scenario test used 20 English-language campus scenarios, each submitted three times, for 60 results.
            With the adjusted reference labels, v7 reached 85.0% accuracy (51 of 60 results), with 17 of 20 correct in
            each run. High-priority recall was 96.3% (26 of 27); the one miss was a portal outage on the last day of
            enrollment labelled mid in one run. No high-priority complaint was labelled low.
          </p>
          <p>
            Eighteen of 20 scenarios received the same label in all three runs, and 16 scenarios were correct in all
            three. Two reference labels were revised after the first evaluation round. Under the original labels, the
            same results score 75.0% accuracy and 86.7% high recall. On the 18 scenarios whose labels did not change,
            v6 and v7 each made 9 errors in 54 results.
          </p>

          <h3 className={styles.subhead}>Privacy test</h3>
          <p>
            The privacy test used 20 public complaints containing personal data, including 10 Taglish complaints. The
            expected priority mix was 12 high, 7 mid, and 1 low. The test was run three times to check for privacy
            leaks as well as priority results.
          </p>
          <p>
            In two of the three v7 runs, personal data appeared in output: one run included two full names in
            summaries, and another copied a student ID from the original complaint title into an AI title. The
            remaining run had no detected leaks. No phone numbers, emails, reference numbers, or ticket numbers were
            found. The v6 privacy test also copied a student ID into the title of output 4; v5 leaked a student ID and
            a name in two of 20 outputs.
          </p>
          <p>
            Priority accuracy across the three v7 runs was 65%, 70%, and 60%; high-priority recall was 66.7%, 58.3%,
            and 58.3%. These expected priorities are not fully comparable with the v7 rubric: many missed high cases
            involved enrollment, grades, or payment without a near deadline, which the v7 rubric may label mid. At
            least one miss was a clear error: a complaint that another student received someone's grades was labelled
            mid in one run.
          </p>
          <Callout tone="info">
            The updated prompt matches the prompt used for priority testing. The test notes say the first two privacy
            runs used an older prompt file and the third was assumed to use the updated prompt; the prompt version for
            each run has not been independently verified.
          </Callout>
        </LegalSection>

        <LegalSection n={5} title="Other test observations">
          <ul>
            <li>
              The old benchmark contains 50 complaints: 22 high, 15 mid, and 13 low. A v7 score for this benchmark is
              not included here.
            </li>
            <li>All outputs in the reported tests were valid JSON.</li>
            <li>
              Public-request processing took about 6 seconds per complaint in the scenario test (5–9 seconds) and
              about 8–9 seconds in the privacy test (6–15 seconds). Priority-only speed was not re-measured for v7.
            </li>
            <li>
              Guessing high for every complaint scores 44% on the 50-complaint old benchmark and 45% on the 20
              scenarios.
            </li>
          </ul>
        </LegalSection>

        <LegalSection n={6} title="Limitations and responsible use">
          <ul>
            {LIMITATIONS.map((limitation) => (
              <li key={limitation}>{limitation}</li>
            ))}
          </ul>
          <p>
            AI is used only to assist triage. Staff should review high-priority complaints and check titles and
            summaries before they are shown or shared. Use of the system must follow university rules and the
            Philippines Data Privacy Act. For details about complaint processing, see the{" "}
            <Link href="/privacy">Privacy Notice</Link>.
          </p>
        </LegalSection>
      </LegalBody>
    </>
  );
}
