/**
 * 급수별 검정 문제지(필기 + 실기 과제 + 채점표 + 정답·해설) 를 인쇄용 HTML 로 내보낸다.
 * 민간자격 등록 신청 참고 첨부용.
 *
 *   node --no-warnings scripts/export-exam-papers.mts
 *   → docs/민간자격등록/문제지/AIAT-{3급,2급,1급,특급}-문제지.html
 *   (브라우저에서 열고 Ctrl+P → PDF 로 저장)
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const data = (f: string) => "file:///" + join(ROOT, "src/data", f).replace(/\\/g, "/");

const { GRADE_3_QUESTIONS } = await import(data("grade-3-questions.ts"));
const { GRADE_2_QUESTIONS } = await import(data("grade-2-questions.ts"));
const { GRADE_1_QUESTIONS } = await import(data("grade-1-questions.ts"));
const { GRADE_SPECIAL_QUESTIONS } = await import(data("grade-special-questions.ts"));
const p2 = await import(data("grade-2-practical.ts"));
const p1 = await import(data("grade-1-practical.ts"));
const ps = await import(data("grade-special-practical.ts"));

type Q = { content: string; options: string[]; correctAnswer: string; points: number; order: number; explanation: string };
type Rubric = { label: string; points: number; required?: boolean; levels: [string, string, string] };
const EXAM_COUNT = 40; // 1회 시험 출제 문항 수 (관리자 시험 설정 questionCount)

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const NUM = ["①", "②", "③", "④", "⑤"];

function writtenHtml(qs: Q[], note = "") {
  const list = [...qs].sort((a, b) => a.order - b.order);
  const items = list.map((q) => `
    <li class="q"><div class="qt"><b>${q.order}.</b> ${esc(q.content)} <span class="pt">(${q.points}점)</span></div>
      <ol class="opts">${q.options.map((o, i) => `<li><span>${NUM[i]}</span> ${esc(o)}</li>`).join("")}</ol></li>`).join("");
  const key = list.map((q) => `<tr><td>${q.order}</td><td>${NUM[+q.correctAnswer]}</td><td>${q.points}</td><td>${esc(q.explanation)}</td></tr>`).join("");
  return `
  <section class="page"><h2>필기 문제 은행 (객관식 ${list.length}문항)</h2>
    <p class="note">1회 시험은 이 은행에서 ${EXAM_COUNT}문항을 무작위로 뽑아 출제하고, 얻은 배점 ÷ 출제 문항 배점 합 × 100 으로 환산한다. 배점: 2점 = 지식·이해, 3점 = 적용·상황 판단.</p>${note}
    <ol class="qs">${items}</ol></section>
  <section class="page break"><h2>필기 정답 및 해설</h2>
    <table class="key"><thead><tr><th>번호</th><th>정답</th><th>배점</th><th>해설</th></tr></thead><tbody>${key}</tbody></table></section>`;
}

function rubricHtml(title: string, rubric: Rubric[], pass: number) {
  const half = (p: number) => Math.round(p / 2);
  const rows = rubric.map((r) => `<tr><td><b>${esc(r.label)}</b>${r.required ? " ●" : ""}</td><td>${r.points}</td><td>${esc(r.levels[2])}</td><td>${half(r.points)}점: ${esc(r.levels[1])}</td><td>${esc(r.levels[0])}</td></tr>`).join("");
  const total = rubric.reduce((s, r) => s + r.points, 0);
  return `<h3>${title} 채점표 (${total}점 만점 · ${pass}점 이상 합격 · ● 필수 항목이 「미충족」이면 불합격)</h3>
    <p>항목마다 3단계로 채점한다: 충족 = 배점 전부, 부분 = 배점의 절반(반올림), 미충족 = 0점.</p>
    <table><thead><tr><th style="width:22%">항목</th><th>배점</th><th>충족 (만점)</th><th>부분 (절반)</th><th>미충족 (0점)</th></tr></thead><tbody>${rows}</tbody></table>`;
}

const list = (items: { name?: string; title?: string; desc: string }[]) =>
  `<ul>${items.map((t) => `<li><b>${esc(t.name ?? t.title ?? "")}</b> — ${esc(t.desc)}</li>`).join("")}</ul>`;

const practical2 = `
  <section class="page break"><h2>실기 과제 — AI 랜딩페이지 제작·배포</h2>
    <p>응시 시작 시 아래 주제 1개와 와이어프레임 1개가 <b>무작위로 배정</b>된다. 배정된 주제·레이아웃에 맞춰 AI를 활용해 랜딩페이지를 제작·배포하고, 배포 주소와 AI 사용 내역(대화 공유 링크)을 제출한다.</p>
    <h3>주제 (5종)</h3>${list(p2.PRACTICAL_THEMES)}
    <h3>와이어프레임 (5종)</h3>
    <table><thead><tr><th>코드</th><th>이름</th><th>섹션 순서</th></tr></thead><tbody>
    ${p2.DEFAULT_WIREFRAMES.map((w: any) => `<tr><td>${w.code}</td><td>${esc(w.name)}</td><td>${esc(w.desc)}</td></tr>`).join("")}</tbody></table>
    ${rubricHtml("2급 실기", p2.PRACTICAL_RUBRIC, p2.PRACTICAL_PASSING_SCORE)}</section>`;

const practical1 = `
  <section class="page break"><h2>실기 과제 — AI 웹 앱 제작·배포</h2>
    <p>아래 주제 중 1개를 선택해 AI를 활용하여 회원 인증·서버 데이터·다중 사용자 기능을 갖춘 웹 애플리케이션을 제작·배포하고, 배포 URL·소스코드 위치·테스트 계정·AI 사용 내역을 제출한다.</p>
    <h3>주제 (5종)</h3>${list(p1.APP_THEMES)}
    ${rubricHtml("1급 실기", p1.APP_RUBRIC, p1.APP_PASSING_SCORE)}</section>`;

const practicalS = `
  <section class="page break"><h2>실기 과제 — AI 제품 전주기 챌린지</h2>
    <p>자유 주제 또는 아래 문제 풀 중 1개를 선택해 시장조사부터 홍보 반응까지 제품의 전 주기를 수행하고, 단계별 산출물과 배포 URL을 제출한다.</p>
    <h3>문제 풀 (선택용 5종)</h3>${list(ps.CHALLENGE_PROBLEMS)}
    <h3>제출 단계</h3><ol>${ps.LIFECYCLE_STAGES.map((s: any) => `<li><b>${esc(s.label.replace(/^\d+\.\s*/, ""))}</b> — ${esc(s.placeholder)}</li>`).join("")}<li><b>배포</b> — 접속 가능한 URL</li></ol>
    ${rubricHtml("특급 실기", ps.CHALLENGE_RUBRIC, ps.CHALLENGE_PASSING_SCORE)}</section>`;

const GRADES = [
  { label: "3급", name: "AI 기초 활용", method: `필기 객관식 ${EXAM_COUNT}문항 무작위 출제 (100점 환산) · 합격 70점 이상`, body: writtenHtml(GRADE_3_QUESTIONS) },
  { label: "2급", name: "AI 활용 심화 — 랜딩페이지 제작", method: `필기 ${EXAM_COUNT}문항 (70점↑) + 실기 랜딩페이지 제작 (60점↑)`, body: writtenHtml(GRADE_2_QUESTIONS) + practical2 },
  { label: "1급", name: "AI 풀스택 — 앱 제작·배포", method: `필기 ${EXAM_COUNT}문항 (70점↑) + 실기 웹 앱 제작·배포 (60점↑)`, body: writtenHtml(GRADE_1_QUESTIONS) + practical1 },
  {
    label: "특급", name: "AI 제품 전주기 — 문제해결", method: "실기 제품 전주기 챌린지 (60점↑) · 필기는 학습용 참고 문항",
    body: practicalS + writtenHtml(GRADE_SPECIAL_QUESTIONS, `<p class="note">※ 특급 합격 여부는 실기로만 판정하며, 아래 필기 문항은 응시 준비용 학습 문항이다.</p>`),
  },
];

const CSS = `
  @page { size: A4; margin: 16mm 14mm; }
  * { box-sizing: border-box; }
  body { font-family: "Pretendard", "Malgun Gothic", sans-serif; color: #1f2937; font-size: 10.5pt; line-height: 1.55; margin: 0 auto; max-width: 820px; padding: 24px 16px; background: #fff; }
  .cover { border: 2px solid #6d28d9; border-radius: 16px; padding: 28px; margin-bottom: 24px; }
  .cover h1 { margin: 0 0 6px; font-size: 22pt; color: #4c1d95; }
  .cover .sub { font-size: 13pt; font-weight: 600; }
  .cover dl { display: grid; grid-template-columns: 7em 1fr; gap: 4px 12px; margin: 16px 0 0; }
  .cover dt { color: #6b7280; } .cover dd { margin: 0; }
  h2 { font-size: 14pt; color: #4c1d95; border-bottom: 2px solid #e9d5ff; padding-bottom: 4px; }
  h3 { font-size: 11.5pt; margin: 18px 0 6px; }
  .qs { list-style: none; padding: 0; } .q { margin: 0 0 12px; break-inside: avoid; } .qt { white-space: pre-wrap; }
  .pt { color: #6b7280; font-size: 9pt; }
  .opts { list-style: none; padding-left: 1.4em; margin: 4px 0 0; }
  .opts li span { display: inline-block; width: 1.4em; }
  table { width: 100%; border-collapse: collapse; margin: 6px 0 12px; font-size: 9.5pt; }
  th, td { border: 1px solid #d1d5db; padding: 5px 7px; text-align: left; vertical-align: top; }
  th { background: #f5f3ff; } .key td:nth-child(-n+3) { text-align: center; white-space: nowrap; }
  .note { color: #92400e; background: #fffbeb; padding: 8px 10px; border-radius: 10px; }
  .break { break-before: page; }
  footer { margin-top: 24px; color: #9ca3af; font-size: 8.5pt; text-align: center; }
  @media print { body { padding: 0; max-width: none; } }`;

const outDir = join(ROOT, "docs/민간자격등록/문제지");
mkdirSync(outDir, { recursive: true });
for (const g of GRADES) {
  const html = `<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>AIAT ${g.label} 검정 문제지</title><style>${CSS}</style></head><body>
<div class="cover"><h1>AI 활용능력인증 (AIAT) ${g.label}</h1><div class="sub">${esc(g.name)}</div>
<dl><dt>검정 방법</dt><dd>${esc(g.method)}</dd><dt>시행 방식</dt><dd>온라인 CBT · 결과물 온라인 제출</dd><dt>관리기관</dt><dd>[기관명]</dd><dt>용도</dt><dd>민간자격 등록 신청 참고 자료 (대외비)</dd></dl></div>
${g.body}
<footer>AI 활용능력인증(AIAT) ${g.label} · 이 자격은 국가공인 자격이 아닙니다.</footer></body></html>`;
  const file = join(outDir, `AIAT-${g.label}-문제지.html`);
  writeFileSync(file, html);
  console.log("✓", file);
}
