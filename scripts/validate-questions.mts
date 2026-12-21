/**
 * 필기 문제 은행 품질 검사.
 *
 *   node --no-warnings scripts/validate-questions.mts            # 4개 급 전체 + 급간 중복
 *   node --no-warnings scripts/validate-questions.mts 3          # 3급만 (3 | 2 | 1 | special)
 *
 * 실패 항목이 하나라도 있으면 exit code 1.
 * 검사 기준 (민간자격 검정 문항의 "찍어서 맞히기" 단서 제거가 목적):
 *  - 급당 문항 수 >= MIN_COUNT
 *  - 보기 4개, 중복 없음, correctAnswer 는 "0"~"3"
 *  - 정답 위치 분포: 각 위치 20~30%, 같은 위치 3연속 금지
 *  - "가장 긴 보기 = 정답" 비율 <= 35% (무작위 기대값 25%)
 *  - "가장 짧은 보기 = 정답" 비율 <= 35%
 *  - 정답 길이 / 오답 평균 길이 의 평균 0.85~1.15
 *  - 극단어(무조건·절대·전혀·무한·항상·반드시·모든) 가 든 보기: 급당 문항의 8% 이하
 *  - 배점 2 또는 3, order 1..N 연속, 해설 30자 이상
 *  - 같은 급 안/급 사이 문제 지문 유사도(2-gram Jaccard) < 0.5
 */
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const data = (f: string) => "file:///" + join(ROOT, "src/data", f).replace(/\\/g, "/");

const MIN_COUNT = 100;
const GRADES: Record<string, { file: string; exp: string; label: string }> = {
  "3": { file: "grade-3-questions.ts", exp: "GRADE_3_QUESTIONS", label: "3급" },
  "2": { file: "grade-2-questions.ts", exp: "GRADE_2_QUESTIONS", label: "2급" },
  "1": { file: "grade-1-questions.ts", exp: "GRADE_1_QUESTIONS", label: "1급" },
  special: { file: "grade-special-questions.ts", exp: "GRADE_SPECIAL_QUESTIONS", label: "특급" },
};

type Q = { type: string; content: string; options: string[]; correctAnswer: string; points: number; order: number; explanation: string };

const EXTREME = /무조건|절대|전혀|무한|항상|반드시|모든|아무\s?것도|오직/;
const len = (s: string) => [...s.replace(/\s+/g, "")].length;
const norm = (s: string) => s.replace(/[\s.,?!()'"“”‘’·「」\-:]/g, "");
function bigrams(s: string) {
  const t = [...norm(s)];
  const set = new Set<string>();
  for (let i = 0; i < t.length - 1; i++) set.add(t[i] + t[i + 1]);
  return set;
}
function jaccard(a: Set<string>, b: Set<string>) {
  let inter = 0;
  for (const x of a) if (b.has(x)) inter++;
  return inter / (a.size + b.size - inter || 1);
}

const arg = process.argv[2];
const keys = arg ? [arg] : Object.keys(GRADES);
let failed = false;
const all: { label: string; qs: Q[] }[] = [];

for (const k of keys) {
  const g = GRADES[k];
  if (!g) { console.error(`알 수 없는 급: ${k}`); process.exit(2); }
  const mod = await import(data(g.file) + `?t=${Date.now()}`);
  const qs: Q[] = mod[g.exp];
  all.push({ label: g.label, qs });
  const errs: string[] = [];
  const warn: string[] = [];
  const n = qs.length;
  if (n < MIN_COUNT) errs.push(`문항 수 ${n} < ${MIN_COUNT}`);

  const pos = [0, 0, 0, 0];
  let longest = 0, shortest = 0, ratioSum = 0, extreme = 0, run = 1;
  qs.forEach((q, i) => {
    const tag = `#${i + 1}`;
    if (q.type !== "MULTIPLE_CHOICE") errs.push(`${tag} type`);
    if (!Array.isArray(q.options) || q.options.length !== 4) { errs.push(`${tag} 보기 4개 아님`); return; }
    if (new Set(q.options.map(norm)).size !== 4) errs.push(`${tag} 보기 중복`);
    const a = Number(q.correctAnswer);
    if (!/^[0-3]$/.test(q.correctAnswer)) { errs.push(`${tag} correctAnswer "${q.correctAnswer}"`); return; }
    pos[a]++;
    if (i > 0 && qs[i - 1].correctAnswer === q.correctAnswer) { run++; if (run >= 3) errs.push(`${tag} 정답 위치 ${a + 1}번 ${run}연속`); } else run = 1;
    if (q.points !== 2 && q.points !== 3) errs.push(`${tag} 배점 ${q.points}`);
    if (q.order !== i + 1) errs.push(`${tag} order ${q.order}`);
    if (!q.explanation || len(q.explanation) < 30) errs.push(`${tag} 해설 부족`);
    const L = q.options.map(len);
    const max = Math.max(...L), min = Math.min(...L);
    if (L[a] === max && L.filter((x) => x === max).length === 1) longest++;
    if (L[a] === min && L.filter((x) => x === min).length === 1) shortest++;
    const others = L.filter((_, j) => j !== a);
    ratioSum += L[a] / (others.reduce((s, x) => s + x, 0) / 3);
    if (q.options.some((o) => EXTREME.test(o))) extreme++;
  });

  const pct = (x: number) => Math.round((x / n) * 100);
  pos.forEach((c, i) => { if (pct(c) < 20 || pct(c) > 30) errs.push(`정답 ${i + 1}번 비율 ${pct(c)}% (20~30% 필요)`); });
  if (pct(longest) > 35) errs.push(`가장 긴 보기=정답 ${longest}/${n} (${pct(longest)}%) > 35%`);
  if (pct(shortest) > 35) errs.push(`가장 짧은 보기=정답 ${shortest}/${n} (${pct(shortest)}%) > 35%`);
  const ratio = ratioSum / n;
  if (ratio < 0.85 || ratio > 1.15) errs.push(`정답/오답 길이비 평균 ${ratio.toFixed(2)} (0.85~1.15 필요)`);
  if (pct(extreme) > 8) errs.push(`극단어 든 문항 ${extreme}/${n} (${pct(extreme)}%) > 8%`);

  // 같은 급 안 중복
  const bg = qs.map((q) => bigrams(q.content));
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
    const s = jaccard(bg[i], bg[j]);
    if (s >= 0.5) errs.push(`#${i + 1} ↔ #${j + 1} 지문 유사 ${s.toFixed(2)}`);
  }
  const p2 = qs.filter((q) => q.points === 2).length;
  console.log(`\n[${g.label}] ${n}문항 | 정답위치 ${pos.join("/")} | 최장=정답 ${pct(longest)}% | 최단=정답 ${pct(shortest)}% | 길이비 ${ratio.toFixed(2)} | 극단어 ${pct(extreme)}% | 2점 ${p2}·3점 ${n - p2}`);
  warn.forEach((w) => console.log("  ⚠ " + w));
  if (errs.length) { failed = true; errs.forEach((e) => console.log("  ✗ " + e)); } else console.log("  ✓ 통과");
}

// 급 사이 중복
if (all.length > 1) {
  const errs: string[] = [];
  for (let x = 0; x < all.length; x++) for (let y = x + 1; y < all.length; y++) {
    const A = all[x], B = all[y];
    const ba = A.qs.map((q) => bigrams(q.content)), bb = B.qs.map((q) => bigrams(q.content));
    ba.forEach((a, i) => bb.forEach((b, j) => {
      const s = jaccard(a, b);
      if (s >= 0.5) errs.push(`${A.label} #${i + 1} ↔ ${B.label} #${j + 1} 유사 ${s.toFixed(2)}`);
    }));
  }
  console.log(`\n[급간 중복]`);
  if (errs.length) { failed = true; errs.forEach((e) => console.log("  ✗ " + e)); } else console.log("  ✓ 통과");
}
process.exit(failed ? 1 : 0);
