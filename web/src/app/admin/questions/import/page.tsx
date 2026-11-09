"use client";

import { useMemo, useRef, useState } from "react";
import { AlertTriangle, Check, Download, Loader2, Upload } from "lucide-react";
import { AdminShell } from "@/components/admin/admin-shell";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import {
  IMPORT_FIELDS,
  errorsToCsv,
  guessMapping,
  parseImportFile,
  useCommitImport,
  usePublishImportedQuestions,
  validateRows,
  validateTaxonomyAgainstDb,
  type ImportField,
  type MappedQuestion,
  type ParsedFile,
  type ValidationError,
} from "@/lib/queries/admin/import";
import { uploadQuestionImage } from "@/lib/upload-question-image";

const steps = ["Upload", "Map columns", "Validate", "Commit"];

const FIELD_LABELS: Record<ImportField, string> = {
  question_type: "Question Type *",
  body_en: "Body EN *",
  body_ne: "Body NE *",
  primary_language: "Primary Language",
  option_a_en: "Option A EN",
  option_a_ne: "Option A NE",
  option_b_en: "Option B EN",
  option_b_ne: "Option B NE",
  option_c_en: "Option C EN",
  option_c_ne: "Option C NE",
  option_d_en: "Option D EN",
  option_d_ne: "Option D NE",
  option_e_en: "Option E EN",
  option_e_ne: "Option E NE",
  correct_options: "Correct Options",
  correct_text: "Correct Text",
  correct_numeric: "Correct Numeric",
  numeric_tolerance: "Numeric Tolerance",
  explanation_en: "Explanation EN",
  explanation_ne: "Explanation NE",
  difficulty: "Difficulty *",
  marks: "Marks *",
  negative_marks: "Negative Marks",
  topic_path: "Topic Path *",
  source: "Source",
  year_asked: "Year Asked",
  image_url: "Image URL",
  status: "Status *",
  set_number: "Set Number",
  set_title_en: "Set Title EN",
  set_title_ne: "Set Title NE",
};

export default function ImportWizardPage() {
  const [step, setStep] = useState(0);
  const [file, setFile] = useState<File | null>(null);
  const [parsed, setParsed] = useState<ParsedFile | null>(null);
  const [mapping, setMapping] = useState<Partial<Record<ImportField, string>>>({});
  const [parseError, setParseError] = useState<string | null>(null);
  const [validation, setValidation] = useState<{ valid: MappedQuestion[]; errors: ValidationError[] } | null>(null);
  const [validating, setValidating] = useState(false);
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
  const [commitResult, setCommitResult] = useState<{
    successCount: number;
    created: { categories: string[]; levels: string[]; subjects: string[]; topics: string[]; sets: { titleEn: string; setNumber: string }[] };
    createdQuestionIds: string[];
    fuzzyTopicMatches: { typed: string; matchedTo: string }[];
    collapsedSegments: { typed: string; landedOn: string }[];
    skippedDuplicates: { row: number; text: string }[];
    appendedToExisting: { titleEn: string; previousCount: number; addedCount: number }[];
  } | null>(null);
  const [commitError, setCommitError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const commitImport = useCommitImport();
  const publishImported = usePublishImportedQuestions();
  const [publishResult, setPublishResult] = useState<string | null>(null);
  const [asDraft, setAsDraft] = useState(true);
  // Lets image_url cells hold a bare filename ("q1.png") instead of
  // needing an already-hosted URL — matched against these by filename
  // and uploaded during commit, see resolveImageFilenames() below.
  const [imageFiles, setImageFiles] = useState<Map<string, File>>(new Map());
  const imageFilesInputRef = useRef<HTMLInputElement>(null);
  const [imageUploadProgress, setImageUploadProgress] = useState<{ done: number; total: number } | null>(null);

  const canGoNext =
    (step === 0 && !!parsed) ||
    (step === 1 && ["question_type", "body_en", "body_ne", "difficulty", "marks", "topic_path", "status"].every((f) => !!mapping[f as ImportField])) ||
    step === 2;

  async function handleFile(f: File) {
    setFile(f);
    setParseError(null);
    try {
      const result = await parseImportFile(f);
      setParsed(result);
      setMapping(guessMapping(result.headers));
    } catch {
      setParsed(null);
      setParseError("Could not parse this file. Make sure it's a valid CSV or Excel file.");
    }
  }

  async function goToValidate() {
    if (!parsed) return;
    setStep(2);
    setValidating(true);
    setValidation(null);
    try {
      const shapeResult = validateRows(parsed.rows, mapping);
      // Category/Subject in topic_path must already exist in the DB,
      // checked here, against the live taxonomy, not just the row's
      // own shape, since a near-miss name would otherwise silently
      // spawn a duplicate category/subject during commit instead of
      // failing validation.
      const taxonomyErrors = await validateTaxonomyAgainstDb(shapeResult.valid);
      const failedRowNumbers = new Set(taxonomyErrors.map((e) => e.row));
      setValidation({
        valid: shapeResult.valid.filter((r) => !failedRowNumbers.has(r.rowNumber)),
        errors: [...shapeResult.errors, ...taxonomyErrors],
      });
    } finally {
      setValidating(false);
    }
  }

  /** Rows whose image_url cell is a bare filename ("q1.png") rather
   *  than an already-hosted URL get that file uploaded here (matched
   *  by filename against the batch dropped in step 0), and the cell
   *  rewritten to the real public URL before the row ever reaches
   *  commitImport — that mutation's own image_url handling is
   *  untouched, it just always receives an already-resolved URL now. */
  async function resolveImageFilenames(rows: MappedQuestion[]): Promise<MappedQuestion[]> {
    const toResolve = rows.filter((r) => r.imageUrl && !/^https?:\/\//i.test(r.imageUrl) && imageFiles.has(r.imageUrl));
    if (toResolve.length === 0) return rows;

    setImageUploadProgress({ done: 0, total: toResolve.length });
    const resolvedUrls = new Map<string, string>();
    let done = 0;
    for (const row of toResolve) {
      const matchedFile = imageFiles.get(row.imageUrl)!;
      const url = await uploadQuestionImage(matchedFile);
      resolvedUrls.set(row.imageUrl, url);
      done += 1;
      setImageUploadProgress({ done, total: toResolve.length });
    }
    setImageUploadProgress(null);

    return rows.map((r) => (r.imageUrl && resolvedUrls.has(r.imageUrl) ? { ...r, imageUrl: resolvedUrls.get(r.imageUrl)! } : r));
  }

  async function handleCommit() {
    if (!validation || !file) return;
    setCommitError(null);
    setProgress({ done: 0, total: validation.valid.length });
    try {
      const rowsWithImages = await resolveImageFilenames(validation.valid);
      const result = await commitImport.mutateAsync({
        filename: file.name,
        rows: asDraft ? rowsWithImages.map((r) => ({ ...r, status: "draft" as const })) : rowsWithImages,
        totalRowCount: parsed?.rows.length ?? validation.valid.length,
        errorCount: validation.errors.length,
        onProgress: setProgress,
      });
      setCommitResult({
        successCount: result.successCount,
        created: result.created as {
          categories: string[];
          levels: string[];
          subjects: string[];
          topics: string[];
          sets: { titleEn: string; setNumber: string }[];
        },
        createdQuestionIds: result.createdQuestionIds,
        fuzzyTopicMatches: result.fuzzyTopicMatches,
        collapsedSegments: result.collapsedSegments,
        skippedDuplicates: result.skippedDuplicates,
        appendedToExisting: result.appendedToExisting,
      });
      setStep(3);
    } catch (e) {
      setCommitError((e as Error).message);
    }
  }

  function downloadErrorReport() {
    if (!validation) return;
    const csv = errorsToCsv(validation.errors);
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "import-errors.csv";
    a.click();
    URL.revokeObjectURL(url);
  }

  const previewRows = useMemo(() => parsed?.rows.slice(0, 10) ?? [], [parsed]);

  return (
    <AdminShell title="Import Question Bank">
      <Card className="mb-5 p-5">
        <div className="mb-6 flex items-center">
          {steps.map((label, i) => (
            <div key={label} className="flex flex-1 items-center last:flex-none">
              <div className="flex flex-col items-center gap-1.5">
                <span
                  className={cn(
                    "flex size-8 items-center justify-center rounded-full border-2 font-data text-xs font-semibold",
                    i < step ? "border-correct bg-correct text-white" : i === step ? "border-secondary text-secondary-fg" : "border-border text-muted-foreground",
                  )}
                >
                  {i < step ? <Check className="size-4" /> : i + 1}
                </span>
                <span className="text-xs font-medium">{label}</span>
              </div>
              {i < steps.length - 1 && (
                <span className={cn("mx-2 h-0.5 flex-1", i < step ? "bg-correct" : "bg-border")} />
              )}
            </div>
          ))}
        </div>

        {step === 0 && (
          <div className="grid gap-5 lg:grid-cols-[280px_1fr]">
            <div className="flex flex-col items-center gap-2 rounded-xl border-2 border-dashed border-border p-8 text-center">
              <Upload className="size-8 text-muted-foreground" />
              <p className="text-sm font-medium">Drop your CSV or Excel file here</p>
              <p className="text-xs text-muted-foreground">Supported formats: .csv, .xls, .xlsx</p>
              <input
                ref={fileInputRef}
                type="file"
                accept=".csv,.xls,.xlsx"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) handleFile(f);
                }}
              />
              <Button size="sm" className="mt-2" onClick={() => fileInputRef.current?.click()}>
                Browse Files
              </Button>
              <a href="/question-import-template.csv" download className="mt-1 text-xs text-secondary-fg">
                Download the template file
              </a>
              <p className="mt-2 max-w-sm text-center text-xs text-muted-foreground">
                <span className="font-semibold">topic_path</span> controls what students see: it must be{" "}
                <span className="font-data">Category &gt; Subject &gt; Topic</span>, whatever you put in the first
                segment becomes the category name in the app, so use your real category name, not the template&apos;s
                example text.
              </p>
              <p className="mt-2 max-w-sm text-center text-xs text-muted-foreground">
                Add more <span className="font-data">&gt; Segment</span>s to nest deeper, e.g.{" "}
                <span className="font-data">Loksewa &gt; Section Officer &gt; Topic Wise MCQ &gt; Model Set 3</span>{" "}
                puts &quot;Model Set 3&quot; as a sub-topic under &quot;Topic Wise MCQ&quot;, matching how a real
                syllabus nests, instead of forcing every set into one flat topic under the subject.
              </p>
              <p className="mt-2 max-w-sm text-center text-xs text-wrong-fg">
                Adding another set to a topic that <span className="font-semibold">already has sets on it</span>{" "}
                (like a 7th &quot;Previous Year MCQ&quot; set)? Keep <span className="font-data">topic_path</span>{" "}
                <span className="font-semibold">exactly the same</span> as the existing rows and just bump{" "}
                <span className="font-data">set_number</span>. Do NOT add the new set&apos;s own title as an extra
                segment - that creates a brand-new, empty-looking topic instead, splitting it away from its
                siblings. The Validate step now blocks a row whose last segment matches its own{" "}
                <span className="font-data">set_title_en</span>, since that&apos;s exactly how this mistake happens.
              </p>
              <p className="mt-2 max-w-sm text-center text-xs text-muted-foreground">
                <span className="font-semibold">set_number</span> only needs to be unique within the exact topic
                path (including its nesting), not the whole Subject - two different topics under the same subject
                can each have their own &quot;Set 1&quot;. Rows land in the same set only when both{" "}
                <span className="font-data">topic_path</span> (character-for-character, every segment) and{" "}
                <span className="font-data">set_number</span> match exactly.
              </p>
              <p className="mt-2 max-w-sm text-center text-xs text-muted-foreground">
                Leave <span className="font-semibold">set_number</span> blank to skip assigning it by hand , 
                questions auto-fill into sets of 20 per topic, in the order rows appear in the file, with the last
                set getting whatever remains. This picks up correctly on a later import too (it tops up an
                under-20 set before starting a new one), so you can upload the same topic in batches over time.
              </p>
              <p className="mt-2 max-w-sm text-center text-xs text-muted-foreground">
                For <span className="font-semibold">Pretest Full Set</span> mock tests, use{" "}
                <span className="font-data">Pretest Full Set &gt; General &gt; Full Set</span> as the{" "}
                <span className="font-data">topic_path</span>, matched character-for-character, same rule as above.
              </p>
              <p className="mt-2 max-w-sm text-center text-xs text-wrong-fg">
                The <span className="font-semibold">Category</span> and <span className="font-semibold">Subject</span>{" "}
                segments of <span className="font-data">topic_path</span> must match an existing one{" "}
                <span className="font-semibold">exactly</span> (case-insensitive, but otherwise character-for-character).
                The Validate step now blocks rows that don&apos;t, instead of silently creating a duplicate, and
                suggests the closest existing name if you mistyped one. Copy the exact names from the admin
                Taxonomy page rather than retyping them. Every segment from{" "}
                <span className="font-semibold">Topic</span> onward is still auto-created if new, since sub-topics
                are legitimately added over time.
              </p>
              {parseError && <p className="mt-2 text-xs text-wrong-fg">{parseError}</p>}
              {file && parsed && (
                <Card className="mt-3 w-full p-3 text-left text-xs">
                  <p className="font-medium">{file.name}</p>
                  <p className="mt-1 flex items-center gap-1 text-correct-fg">
                    <Check className="size-3" /> {parsed.rows.length.toLocaleString()} rows detected
                  </p>
                </Card>
              )}
              {file && parsed && (
                <Card className="mt-3 w-full p-3 text-left text-xs">
                  <p className="font-medium">Attach images (optional)</p>
                  <p className="mt-1 text-muted-foreground">
                    If any <span className="font-data">image_url</span> cells are just a filename (e.g.{" "}
                    <span className="font-data">q1.png</span>) instead of a full URL, drop the matching image files
                    here and they&apos;ll be uploaded and linked automatically during commit.
                  </p>
                  <input
                    ref={imageFilesInputRef}
                    type="file"
                    accept="image/*"
                    multiple
                    className="hidden"
                    onChange={(e) => {
                      const files = Array.from(e.target.files ?? []);
                      setImageFiles((prev) => {
                        const next = new Map(prev);
                        for (const f of files) next.set(f.name, f);
                        return next;
                      });
                      e.target.value = "";
                    }}
                  />
                  <Button size="sm" variant="outlined" className="mt-2" onClick={() => imageFilesInputRef.current?.click()}>
                    <Upload className="size-3.5" /> Select image files
                  </Button>
                  {imageFiles.size > 0 && (
                    <p className="mt-2 flex items-center gap-1 text-correct-fg">
                      <Check className="size-3" /> {imageFiles.size} image{imageFiles.size === 1 ? "" : "s"} ready (
                      {Array.from(imageFiles.keys()).slice(0, 3).join(", ")}
                      {imageFiles.size > 3 ? ", ..." : ""})
                    </p>
                  )}
                </Card>
              )}
            </div>
            <Card className="overflow-x-auto p-0">
              <p className="border-b border-border p-3 text-sm font-semibold">
                Data Preview {parsed ? `· Showing first ${previewRows.length} of ${parsed.rows.length} rows` : ""}
              </p>
              {!parsed && <p className="p-4 text-sm text-muted-foreground">Upload a file to preview its rows.</p>}
              {parsed && (
                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-b border-border text-left text-muted-foreground">
                      <th className="p-2">#</th>
                      {parsed.headers.slice(0, 5).map((h) => (
                        <th key={h} className="p-2">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {previewRows.map((r, i) => (
                      <tr key={i} className="border-b border-border last:border-0">
                        <td className="p-2">{i + 1}</td>
                        {parsed.headers.slice(0, 5).map((h) => (
                          <td key={h} className="max-w-[160px] truncate p-2">{r[h]}</td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </Card>
          </div>
        )}

        {step === 1 && parsed && (
          <div>
            <p className="mb-4 text-sm text-muted-foreground">
              Map each application field to a column from your file. Fields marked * are required.
            </p>
            <Card className="p-0">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border text-left text-xs uppercase text-muted-foreground">
                    <th className="p-3">Application field</th><th className="p-3">File column</th><th className="p-3">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {IMPORT_FIELDS.map((field) => {
                    const isRequired = FIELD_LABELS[field].includes("*");
                    const value = mapping[field] ?? "";
                    const ok = !!value || !isRequired;
                    return (
                      <tr key={field} className="border-b border-border last:border-0">
                        <td className="p-3 font-medium">{FIELD_LABELS[field]}</td>
                        <td className="p-3">
                          <select
                            className="w-full max-w-[220px] rounded-lg border border-input bg-surface px-2 py-1.5 font-data text-xs"
                            value={value}
                            onChange={(e) =>
                              setMapping((m) => ({ ...m, [field]: e.target.value || undefined }))
                            }
                          >
                            <option value="">-- Select column --</option>
                            {parsed.headers.map((h) => (
                              <option key={h} value={h}>{h}</option>
                            ))}
                          </select>
                        </td>
                        <td className="p-3">
                          {ok ? <Check className="size-4 text-correct-fg" /> : <AlertTriangle className="size-4 text-flag-fg" />}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </Card>
          </div>
        )}

        {step === 2 && validating && (
          <Card className="flex flex-col items-center gap-3 p-10 text-center">
            <Loader2 className="size-6 animate-spin text-muted-foreground" />
            <p className="text-sm text-muted-foreground">Checking rows against the existing taxonomy...</p>
          </Card>
        )}

        {step === 2 && !validating && validation && (
          <div>
            <div className="mb-4 flex gap-3">
              <Badge variant="success">{validation.valid.length} valid</Badge>
              <Badge variant="danger">{validation.errors.length} errors</Badge>
              {validation.errors.length > 0 && (
                <Button variant="outlined" size="sm" className="ml-auto" onClick={downloadErrorReport}>
                  <Download className="size-3.5" /> Download error report
                </Button>
              )}
            </div>
            <Card className="max-h-96 overflow-y-auto p-0">
              {validation.errors.length === 0 ? (
                <p className="p-4 text-sm text-muted-foreground">No validation errors. Every row is ready to import.</p>
              ) : (
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-border text-left text-xs uppercase text-muted-foreground">
                      <th className="p-3">Row #</th><th className="p-3">Field</th><th className="p-3">Error</th>
                    </tr>
                  </thead>
                  <tbody>
                    {validation.errors.map((e, i) => (
                      <tr key={i} className="border-b border-border last:border-0">
                        <td className="p-3">{e.row}</td>
                        <td className="p-3 font-data">{e.field}</td>
                        <td className="p-3 text-wrong-fg">{e.message}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </Card>
          </div>
        )}

        {step === 3 && (
          <div>
            {commitError && (
              <Card className="mb-4 flex items-center gap-2 border-wrong/30 bg-wrong/5 p-4">
                <AlertTriangle className="size-4 text-wrong-fg" />
                <p className="text-sm text-wrong-fg">{commitError}</p>
              </Card>
            )}
            {!commitResult && !commitError && (
              <Card className="flex flex-col items-center gap-3 p-10 text-center">
                <Loader2 className="size-6 animate-spin text-muted-foreground" />
                <p className="text-sm text-muted-foreground">
                  {imageUploadProgress
                    ? `Uploading images ${imageUploadProgress.done} / ${imageUploadProgress.total}...`
                    : `Importing ${progress ? `${progress.done} / ${progress.total}` : "questions"}...`}
                </p>
              </Card>
            )}
            {commitResult && (
              <>
                <Card className="mb-4 flex flex-wrap items-center gap-3 border-correct/30 bg-correct/5 p-4">
                  <Check className="size-4 shrink-0 text-correct-fg" />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-correct-fg">Import complete</p>
                    <p className="text-xs text-muted-foreground">{commitResult.successCount} questions imported{asDraft ? " as drafts. They are in Questions > Drafts (Sets only lists sets, and questions added to an existing set do not create a draft set)." : " with their CSV status honored."}</p>
                  </div>
                  {asDraft && (
                    <Button
                      size="sm"
                      disabled={publishImported.isPending}
                      onClick={async () => {
                        setPublishResult(null);
                        try {
                          const r = await publishImported.mutateAsync(commitResult.createdQuestionIds);
                          setPublishResult(`Published ${r.publishedCount} of the ${commitResult.successCount} imported questions.`);
                        } catch (e) {
                          setPublishResult(`Couldn't publish: ${(e as Error).message}`);
                        }
                      }}
                    >
                      {publishImported.isPending && <Loader2 className="size-4 animate-spin" />} Publish these {commitResult.successCount} now
                    </Button>
                  )}
                </Card>
                {publishResult && (
                  <p className="mb-4 -mt-2 text-xs text-correct-fg">{publishResult} Remember the sets themselves still need publishing from Sets.</p>
                )}
                {commitResult.fuzzyTopicMatches.length > 0 && (
                  <Card className="mb-4 border-flag/30 bg-flag/5 p-3 text-xs text-flag-fg">
                    <p className="font-semibold">Matched to an existing topic instead of creating a new one:</p>
                    <ul className="mt-1 space-y-0.5">
                      {commitResult.fuzzyTopicMatches.map((m, i) => (
                        <li key={i}>&quot;{m.typed}&quot; → &quot;{m.matchedTo}&quot;</li>
                      ))}
                    </ul>
                    <p className="mt-1 text-muted-foreground">
                      Your CSV spelled these slightly differently from an existing topic, so rows landed on the
                      existing one instead of a near-duplicate. If any of these were meant to be genuinely new
                      topics, rename them in Taxonomy and move the affected sets.
                    </p>
                  </Card>
                )}
                {commitResult.collapsedSegments.length > 0 && (
                  <Card className="mb-4 border-flag/30 bg-flag/5 p-3 text-xs text-flag-fg">
                    <p className="font-semibold">Extra topic_path segment(s) ignored - landed on the existing topic instead:</p>
                    <ul className="mt-1 space-y-0.5">
                      {commitResult.collapsedSegments.map((c, i) => (
                        <li key={i}>&quot;{c.typed}&quot; → landed on &quot;{c.landedOn}&quot;</li>
                      ))}
                    </ul>
                    <p className="mt-1 text-muted-foreground">
                      A topic that already has sets directly on it never gets a nested child topic; the extra segment(s) typed
                      after it were skipped and these rows landed on the existing topic instead, alongside its existing sets.
                    </p>
                  </Card>
                )}
                {commitResult.skippedDuplicates.length > 0 && (
                  <Card className="mb-4 border-flag/30 bg-flag/5 p-3 text-xs text-flag-fg">
                    <p className="font-semibold">
                      {commitResult.skippedDuplicates.length} row{commitResult.skippedDuplicates.length === 1 ? "" : "s"} skipped,
                      already in that set:
                    </p>
                    <ul className="mt-1 space-y-0.5">
                      {commitResult.skippedDuplicates.map((d, i) => (
                        <li key={i}>Row {d.row}: &quot;{d.text}&quot;</li>
                      ))}
                    </ul>
                    <p className="mt-1 text-muted-foreground">
                      These rows matched a question already in their target set by text, so nothing was re-created.
                      Safe to re-upload the same file - duplicates are skipped, not piled up.
                    </p>
                  </Card>
                )}
                {commitResult.appendedToExisting.length > 0 && (
                  <Card className="mb-4 border-flag/30 bg-flag/5 p-3 text-xs text-flag-fg">
                    <p className="font-semibold">Rows landed on a set that already had questions in it:</p>
                    <ul className="mt-1 space-y-0.5">
                      {commitResult.appendedToExisting.map((a, i) => (
                        <li key={i}>
                          &quot;{a.titleEn}&quot; - had {a.previousCount}, this upload added {a.addedCount} more (now{" "}
                          {a.previousCount + a.addedCount}).
                        </li>
                      ))}
                    </ul>
                    <p className="mt-1 text-muted-foreground">
                      If this set wasn&apos;t supposed to grow (e.g. the set_number column still said an old
                      number like &quot;1&quot; after copying this CSV from an earlier one), check it in Sets and
                      split out the rows that don&apos;t belong before students see it.
                    </p>
                  </Card>
                )}
                <p className="mb-2 text-sm font-semibold">Taxonomy summary</p>
                <p className="text-sm text-muted-foreground">
                  Created {commitResult.created.categories.length} categories, {commitResult.created.levels.length} levels,{" "}
                  {commitResult.created.subjects.length} subjects, {commitResult.created.topics.length} topics, and{" "}
                  {commitResult.created.sets.length} new sets.
                </p>
                {(["categories", "levels", "subjects", "topics"] as const).map(
                  (k) =>
                    commitResult.created[k].length > 0 && (
                      <p key={k} className="mt-1 text-xs text-muted-foreground">
                        <span className="font-medium capitalize">{k}:</span> {commitResult.created[k].join(", ")}
                      </p>
                    ),
                )}
                {commitResult.created.sets.length > 0 && (
                  <p className="mt-1 text-xs text-muted-foreground">
                    <span className="font-medium">Sets:</span>{" "}
                    {commitResult.created.sets.map((s) => `${s.titleEn} (${s.setNumber})`).join(", ")}. New sets land
                    as drafts; publish them from Sets when ready.
                  </p>
                )}
              </>
            )}
          </div>
        )}

        <div className="mt-6 flex justify-between">
          <Button variant="outlined" disabled={step === 0 || step === 3} onClick={() => setStep((s) => Math.max(0, s - 1))}>
            Back
          </Button>
          {step < 2 && (
            <Button disabled={!canGoNext} onClick={() => (step === 1 ? goToValidate() : setStep((s) => s + 1))}>
              Next: {steps[step + 1]}
            </Button>
          )}
          {step === 2 && (
            <label className="mr-auto ml-4 flex cursor-pointer items-center gap-2 text-sm">
              <input type="checkbox" checked={asDraft} onChange={(e) => setAsDraft(e.target.checked)} className="size-4" />
              Save as drafts for review (ignore the CSV status column)
            </label>
          )}
          {step === 2 && (
            <p className="basis-full text-xs text-muted-foreground">
              Each row goes into the set matching its <span className="font-data">set_number</span> under that topic. If that set already exists,
              the questions are added to it. Use a new set_number (2, 3, ...) to create a new set.
            </p>
          )}
          {step === 2 && (
            <Button disabled={validating || !validation || validation.valid.length === 0 || commitImport.isPending} onClick={handleCommit}>
              {commitImport.isPending && <Loader2 className="size-4 animate-spin" />} Commit import
            </Button>
          )}
          {step === 3 && commitResult && (
            <Button asChild>
              <a href={asDraft ? "/admin/questions?status=draft" : "/admin/questions"}>{asDraft ? "View draft questions" : "Go to review queue"}</a>
            </Button>
          )}
        </div>
      </Card>
    </AdminShell>
  );
}
