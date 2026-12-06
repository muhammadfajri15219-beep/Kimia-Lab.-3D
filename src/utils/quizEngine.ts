import { QuizQuestion, QuizTopic } from '../data/quizQuestions';

export interface QuizTopicBreakdown {
  topic: QuizTopic;
  label: string;
  correct: number;
  total: number;
  percentage: number;
}

export interface QuizEvaluationSummary {
  totalQuestions: number;
  answeredCount: number;
  correctCount: number;
  scorePercent: number;
  masteryTitle: string;
  masteryFeedback: string;
  breakdown: QuizTopicBreakdown[];
}

const TOPIC_LABELS: Record<QuizTopic, string> = {
  periodic: 'Tabel Periodik & Atom',
  bonding: 'Ikatan Kimia 3D',
  lab: 'Praktikum Laboratorium',
};

export function evaluateQuizResults(
  questions: QuizQuestion[],
  answers: Record<string, number>
): QuizEvaluationSummary {
  const totalQuestions = questions.length;
  let answeredCount = 0;
  let correctCount = 0;

  const topicStats: Record<QuizTopic, { correct: number; total: number }> = {
    periodic: { correct: 0, total: 0 },
    bonding: { correct: 0, total: 0 },
    lab: { correct: 0, total: 0 },
  };

  for (const q of questions) {
    topicStats[q.topic].total += 1;
    const chosen = answers[q.id];
    if (chosen !== undefined) {
      answeredCount += 1;
      if (chosen === q.correctIndex) {
        correctCount += 1;
        topicStats[q.topic].correct += 1;
      }
    }
  }

  const scorePercent =
    totalQuestions === 0 ? 0 : Math.round((correctCount / totalQuestions) * 100);

  let masteryTitle = 'Perlu Penguatan Konsep';
  let masteryFeedback =
    'Manfaatkan simulasi orbit 3D dan laboratorium virtual untuk menguji kembali konsep dasar unsur dan reaksi.';

  if (scorePercent >= 85) {
    masteryTitle = 'Penguasaan Sangat Baik';
    masteryFeedback =
      'Pemahaman Anda mengenai struktur atom, ikatan kimia, serta gejala reaksi laboratorium sudah sangat matang.';
  } else if (scorePercent >= 65) {
    masteryTitle = 'Penguasaan Cukup Baik';
    masteryFeedback =
      'Sebagian besar konsep sudah dikuasai. Tinjau kembali pembahasan pada soal yang masih keliru.';
  }

  const breakdown: QuizTopicBreakdown[] = (Object.keys(topicStats) as QuizTopic[])
    .filter((t) => topicStats[t].total > 0)
    .map((topic) => {
      const { correct, total } = topicStats[topic];
      return {
        topic,
        label: TOPIC_LABELS[topic],
        correct,
        total,
        percentage: Math.round((correct / total) * 100),
      };
    });

  return {
    totalQuestions,
    answeredCount,
    correctCount,
    scorePercent,
    masteryTitle,
    masteryFeedback,
    breakdown,
  };
}
