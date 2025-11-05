import { ContentSet, ContentSetSchema, Question } from "./schema";

function note(arr: string[], msg: string) {
  arr.push(msg);
}

function uniqueCaseInsensitive(strings: string[]): boolean {
  const seen = new Set<string>();
  for (const s of strings) {
    const k = s.trim().toLowerCase();
    if (seen.has(k)) return false;
    seen.add(k);
  }
  return true;
}

function sanitizeQuestion(q: Question, notes: string[]): Question {
  const copy: Question = { ...q, options: [...q.options] };

  // Ensure 4 options
  if (copy.options.length < 4) {
    while (copy.options.length < 4) {
      copy.options.push(`None of the above (${copy.options.length + 1})`);
    }
    note(notes, `Added missing options to ensure 4 choices for: "${q.prompt}"`);
  } else if (copy.options.length > 4) {
    copy.options = copy.options.slice(0, 4);
    note(notes, `Trimmed options to 4 for: "${q.prompt}"`);
  }

  // Fix duplicate options
  if (!uniqueCaseInsensitive(copy.options)) {
    const normalized = new Set<string>();
    copy.options = copy.options.map((opt, i) => {
      let v = opt.trim();
      let base = v;
      let suffix = 2;
      while (normalized.has(v.toLowerCase())) {
        v = `${base} (${suffix++})`;
      }
      normalized.add(v.toLowerCase());
      return v;
    });
    note(notes, `De-duplicated similar options for: "${q.prompt}"`);
  }

  // Ensure answer index in range
  if (copy.answerIndex < 0 || copy.answerIndex >= copy.options.length) {
    copy.answerIndex = 0;
    note(notes, `Corrected out-of-range answer index for: "${q.prompt}"`);
  }

  // Explanations should be sentence-cased and end with punctuation
  const expl = copy.explanation.trim();
  if (expl && (!/[.!?]$/.test(expl) || expl[0] !== expl[0].toUpperCase())) {
    const fixed = (expl[0].toUpperCase() + expl.slice(1)).replace(/([^.!?])$/, "$1.");
    copy.explanation = fixed;
    note(notes, `Normalized explanation formatting for: "${q.prompt}"`);
  }

  // Avoid answer duplicated verbatim in other options (too easy)
  const ans = copy.options[copy.answerIndex].trim().toLowerCase();
  copy.options = copy.options.map((opt, i) => {
    if (i !== copy.answerIndex && opt.trim().toLowerCase() === ans) {
      return `${opt} (variant)`;
    }
    return opt;
  });

  return copy;
}

export function validateContent(content: ContentSet): { ok: boolean; notes: string[]; corrected: ContentSet } {
  // Parse to enforce structure
  const parsed = ContentSetSchema.parse(content);
  const notes: string[] = [];

  // Topic presence in passage (heuristic)
  const topicKey = parsed.topic.split(" ")[0]?.toLowerCase();
  if (topicKey && !parsed.passage.toLowerCase().includes(topicKey)) {
    note(notes, `Passage may not sufficiently mention the topic keyword: "${topicKey}"`);
  }

  // Passage length
  const words = parsed.passage.trim().split(/\s+/).length;
  if (words < 120) note(notes, `Passage is short (${words} words). Aim for 150-220.`);
  if (words > 260) note(notes, `Passage is long (${words} words). Consider concise edits.`);

  // Validate each question
  const correctedQs = parsed.questions.map((q) => sanitizeQuestion(q, notes));

  // Ensure at least 5 questions
  if (correctedQs.length < 5) {
    note(notes, `Only ${correctedQs.length} questions found. Consider adding more to reach 5.`);
  }

  // Difficulty distribution hint
  const difficultyCounts = correctedQs.reduce(
    (acc, q) => ((acc[q.difficulty] = (acc[q.difficulty] ?? 0) + 1), acc),
    {} as Record<string, number>
  );
  if ((difficultyCounts["easy"] ?? 0) === 0) note(notes, `Include at least one easy question.`);
  if ((difficultyCounts["hard"] ?? 0) === 0) note(notes, `Include at least one hard question.`);

  const corrected: ContentSet = {
    ...parsed,
    questions: correctedQs,
  };

  return { ok: notes.length === 0, notes, corrected };
}
