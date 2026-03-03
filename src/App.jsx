import { useMemo, useState } from 'react';
import data from './data/verbs.generated.json';
import './App.css';

const STORAGE_KEY = 'irregular_verbs_stats_v1';

function normalizeText(value) {
  return (value || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9 ]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function levenshteinDistance(a, b) {
  const m = a.length;
  const n = b.length;
  const dp = Array.from({ length: m + 1 }, () => Array(n + 1).fill(0));

  for (let i = 0; i <= m; i += 1) dp[i][0] = i;
  for (let j = 0; j <= n; j += 1) dp[0][j] = j;

  for (let i = 1; i <= m; i += 1) {
    for (let j = 1; j <= n; j += 1) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + cost);
    }
  }

  return dp[m][n];
}

function frenchAnswerMatches(input, expectedOptions) {
  const normalizedInput = normalizeText(input);
  if (!normalizedInput) return false;

  return expectedOptions.some((candidate) => {
    const normalizedCandidate = normalizeText(candidate);
    if (!normalizedCandidate) return false;
    if (normalizedInput === normalizedCandidate) return true;

    const distance = levenshteinDistance(normalizedInput, normalizedCandidate);
    const threshold = Math.max(1, Math.floor(normalizedCandidate.length * 0.25));
    return distance <= threshold;
  });
}

function parseAlternatives(value) {
  return value
    .split('/')
    .map((part) => normalizeText(part))
    .filter(Boolean);
}

function englishAnswerMatches(input, expected) {
  const choices = parseAlternatives(expected);
  const normalizedInput = normalizeText(input);
  return choices.includes(normalizedInput);
}

function loadStats() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function saveStats(stats) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(stats));
}

function randomWeighted(items, getWeight) {
  const total = items.reduce((sum, item) => sum + getWeight(item), 0);
  let target = Math.random() * total;

  for (const item of items) {
    target -= getWeight(item);
    if (target <= 0) return item;
  }

  return items[items.length - 1];
}

function getWeight(verb, stats) {
  const key = verb.id;
  const verbStats = stats[key] || { correct: 0, wrong: 0 };
  const base = 1;
  const penaltyBoost = verbStats.wrong * 2.4;
  const masteryDiscount = Math.min(verbStats.correct * 0.3, 1.5);
  return Math.max(0.4, base + penaltyBoost - masteryDiscount);
}

function buildNextQuestion(stats, lastQuestion) {
  const verb = randomWeighted(data.verbs, (item) => getWeight(item, stats));
  const direction = Math.random() < 0.75 ? 'fr_to_en' : 'en_to_fr';

  if (lastQuestion && data.verbs.length > 1 && lastQuestion.verb.id === verb.id && lastQuestion.direction === direction) {
    return buildNextQuestion(stats, null);
  }

  return { verb, direction };
}

function App() {
  const [stats, setStats] = useState(() => loadStats());
  const [question, setQuestion] = useState(() => buildNextQuestion(loadStats(), null));
  const [answer, setAnswer] = useState({ base: '', past: '', participle: '', french: '' });
  const [feedback, setFeedback] = useState(null);

  const totalStats = useMemo(() => {
    const all = Object.values(stats);
    const correct = all.reduce((sum, s) => sum + (s.correct || 0), 0);
    const wrong = all.reduce((sum, s) => sum + (s.wrong || 0), 0);
    return { correct, wrong };
  }, [stats]);

  const isFrenchToEnglish = question.direction === 'fr_to_en';

  function setAnswerField(field, value) {
    setAnswer((prev) => ({ ...prev, [field]: value }));
  }

  function clearAnswer(nextDirection) {
    setAnswer({
      base: '',
      past: '',
      participle: '',
      french: '',
    });
    if (nextDirection === 'fr_to_en') {
      setAnswer((prev) => ({ ...prev, french: '' }));
    }
  }

  function updateStat(verbId, isCorrect) {
    const nextStats = {
      ...stats,
      [verbId]: {
        correct: (stats[verbId]?.correct || 0) + (isCorrect ? 1 : 0),
        wrong: (stats[verbId]?.wrong || 0) + (isCorrect ? 0 : 1),
      },
    };

    setStats(nextStats);
    saveStats(nextStats);
    return nextStats;
  }

  function onNext() {
    const { verb } = question;
    let isCorrect = false;

    if (isFrenchToEnglish) {
      isCorrect =
        englishAnswerMatches(answer.base, verb.base) &&
        englishAnswerMatches(answer.past, verb.past) &&
        englishAnswerMatches(answer.participle, verb.participle);
    } else {
      isCorrect = frenchAnswerMatches(answer.french, verb.french);
    }

    const nextStats = updateStat(verb.id, isCorrect);
    setFeedback({
      isCorrect,
      expectedEn: `${verb.base} / ${verb.past} / ${verb.participle}`,
      expectedFr: verb.french.join(', '),
    });

    const nextQuestion = buildNextQuestion(nextStats, question);
    setQuestion(nextQuestion);
    clearAnswer(nextQuestion.direction);
  }

  function resetStats() {
    localStorage.removeItem(STORAGE_KEY);
    setStats({});
    setFeedback(null);
  }

  return (
    <main className="app">
      <header className="header">
        <h1>Irregular Verbs Trainer</h1>
        <p>{data.verbCount} verbes detectes dans docs/</p>
      </header>

      <section className="card">
        {isFrenchToEnglish ? (
          <>
            <p className="prompt">Donne les 3 formes anglaises pour :</p>
            <h2>{question.verb.french.join(' / ')}</h2>
            <div className="row three-cols">
              <input
                placeholder="Base verbale"
                value={answer.base}
                onChange={(e) => setAnswerField('base', e.target.value)}
              />
              <input
                placeholder="Prétérit"
                value={answer.past}
                onChange={(e) => setAnswerField('past', e.target.value)}
              />
              <input
                placeholder="Participe passé"
                value={answer.participle}
                onChange={(e) => setAnswerField('participle', e.target.value)}
              />
            </div>
          </>
        ) : (
          <>
            <p className="prompt">Donne la traduction française de :</p>
            <h2>
              {question.verb.base} / {question.verb.past} / {question.verb.participle}
            </h2>
            <div className="row">
              <input
                placeholder="Traduction française"
                value={answer.french}
                onChange={(e) => setAnswerField('french', e.target.value)}
              />
            </div>
          </>
        )}

        <button className="next" onClick={onNext}>
          Suivant
        </button>

        {feedback && (
          <p className={`feedback ${feedback.isCorrect ? 'ok' : 'ko'}`}>
            {feedback.isCorrect ? 'Correct' : 'Incorrect'} - EN: {feedback.expectedEn} - FR: {feedback.expectedFr}
          </p>
        )}
      </section>

      <footer className="footer">
        <small>
          Bonnes reponses: {totalStats.correct} | Mauvaises reponses: {totalStats.wrong}
        </small>
        <button className="reset" onClick={resetStats} title="Remettre les statistiques à zéro">
          reset
        </button>
      </footer>
    </main>
  );
}

export default App;
