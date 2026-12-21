/**
 * 실기 채점표 공통 규칙 (2급·1급·특급).
 *
 * 항목마다 3단계로 채점한다:
 *   0 = 미충족 → 0점
 *   1 = 부분 충족 → 배점의 절반(반올림)
 *   2 = 충족 → 배점 전부
 * 단계마다 "이러면 이 점수"인 기준 문장(levels)을 둬서 채점자 간 편차를 줄인다.
 *
 * 합격: 총점 >= 합격점(60) 이고, 필수 항목이 모두 "부분 충족" 이상.
 */

export type RubricLevel = 0 | 1 | 2;

export interface LeveledRubricItem {
  id: string;
  label: string;
  points: number;
  /** 필수 게이트 항목 (0단계면 총점과 무관하게 불합격) */
  required?: boolean;
  /** [0단계 기준, 1단계 기준, 2단계 기준] */
  levels: [string, string, string];
}

export const LEVEL_NAMES: Record<RubricLevel, string> = { 0: "미충족", 1: "부분", 2: "충족" };

/** 단계 → 점수 */
export function levelScore(points: number, level: RubricLevel): number {
  if (level === 2) return points;
  if (level === 1) return Math.round(points / 2);
  return 0;
}

/** 저장된 점수 → 단계 (예전 체크박스 채점값 0/만점 도 그대로 읽힌다) */
export function scoreToLevel(points: number, score: number | undefined): RubricLevel | undefined {
  if (score === undefined || score === null) return undefined;
  if (score >= points) return 2;
  if (score > 0) return 1;
  return 0;
}

export interface RubricResult {
  scores: Record<string, number>;
  total: number;
  requiredOk: boolean;
  passed: boolean;
  /** 아직 단계를 고르지 않은 항목 수 */
  missing: number;
}

export function computeRubric(
  rubric: LeveledRubricItem[],
  levels: Record<string, RubricLevel | undefined>,
  passingScore: number
): RubricResult {
  const scores: Record<string, number> = {};
  let total = 0;
  let missing = 0;
  for (const r of rubric) {
    const lv = levels[r.id];
    if (lv === undefined) missing++;
    const s = levelScore(r.points, lv ?? 0);
    scores[r.id] = s;
    total += s;
  }
  const requiredOk = rubric.filter((r) => r.required).every((r) => (levels[r.id] ?? 0) > 0);
  return { scores, total, requiredOk, passed: total >= passingScore && requiredOk, missing };
}

/** 저장된 scores 로 단계 초기값 만들기 */
export function levelsFromScores(
  rubric: LeveledRubricItem[],
  scores: Record<string, number> | null | undefined
): Record<string, RubricLevel | undefined> {
  const out: Record<string, RubricLevel | undefined> = {};
  for (const r of rubric) out[r.id] = scores ? scoreToLevel(r.points, scores[r.id]) : undefined;
  return out;
}
