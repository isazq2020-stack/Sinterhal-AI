"use client";

import { useState, type ComponentProps } from "react";
import { Check, CheckCircle2, ListChecks, Sparkles } from "lucide-react";
import type { ClarificationQuestion } from "@/data/ResponseSchema";
import { Button } from "@/components/ui/button";

export type ClarificationAnswers = Record<string, string | string[]>;

type AIAgentsQuestionsProps = {
  questions: ClarificationQuestion[];
  onComplete: (answers: ClarificationAnswers) => void | Promise<void>;
  loading?: boolean;
};

type FormSubmitEvent = Parameters<NonNullable<ComponentProps<"form">["onSubmit"]>>[0];

export function AIAgentsQuestions({
  questions,
  onComplete,
  loading = false,
}: AIAgentsQuestionsProps) {
  const [answers, setAnswers] = useState<ClarificationAnswers>({});
  const [customAnswers, setCustomAnswers] = useState<Record<string, string>>({});
  const [validationMessage, setValidationMessage] = useState("");

  if (questions.length === 0) return null;

  const answeredCount = questions.filter((question) => {
    const answer = answers[question.id];
    const custom = customAnswers[question.id]?.trim();
    return Boolean(custom) || (Array.isArray(answer) ? answer.length > 0 : Boolean(answer?.trim()));
  }).length;

  const progress = Math.round((answeredCount / questions.length) * 100);

  const updateTextAnswer = (questionId: string, value: string) => {
    setAnswers((current) => ({ ...current, [questionId]: value }));
    setValidationMessage("");
  };

  const toggleChoice = (questionId: string, choice: string, checked: boolean) => {
    setAnswers((current) => {
      const currentChoices = Array.isArray(current[questionId]) ? current[questionId] as string[] : [];
      const nextChoices = checked
        ? [...new Set([...currentChoices, choice])]
        : currentChoices.filter((item) => item !== choice);
      return { ...current, [questionId]: nextChoices };
    });
    setValidationMessage("");
  };

  const submitAnswers = (event: FormSubmitEvent) => {
    event.preventDefault();

    const completeAnswers: ClarificationAnswers = { ...answers };
    for (const question of questions) {
      const custom = customAnswers[question.id]?.trim();
      if (!custom) continue;

      if (question.type === "multi_select") {
        const choices = Array.isArray(completeAnswers[question.id])
          ? completeAnswers[question.id] as string[]
          : [];
        completeAnswers[question.id] = [...new Set([...choices, custom])];
      } else {
        completeAnswers[question.id] = custom;
      }
    }

    const missingAnswer = questions.find((question) => {
      const answer = completeAnswers[question.id];
      return Array.isArray(answer) ? answer.length === 0 : !answer?.trim();
    });

    if (missingAnswer) {
      setValidationMessage(`Please answer “${missingAnswer.question}” to continue.`);
      document.getElementById(`agent-question-${missingAnswer.id}`)?.focus();
      return;
    }

    setValidationMessage("");
    void onComplete(completeAnswers);
  };

  return (
    <section
      className="mb-7 overflow-hidden rounded-2xl border border-violet-200 bg-gradient-to-br from-violet-50 via-background to-fuchsia-50 shadow-lg shadow-violet-100/60 dark:border-violet-900 dark:from-violet-950/30 dark:via-background dark:to-fuchsia-950/20 dark:shadow-none"
      aria-labelledby="agent-clarifications-heading"
    >
      <div className="relative border-b border-violet-200/70 px-5 py-5 dark:border-violet-900">
        <div className="pointer-events-none absolute -right-10 -top-14 size-40 rounded-full bg-fuchsia-300/20 blur-3xl" />
        <div className="relative flex items-start gap-3">
          <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-violet-600 to-fuchsia-500 text-white shadow-md shadow-violet-300/40">
            <Sparkles className="size-5" aria-hidden="true" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="mb-1 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.14em] text-violet-700 dark:text-violet-300">
              <ListChecks className="size-3.5" aria-hidden="true" /> Agent setup
            </p>
            <h2 id="agent-clarifications-heading" className="text-lg font-semibold tracking-tight">
              Let’s make this agent yours
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              A few answers will help shape its behavior and configuration.
            </p>
          </div>
          <span className="shrink-0 rounded-full border border-violet-200 bg-white/70 px-2.5 py-1 text-xs font-semibold text-violet-700 dark:border-violet-800 dark:bg-violet-950/50 dark:text-violet-200">
            {answeredCount}/{questions.length}
          </span>
        </div>

        <div className="relative mt-5">
          <div
            className="h-2 overflow-hidden rounded-full bg-violet-200/70 dark:bg-violet-900"
            role="progressbar"
            aria-label="Clarification answers completed"
            aria-valuemin={0}
            aria-valuemax={questions.length}
            aria-valuenow={answeredCount}
          >
            <div
              className="h-full rounded-full bg-gradient-to-r from-violet-600 via-purple-500 to-fuchsia-500 transition-[width] duration-300"
              style={{ width: `${progress}%` }}
            />
          </div>
          <p className="mt-1.5 text-right text-xs text-muted-foreground">{progress}% complete</p>
        </div>
      </div>

      <form onSubmit={submitAnswers} className="space-y-4 p-5">
        {questions.map((question, index) => {
          const questionId = `agent-question-${question.id}`;
          const selectedChoices = Array.isArray(answers[question.id])
            ? answers[question.id] as string[]
            : [];
          const answer = answers[question.id];
          const isAnswered = Boolean(customAnswers[question.id]?.trim()) || (
            Array.isArray(answer)
              ? answer.length > 0
              : typeof answer === "string" && Boolean(answer.trim())
          );

          return (
            <fieldset
              key={question.id}
              className={`min-w-0 rounded-xl border bg-background/90 p-4 transition-colors ${
                isAnswered
                  ? "border-violet-300 shadow-sm shadow-violet-100 dark:border-violet-800 dark:shadow-none"
                  : "border-border hover:border-violet-200 dark:hover:border-violet-900"
              }`}
            >
              <legend className="max-w-full px-1">
                <span className="inline-flex items-center gap-2 text-sm font-semibold">
                  <span className={`flex size-6 shrink-0 items-center justify-center rounded-full text-xs ${
                    isAnswered
                      ? "bg-violet-600 text-white"
                      : "bg-violet-100 text-violet-700 dark:bg-violet-950 dark:text-violet-300"
                  }`}>
                    {isAnswered ? <Check className="size-3.5" aria-hidden="true" /> : index + 1}
                  </span>
                  {question.question}
                </span>
              </legend>

              {question.type === "single_select" && (
                <div className="mt-3 grid gap-2 sm:grid-cols-2">
                  {question.options.map((option) => {
                    const isSelected = answers[question.id] === option;
                    const optionId = `${questionId}-${index}-${question.options.indexOf(option)}`;

                    return (
                      <label
                        key={option}
                        htmlFor={optionId}
                        className={`flex cursor-pointer items-center gap-2.5 rounded-lg border px-3 py-2.5 text-sm transition-colors ${
                          isSelected
                            ? "border-violet-400 bg-violet-50 text-violet-950 dark:border-violet-700 dark:bg-violet-950/50 dark:text-violet-100"
                            : "border-border hover:border-violet-300 hover:bg-violet-50/70 dark:hover:border-violet-800 dark:hover:bg-violet-950/30"
                        }`}
                      >
                        <input
                          id={optionId}
                          type="radio"
                          name={questionId}
                          value={option}
                          checked={isSelected}
                          onChange={() => updateTextAnswer(question.id, option)}
                          disabled={loading}
                          className="size-4 accent-violet-600"
                        />
                        <span>{option}</span>
                      </label>
                    );
                  })}
                </div>
              )}

              {question.type === "multi_select" && (
                <div className="mt-3 grid gap-2 sm:grid-cols-2">
                  {question.options.map((option, optionIndex) => {
                    const optionId = `${questionId}-${optionIndex}`;
                    const isSelected = selectedChoices.includes(option);

                    return (
                      <label
                        key={option}
                        htmlFor={optionId}
                        className={`flex cursor-pointer items-center gap-2.5 rounded-lg border px-3 py-2.5 text-sm transition-colors ${
                          isSelected
                            ? "border-fuchsia-400 bg-fuchsia-50 text-fuchsia-950 dark:border-fuchsia-700 dark:bg-fuchsia-950/40 dark:text-fuchsia-100"
                            : "border-border hover:border-fuchsia-300 hover:bg-fuchsia-50/70 dark:hover:border-fuchsia-800 dark:hover:bg-fuchsia-950/20"
                        }`}
                      >
                        <input
                          id={optionId}
                          type="checkbox"
                          value={option}
                          checked={isSelected}
                          onChange={(event) => toggleChoice(question.id, option, event.target.checked)}
                          disabled={loading}
                          className="size-4 rounded accent-fuchsia-600"
                        />
                        <span>{option}</span>
                      </label>
                    );
                  })}
                </div>
              )}

              {question.type === "text" && (
                <textarea
                  id={questionId}
                  value={typeof answers[question.id] === "string" ? answers[question.id] as string : ""}
                  onChange={(event) => updateTextAnswer(question.id, event.target.value)}
                  placeholder={question.customPlaceholder || "Write your answer…"}
                  disabled={loading}
                  rows={3}
                  className="mt-3 w-full resize-y rounded-lg border border-input bg-background px-3 py-2.5 text-sm outline-none transition-shadow placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-violet-500"
                />
              )}

              {question.allowCustom && question.type !== "text" && (
                <div className="mt-3">
                  <label htmlFor={`${questionId}-custom`} className="mb-1.5 block text-xs font-medium text-muted-foreground">
                    Add your own answer
                  </label>
                  <input
                    id={`${questionId}-custom`}
                    type="text"
                    value={customAnswers[question.id] ?? ""}
                    onChange={(event) => {
                      setCustomAnswers((current) => ({ ...current, [question.id]: event.target.value }));
                      setValidationMessage("");
                    }}
                    placeholder={question.customPlaceholder || "Type a custom answer"}
                    disabled={loading}
                    className="w-full rounded-lg border border-input bg-background px-3 py-2.5 text-sm outline-none transition-shadow placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-violet-500"
                  />
                </div>
              )}
            </fieldset>
          );
        })}

        {validationMessage && (
          <p role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2.5 text-sm text-rose-700 dark:border-rose-900 dark:bg-rose-950/30 dark:text-rose-300">
            {validationMessage}
          </p>
        )}

        <div className="flex flex-col gap-3 border-t border-violet-100 pt-4 sm:flex-row sm:items-center sm:justify-between dark:border-violet-950">
          <p className="flex items-center gap-2 text-xs text-muted-foreground">
            <CheckCircle2 className="size-4 text-violet-600" aria-hidden="true" />
            Your answers are used to tailor this agent configuration.
          </p>
          <Button
            type="submit"
            disabled={loading}
            className="bg-gradient-to-r from-violet-600 to-fuchsia-600 text-white shadow-md shadow-violet-300/30 hover:from-violet-700 hover:to-fuchsia-700 dark:shadow-none"
          >
            {loading ? "Updating agent…" : "Continue with these answers"}
            {!loading && <Sparkles className="ml-2 size-4" aria-hidden="true" />}
          </Button>
        </div>
      </form>
    </section>
  );
}
