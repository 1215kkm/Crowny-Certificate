"use client";

import {
  computeRubric,
  levelScore,
  LEVEL_NAMES,
  type LeveledRubricItem,
  type RubricLevel,
} from "@/lib/rubric";

// 단계별 색: 미충족=빨강, 부분=주황, 충족=초록 (고른 칸에만 색)
const LEVEL_STYLE: Record<RubricLevel, { on: string; badge: string }> = {
  0: { on: "border-red-400 bg-red-50 ring-1 ring-red-300", badge: "bg-red-100 text-red-700" },
  1: { on: "border-amber-400 bg-amber-50 ring-1 ring-amber-300", badge: "bg-amber-100 text-amber-700" },
  2: { on: "border-green-500 bg-green-50 ring-1 ring-green-300", badge: "bg-green-100 text-green-700" },
};

/** 채점 저장 단추 — 미채점 항목이 남으면 잠그고 이유를 옆에 적는다 */
export function GradeSaveButton({
  missing,
  saving,
  onSave,
}: {
  missing: number;
  saving: boolean;
  onSave: () => void;
}) {
  return (
    <div className="flex items-center justify-end gap-3 mt-3">
      {missing > 0 && <span className="text-xs text-muted-foreground">모든 항목의 단계를 골라야 저장할 수 있습니다 ({missing}개 남음)</span>}
      <button
        onClick={onSave}
        disabled={saving || missing > 0}
        className="bg-primary text-white px-5 py-2 rounded-lg text-sm font-medium hover:bg-primary-dark transition disabled:opacity-50 disabled:cursor-not-allowed"
      >
        {saving ? "저장 중..." : "채점 저장"}
      </button>
    </div>
  );
}

/**
 * 실기 채점표 — 항목마다 미충족 / 부분 / 충족 3단계 중 하나를 고른다.
 * 단추 안에 그 단계의 판정 기준 문장과 점수를 그대로 보여 줘서, 기준을 읽으면서 고르게 한다.
 */
export function RubricScorer({
  rubric,
  levels,
  passingScore,
  onChange,
}: {
  rubric: LeveledRubricItem[];
  levels: Record<string, RubricLevel | undefined>;
  passingScore: number;
  onChange: (itemId: string, level: RubricLevel) => void;
}) {
  const result = computeRubric(rubric, levels, passingScore);
  const failedRequired = rubric.filter((r) => r.required && levels[r.id] === 0);

  return (
    <div>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mb-3">
        <span className="font-bold text-sm">채점표</span>
        <span className="text-sm">
          합계 <strong className="text-primary text-base">{result.total}</strong> / 100점
        </span>
        <span className="text-xs text-muted-foreground">
          {passingScore}점 이상 + 필수 항목 「부분」 이상이면 합격
        </span>
        {result.missing > 0 ? (
          <span className="text-xs px-2 py-0.5 rounded bg-gray-100 text-gray-700">{result.missing}개 항목 미채점</span>
        ) : (
          <span className={`text-xs px-2 py-0.5 rounded font-medium ${result.passed ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"}`}>
            {result.passed ? "합격" : failedRequired.length > 0 ? `불합격 (필수: ${failedRequired.map((r) => r.label.split(" (")[0]).join(", ")})` : "불합격 (점수 부족)"}
          </span>
        )}
      </div>

      <div className="space-y-3">
        {rubric.map((item) => {
          const cur = levels[item.id];
          return (
            <div key={item.id} className="rounded-xl border border-border bg-white p-3">
              <div className="flex flex-wrap items-baseline justify-between gap-2 mb-2">
                <div className="text-sm font-medium">
                  {item.label}
                  {item.required && <span className="text-red-500 text-xs ml-1">*필수</span>}
                </div>
                <div className="text-xs text-muted-foreground">
                  배점 {item.points}점
                  {cur !== undefined && (
                    <span className={`ml-2 px-1.5 py-0.5 rounded font-medium ${LEVEL_STYLE[cur].badge}`}>
                      {levelScore(item.points, cur)}점
                    </span>
                  )}
                </div>
              </div>
              <div className="grid gap-2 sm:grid-cols-3">
                {([0, 1, 2] as RubricLevel[]).map((lv) => {
                  const on = cur === lv;
                  return (
                    <button
                      key={lv}
                      type="button"
                      onClick={() => onChange(item.id, lv)}
                      aria-pressed={on}
                      className={`flex flex-col justify-start text-left rounded-lg border p-2.5 text-xs leading-relaxed transition-colors ${
                        on ? LEVEL_STYLE[lv].on : "border-border hover:bg-muted/60"
                      }`}
                    >
                      <div className="flex w-full items-center justify-between mb-1">
                        <span className={`font-bold text-sm ${on ? "" : "text-muted-foreground"}`}>{LEVEL_NAMES[lv]}</span>
                        <span className="font-medium">{levelScore(item.points, lv)}점</span>
                      </div>
                      <span className="text-gray-700">{item.levels[lv]}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
