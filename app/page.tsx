"use client";

import React, { useMemo, useState } from "react";
import { z } from "zod";
import type { ContentSet } from "@/lib/schema";

const topicSchema = z
  .string()
  .min(3, "Please enter at least 3 characters")
  .max(120, "Keep the topic concise");

export default function HomePage() {
  const [topic, setTopic] = useState("");
  const [loading, setLoading] = useState(false);
  const [validating, setValidating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [content, setContent] = useState<ContentSet | null>(null);
  const [validationNotes, setValidationNotes] = useState<string[]>([]);

  const topicError = useMemo(() => {
    const r = topicSchema.safeParse(topic.trim());
    return r.success ? null : r.error.issues[0]?.message ?? "Invalid topic";
  }, [topic]);

  async function handleGenerate() {
    setError(null);
    const t = topic.trim();
    const parsed = topicSchema.safeParse(t);
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Invalid topic");
      return;
    }
    setLoading(true);
    try {
      const res = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ topic: t }),
      });
      if (!res.ok) throw new Error(`Generate failed: ${res.status}`);
      const data = (await res.json()) as { content: ContentSet };
      setContent(data.content);
      setValidationNotes([]);
    } catch (e: any) {
      setError(e.message || "Failed to generate content");
    } finally {
      setLoading(false);
    }
  }

  async function handleValidate() {
    if (!content) return;
    setValidating(true);
    setError(null);
    try {
      const res = await fetch("/api/validate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content }),
      });
      if (!res.ok) throw new Error(`Validate failed: ${res.status}`);
      const data = (await res.json()) as { ok: boolean; notes: string[]; corrected?: ContentSet };
      if (data.corrected) setContent(data.corrected);
      setValidationNotes(data.notes);
    } catch (e: any) {
      setError(e.message || "Failed to validate content");
    } finally {
      setValidating(false);
    }
  }

  function handleCopy() {
    if (!content) return;
    const payload = JSON.stringify(content, null, 2);
    navigator.clipboard.writeText(payload);
  }

  function handleDownload() {
    if (!content) return;
    const blob = new Blob([JSON.stringify(content, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${content.topic.replace(/\s+/g, "-").toLowerCase()}-clat-gk.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-6">
      <section className="card p-6">
        <div className="flex flex-col md:flex-row md:items-end gap-3">
          <div className="flex-1">
            <label className="block text-sm text-slate-300 mb-1">Topic</label>
            <input
              className="input"
              placeholder="e.g., Indian National Movement leaders and milestones"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
            />
            {topicError && topic.length > 0 && (
              <div className="text-xs text-red-300 mt-1">{topicError}</div>
            )}
          </div>
          <button className="btn-primary" onClick={handleGenerate} disabled={!!topicError || loading}>
            {loading ? "Generating..." : "Generate"}
          </button>
        </div>
        {error && <div className="mt-3 text-sm text-red-300">{error}</div>}
      </section>

      {content && (
        <section className="space-y-6">
          <div className="card p-6">
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="badge mb-2">Generated</div>
                <h2 className="text-xl font-semibold text-slate-100">{content.title}</h2>
                <p className="text-slate-300 mt-2 whitespace-pre-wrap">{content.passage}</p>
              </div>
              <div className="flex flex-col gap-2">
                <button className="btn-secondary" onClick={handleValidate} disabled={validating}>
                  {validating ? "Validating..." : "Validate"}
                </button>
                <button className="btn-ghost" onClick={handleCopy} disabled={!content}>Copy JSON</button>
                <button className="btn-ghost" onClick={handleDownload} disabled={!content}>Download JSON</button>
              </div>
            </div>
          </div>

          <div className="grid md:grid-cols-2 gap-6">
            {content.questions.map((q, idx) => (
              <div key={q.id} className="card p-5">
                <div className="flex items-start justify-between">
                  <span className="badge">Q{idx + 1}</span>
                  <span className="text-xs text-slate-400">Difficulty: {q.difficulty}</span>
                </div>
                <div className="mt-2 font-medium text-slate-100">{q.prompt}</div>
                <ul className="mt-2 space-y-1 text-slate-300">
                  {q.options.map((opt, i) => (
                    <li key={i} className="flex gap-2">
                      <span className="text-slate-400">{String.fromCharCode(65 + i)}.</span>
                      <span>{opt}</span>
                    </li>
                  ))}
                </ul>
                <div className="mt-3 text-sm">
                  <span className="text-emerald-300">Answer: </span>
                  <span className="text-slate-200">{q.options[q.answerIndex]}</span>
                </div>
                <div className="mt-1 text-sm text-slate-400">Explanation: {q.explanation}</div>
                {q.reference && (
                  <div className="mt-2 text-xs text-slate-500">Ref: {q.reference}</div>
                )}
              </div>
            ))}
          </div>

          {validationNotes.length > 0 && (
            <div className="card p-5">
              <div className="badge mb-2">Validation</div>
              <ul className="list-disc list-inside text-sm text-slate-300 space-y-1">
                {validationNotes.map((n, i) => (
                  <li key={i}>{n}</li>
                ))}
              </ul>
            </div>
          )}
        </section>
      )}

      {!content && (
        <section className="card p-8 text-center text-slate-400">
          Enter a topic and click Generate to create a passage and CLAT-style MCQs with solutions.
        </section>
      )}
    </div>
  );
}
