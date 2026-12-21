import { levelScore, type LeveledRubricItem } from "@/lib/rubric";

/**
 * 응시자용 채점표 안내. 항목별 배점과 「만점 기준」을 보여 주고,
 * 단계별(미충족·부분·충족) 기준은 항목을 눌러 펼쳐 본다.
 */
export function RubricGuide({
  rubric,
  passingScore,
  className = "",
}: {
  rubric: LeveledRubricItem[];
  passingScore: number;
  className?: string;
}) {
  const required = rubric.filter((r) => r.required).map((r) => r.label.split(" (")[0]);
  return (
    <div className={`bg-white border border-border rounded-2xl p-5 ${className}`}>
      <h3 className="font-bold mb-1">채점표 (100점, {passingScore}점 이상 합격)</h3>
      <p className="text-xs text-muted-foreground mb-3">
        항목마다 미충족 0점 · 부분 배점의 절반 · 충족 만점으로 채점합니다. 항목을 누르면 단계별 기준이 보입니다.
      </p>
      <div className="divide-y divide-border">
        {rubric.map((r) => (
          <details key={r.id} className="group py-2">
            <summary className="flex cursor-pointer list-none items-start justify-between gap-3 text-sm">
              <span>
                <span className="mr-1 inline-block text-muted-foreground transition-transform group-open:rotate-90">›</span>
                {r.label}
                {r.required && <span className="text-red-500"> (필수)</span>}
              </span>
              <span className="shrink-0 font-medium text-muted-foreground">{r.points}점</span>
            </summary>
            <ul className="mt-2 space-y-1 pl-4 text-xs leading-relaxed">
              <li><span className="font-bold text-green-700">충족 {r.points}점</span> — {r.levels[2]}</li>
              <li><span className="font-bold text-amber-700">부분 {levelScore(r.points, 1)}점</span> — {r.levels[1]}</li>
              <li><span className="font-bold text-red-700">미충족 0점</span> — {r.levels[0]}</li>
            </ul>
          </details>
        ))}
      </div>
      {required.length > 0 && (
        <p className="text-xs text-muted-foreground mt-3">
          * 필수 항목({required.join("·")})이 「미충족」이면 총점과 관계없이 불합격입니다.
        </p>
      )}
    </div>
  );
}
