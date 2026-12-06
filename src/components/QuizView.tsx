import React, { useMemo, useState } from 'react';
import { QUIZ_QUESTIONS, QuizTopic } from '../data/quizQuestions';
import { evaluateQuizResults } from '../utils/quizEngine';
import { AppTab } from './TopBar';
import {
  CheckCircle2,
  XCircle,
  HelpCircle,
  RotateCcw,
  ArrowLeft,
  ArrowRight,
  Award,
} from 'lucide-react';

interface QuizViewProps {
  onNavigate: (tab: AppTab) => void;
}

export const QuizView: React.FC<QuizViewProps> = ({ onNavigate }) => {
  const [topicFilter, setTopicFilter] = useState<QuizTopic | 'all'>('all');
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [showHint, setShowHint] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const activeQuestions = useMemo(() => {
    if (topicFilter === 'all') return QUIZ_QUESTIONS;
    return QUIZ_QUESTIONS.filter((q) => q.topic === topicFilter);
  }, [topicFilter]);

  const currentQuestion = activeQuestions[currentIndex] ?? activeQuestions[0];
  const selectedChoice = currentQuestion ? answers[currentQuestion.id] : undefined;
  const hasAnsweredCurrent = selectedChoice !== undefined;

  const summary = useMemo(
    () => evaluateQuizResults(activeQuestions, answers),
    [activeQuestions, answers]
  );

  const handleSelectTopic = (nextTopic: QuizTopic | 'all') => {
    setTopicFilter(nextTopic);
    setCurrentIndex(0);
    setShowHint(false);
    setSubmitted(false);
  };

  const handleChooseOption = (optIdx: number) => {
    if (!currentQuestion || submitted) return;
    setAnswers((prev) => ({
      ...prev,
      [currentQuestion.id]: optIdx,
    }));
  };

  const handleResetQuiz = () => {
    setAnswers({});
    setCurrentIndex(0);
    setShowHint(false);
    setSubmitted(false);
  };

  const optionLetters = ['A', 'B', 'C', 'D'];

  return (
    <section className="mx-auto h-full max-w-[1280px] px-4 sm:px-5 py-3 flex flex-col min-h-0 gap-3">
      {/* Compact Header Toolbar */}
      <div className="shrink-0 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between border-b border-slate-200 pb-2.5">
        <div>
          <h1 className="font-display text-lg sm:text-xl font-extrabold tracking-tight text-slate-900 text-3d-light">
            Uji Kemampuan Kimia
          </h1>
          <p className="text-xs text-slate-600">
            Evaluasi struktur atom, ikatan 3D, dan praktikum laboratorium.
          </p>
        </div>

        <div
          className="inline-flex flex-wrap items-center gap-1 rounded-lg border border-slate-200 bg-slate-100 p-1 shrink-0"
          role="group"
          aria-label="Filter topik kuis"
        >
          {(
            [
              ['all', 'Semua Topik'],
              ['periodic', 'Tabel Periodik'],
              ['bonding', 'Ikatan 3D'],
              ['lab', 'Laboratorium'],
            ] as [QuizTopic | 'all', string][]
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => handleSelectTopic(key)}
              className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                topicFilter === key
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Results View */}
      {submitted ? (
        <div
          className="flex-1 min-h-0 flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-4 sm:p-5 gap-4"
          data-testid="quiz-results-panel"
        >
          <div className="shrink-0 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 pb-3">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sky-50 text-sky-700 border border-sky-200">
                <Award className="w-5 h-5" />
              </div>
              <div>
                <span className="text-[11px] font-semibold text-sky-700">Hasil Evaluasi Siswa</span>
                <h2 className="font-display text-lg sm:text-xl font-bold text-slate-900">
                  {summary.masteryTitle}
                </h2>
                <p className="text-xs text-slate-600 max-w-xl">{summary.masteryFeedback}</p>
              </div>
            </div>

            <div className="text-left sm:text-right shrink-0">
              <div className="font-mono text-3xl font-bold tabular-nums text-slate-900">
                {summary.scorePercent}%
              </div>
              <div className="text-xs text-slate-500 tabular-nums">
                {summary.correctCount} benar dari {summary.totalQuestions} soal
              </div>
            </div>
          </div>

          {/* Topic Breakdown */}
          <div className="shrink-0 grid grid-cols-1 sm:grid-cols-3 gap-3">
            {summary.breakdown.map((item) => (
              <div
                key={item.topic}
                className="rounded-lg border border-slate-200 bg-slate-50 p-3 space-y-1.5"
              >
                <div className="flex items-center justify-between text-xs font-semibold text-slate-800">
                  <span>{item.label}</span>
                  <span className="font-mono tabular-nums text-sky-700">
                    {item.correct}/{item.total}
                  </span>
                </div>
                <div className="h-1.5 w-full rounded-full bg-slate-200 overflow-hidden">
                  <div
                    className="h-full bg-sky-600 transition-all"
                    style={{ width: `${item.percentage}%` }}
                  />
                </div>
                <div className="text-[11px] text-slate-500 tabular-nums">
                  Akurasi {item.percentage}%
                </div>
              </div>
            ))}
          </div>

          {/* Scrollable Review List inside Card */}
          <div className="flex-1 min-h-0 overflow-y-auto divide-y divide-slate-200 rounded-lg border border-slate-200">
            {activeQuestions.map((q, idx) => {
              const chosen = answers[q.id];
              const isCorrect = chosen === q.correctIndex;
              return (
                <div key={q.id} className="px-3.5 py-2.5 flex items-start justify-between gap-3 text-xs">
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-2 text-[11px] text-slate-500">
                      <span className="font-mono font-semibold text-slate-700">Soal {idx + 1}</span>
                      <span aria-hidden="true">·</span>
                      <span>{q.topicLabel}</span>
                    </div>
                    <p className="font-medium text-slate-900">{q.question}</p>
                    <p className="text-slate-600">
                      Kunci: <strong className="text-slate-900">{q.options[q.correctIndex]}</strong>
                    </p>
                  </div>
                  <span
                    className={`inline-flex items-center gap-1 font-semibold shrink-0 ${
                      isCorrect ? 'text-emerald-700' : 'text-rose-700'
                    }`}
                  >
                    {isCorrect ? (
                      <>
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Benar
                      </>
                    ) : (
                      <>
                        <XCircle className="w-3.5 h-3.5" />
                        Keliru
                      </>
                    )}
                  </span>
                </div>
              );
            })}
          </div>

          {/* Actions */}
          <div className="shrink-0 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-3">
            <button
              type="button"
              onClick={() => onNavigate('lab')}
              className="rounded-lg border border-slate-300 bg-white hover:bg-slate-50 px-4 py-2 text-xs font-semibold text-slate-800 transition-colors cursor-pointer"
            >
              Kembali ke Laboratorium Virtual
            </button>
            <button
              type="button"
              onClick={handleResetQuiz}
              className="inline-flex items-center gap-2 rounded-lg bg-sky-600 hover:bg-sky-700 px-5 py-2 text-xs font-semibold text-white transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Ulangi Uji Kemampuan
            </button>
          </div>
        </div>
      ) : (
        /* Active Question Card (1-Screen Fit) */
        currentQuestion && (
          <div
            className="flex-1 min-h-0 flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-4 sm:p-5 gap-3 overflow-y-auto"
            data-testid="quiz-question-card"
          >
            <div className="space-y-3">
              {/* Progress Row */}
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-semibold text-slate-900 tabular-nums">
                      Soal {currentIndex + 1} dari {activeQuestions.length}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{currentQuestion.topicLabel}</span>
                    <span aria-hidden="true">·</span>
                    <span>Tingkat {currentQuestion.difficulty}</span>
                  </div>
                  <span className="font-mono tabular-nums text-slate-500">
                    Terjawab {summary.answeredCount}/{summary.totalQuestions}
                  </span>
                </div>
                <div className="h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className="h-full bg-sky-600 transition-all"
                    style={{
                      width: `${((currentIndex + 1) / activeQuestions.length) * 100}%`,
                    }}
                  />
                </div>
              </div>

              {/* Question Prompt */}
              <h2 className="font-display text-base sm:text-lg font-bold text-slate-900 leading-snug">
                {currentQuestion.question}
              </h2>

              {/* Hint Disclosure */}
              <div>
                <button
                  type="button"
                  onClick={() => setShowHint((h) => !h)}
                  aria-expanded={showHint}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-sky-700 hover:text-sky-800 cursor-pointer"
                >
                  <HelpCircle className="w-3.5 h-3.5" />
                  {showHint ? 'Sembunyikan Petunjuk' : 'Lihat Petunjuk Konsep'}
                </button>
                {showHint && (
                  <p className="mt-1.5 rounded-lg border border-sky-200 bg-sky-50/70 px-3 py-2 text-xs text-slate-800">
                    <strong>Petunjuk:</strong> {currentQuestion.hint}
                  </p>
                )}
              </div>

              {/* 2x2 Options Grid for compact 1-screen fit */}
              <div
                className="grid grid-cols-1 sm:grid-cols-2 gap-2.5"
                role="radiogroup"
                aria-label="Pilihan jawaban"
              >
                {currentQuestion.options.map((optText, idx) => {
                  const isChosen = selectedChoice === idx;
                  const isCorrectOpt = idx === currentQuestion.correctIndex;

                  let styleClass =
                    'border-slate-200 bg-white hover:border-sky-400 hover:bg-slate-50 text-slate-800';
                  if (hasAnsweredCurrent) {
                    if (isCorrectOpt) {
                      styleClass = 'border-emerald-600 bg-emerald-50 text-emerald-950';
                    } else if (isChosen && !isCorrectOpt) {
                      styleClass = 'border-rose-500 bg-rose-50 text-rose-950';
                    } else {
                      styleClass = 'border-slate-200 bg-slate-50/50 text-slate-500';
                    }
                  }

                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => handleChooseOption(idx)}
                      aria-checked={isChosen}
                      role="radio"
                      className={`btn-3d w-full rounded-xl border p-3.5 text-left flex items-center justify-between gap-2.5 cursor-pointer ${styleClass}`}
                    >
                      <div className="flex items-start gap-2.5">
                        <span className="font-mono text-xs font-bold mt-0.5 shrink-0">
                          {optionLetters[idx]}.
                        </span>
                        <span className="text-xs sm:text-sm font-medium leading-snug">{optText}</span>
                      </div>

                      {hasAnsweredCurrent && isCorrectOpt && (
                        <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
                      )}
                      {hasAnsweredCurrent && isChosen && !isCorrectOpt && (
                        <XCircle className="w-4 h-4 text-rose-700 shrink-0" />
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Immediate Explanation Box */}
              {hasAnsweredCurrent && (
                <div
                  className={`rounded-xl border p-3.5 text-xs sm:text-sm leading-relaxed ${
                    selectedChoice === currentQuestion.correctIndex
                      ? 'border-emerald-200 bg-emerald-50/60 text-emerald-950'
                      : 'border-amber-200 bg-amber-50/70 text-slate-900'
                  }`}
                  data-testid="quiz-explanation-box"
                >
                  <div className="font-display text-xs font-bold mb-0.5">
                    {selectedChoice === currentQuestion.correctIndex
                      ? 'Jawaban Tepat — Pembahasan Ilmiah'
                      : 'Pembahasan Konsep yang Benar'}
                  </div>
                  <p className="text-slate-700">{currentQuestion.explanation}</p>
                </div>
              )}
            </div>

            {/* Navigation Footer */}
            <div className="shrink-0 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-3">
              <button
                type="button"
                disabled={currentIndex === 0}
                onClick={() => {
                  setCurrentIndex((i) => Math.max(0, i - 1));
                  setShowHint(false);
                }}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                Sebelumnya
              </button>

              {/* Quick Question Selector */}
              <div className="hidden md:flex items-center gap-1">
                {activeQuestions.map((q, idx) => {
                  const answered = answers[q.id] !== undefined;
                  const active = idx === currentIndex;
                  return (
                    <button
                      key={q.id}
                      type="button"
                      onClick={() => {
                        setCurrentIndex(idx);
                        setShowHint(false);
                      }}
                      aria-label={`Buka soal ${idx + 1}`}
                      className={`h-7 w-7 rounded-md font-mono text-xs font-semibold transition-colors cursor-pointer ${
                        active
                          ? 'bg-slate-900 text-white'
                          : answered
                            ? 'bg-sky-100 text-sky-800 border border-sky-300'
                            : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}
                    >
                      {idx + 1}
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center gap-2">
                {currentIndex < activeQuestions.length - 1 ? (
                  <button
                    type="button"
                    onClick={() => {
                      setCurrentIndex((i) => Math.min(activeQuestions.length - 1, i + 1));
                      setShowHint(false);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 px-4 py-2 text-xs font-semibold text-white transition-colors cursor-pointer"
                  >
                    Berikutnya
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setSubmitted(true)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-sky-600 hover:bg-sky-700 px-4 py-2 text-xs font-semibold text-white transition-colors cursor-pointer"
                  >
                    Selesaikan &amp; Lihat Nilai
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          </div>
        )
      )}
    </section>
  );
};
