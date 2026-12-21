import type { LeveledRubricItem } from "@/lib/rubric";

/**
 * 2급 실기(AI 랜딩페이지 제작) 시험용 데이터.
 * - 주제 5종 / 와이어프레임 5종(A~E) 중 응시 시작 시 랜덤 1개씩 배정.
 * - 와이어프레임은 "그레이아웃(회색 블록 레이아웃)"으로 보여주는 시각 가이드이며,
 *   응시자는 이 레이아웃과 배정 주제에 맞춰 결과물을 직접 제작/배포해 제출한다.
 * - 와이어프레임은 관리자 페이지에서 등록/수정할 수 있고, DB(wireframes)가 비어 있으면
 *   아래 DEFAULT_WIREFRAMES(A~E)를 사용한다.
 */

export interface PracticalTheme {
  id: string;
  name: string;
  desc: string;
}

// 그레이아웃 블록 종류
export type WireframeBlockType =
  | "hero"
  | "band"
  | "icons"
  | "products"
  | "text"
  | "image"
  | "footer";

export interface WireframeBlock {
  type: WireframeBlockType;
  label?: string;
}

export interface PracticalWireframe {
  id: string;
  code: string; // A~E
  name: string;
  desc: string;
  blocks: WireframeBlock[];
}

export const WIREFRAME_BLOCK_LABELS: Record<WireframeBlockType, string> = {
  hero: "히어로 (대표 이미지/카피)",
  band: "띠배너 (가로 강조)",
  icons: "아이콘 6 (핵심 혜택)",
  products: "상품 4 (제품 카드)",
  text: "텍스트/설명",
  image: "이미지",
  footer: "푸터",
};

export const WIREFRAME_BLOCK_OPTIONS: { value: WireframeBlockType; label: string }[] = [
  { value: "hero", label: "히어로" },
  { value: "band", label: "띠배너" },
  { value: "icons", label: "아이콘 6" },
  { value: "products", label: "상품 4" },
  { value: "text", label: "텍스트/설명" },
  { value: "image", label: "이미지" },
  { value: "footer", label: "푸터" },
];

export const PRACTICAL_THEMES: PracticalTheme[] = [
  { id: "watch", name: "시계", desc: "손목시계/벽시계 등 시계 브랜드 랜딩페이지" },
  { id: "wallet", name: "지갑", desc: "가죽/패션 지갑 브랜드 랜딩페이지" },
  { id: "anchovy", name: "멸치 판매", desc: "산지직송 멸치/건어물 판매 랜딩페이지" },
  { id: "ebike", name: "전동자전거", desc: "전동자전거 제품 소개 랜딩페이지" },
  { id: "necklace", name: "목걸이", desc: "주얼리/목걸이 브랜드 랜딩페이지" },
];

// 기본 와이어프레임 5종 (A~E). 관리자가 비워두면 이 값을 사용.
export const DEFAULT_WIREFRAMES: PracticalWireframe[] = [
  {
    id: "wf-a",
    code: "A",
    name: "클래식형",
    desc: "히어로 → 띠배너 → 아이콘 6 → 상품 4 → 푸터",
    blocks: [{ type: "hero" }, { type: "band" }, { type: "icons" }, { type: "products" }, { type: "footer" }],
  },
  {
    id: "wf-b",
    code: "B",
    name: "상품 우선형",
    desc: "히어로 → 상품 4 → 아이콘 6 → 띠배너 → 푸터",
    blocks: [{ type: "hero" }, { type: "products" }, { type: "icons" }, { type: "band" }, { type: "footer" }],
  },
  {
    id: "wf-c",
    code: "C",
    name: "혜택 강조형",
    desc: "히어로 → 아이콘 6 → 띠배너 → 상품 4 → 푸터",
    blocks: [{ type: "hero" }, { type: "icons" }, { type: "band" }, { type: "products" }, { type: "footer" }],
  },
  {
    id: "wf-d",
    code: "D",
    name: "배너 상단형",
    desc: "띠배너 → 히어로 → 상품 4 → 아이콘 6 → 푸터",
    blocks: [{ type: "band" }, { type: "hero" }, { type: "products" }, { type: "icons" }, { type: "footer" }],
  },
  {
    id: "wf-e",
    code: "E",
    name: "갤러리형",
    desc: "히어로 → 상품 4 → 띠배너 → 아이콘 6 → 푸터",
    blocks: [{ type: "hero" }, { type: "products" }, { type: "band" }, { type: "icons" }, { type: "footer" }],
  },
];

// 응시자가 작성하는 AI 사용 내역(여러 개)
export interface AiUsage {
  content: string; // 어떤 작업에 어떻게 사용했는지
  link: string; // 대화 공유 링크
}

/** 실기 합격 점수(100점 만점) */
export const PRACTICAL_PASSING_SCORE = 60;

// 2급 실기(랜딩페이지) 채점표 (총 100점, 60점 이상 합격, 필수 항목이 "미충족"이면 불합격)
// 항목마다 미충족(0) / 부분(배점 절반) / 충족(만점) 3단계. 단계 기준은 levels 참고 (src/lib/rubric.ts).
export type PracticalRubricItem = LeveledRubricItem;

export const PRACTICAL_RUBRIC: PracticalRubricItem[] = [
  {
    id: "deploy", label: "배포·접속 동작 (실제 볼 수 있는 주소가 정상 작동)", points: 15, required: true,
    levels: [
      "주소가 열리지 않거나 빈 페이지·다른 페이지가 뜬다",
      "열리지만 깨진 이미지·죽은 링크 같은 눈에 띄는 오류가 1~2곳 있다",
      "PC·폰에서 모두 열리고 깨진 이미지·죽은 링크가 없다",
    ],
  },
  {
    id: "structure", label: "와이어프레임 구조 준수 (배정 레이아웃대로 섹션 구성)", points: 20,
    levels: [
      "배정 와이어프레임의 섹션이 절반 넘게 빠졌거나 전혀 다른 구성이다",
      "섹션 1~2개가 빠졌거나 순서·개수(아이콘 6, 상품 4 등)가 다르다",
      "배정 와이어프레임의 섹션·순서·개수를 모두 지켰다",
    ],
  },
  {
    id: "theme", label: "주제 적합성 (배정 주제에 맞는 콘텐츠·이미지)", points: 15,
    levels: [
      "문구·이미지가 배정 주제와 관계없다",
      "주제는 맞지만 자리표시 문구(Lorem ipsum 등)나 주제와 무관한 이미지가 섞여 있다",
      "모든 문구·이미지가 배정 주제에 맞는다",
    ],
  },
  {
    id: "design", label: "디자인 완성도·일관성 (색상·여백·정렬, 반응형)", points: 20,
    levels: [
      "폰 폭(390px)에서 가로 스크롤·요소 겹침이 생기거나, 섹션마다 색·글꼴이 제각각이다",
      "폰에서 깨지지는 않지만 여백·정렬이 어긋난 곳이 3곳 이상이거나 강조색이 3개를 넘는다",
      "PC·폰 모두 정렬·여백이 고르고 색·글꼴 규칙이 페이지 전체에서 일관된다",
    ],
  },
  {
    id: "copy", label: "카피·가독성 (문구 품질, 오탈자 없음)", points: 15,
    levels: [
      "오탈자가 4개 이상이거나, 첫 화면만 보고 무슨 제품인지 알 수 없다",
      "오탈자가 1~3개이거나, 헤드라인·CTA 중 하나가 모호하다",
      "오탈자가 없고, 헤드라인이 고객 혜택을 말하며 CTA가 할 행동을 분명히 알려 준다",
    ],
  },
  {
    id: "ai", label: "AI 활용 내역 충실도 (대화 내용·공유 링크)", points: 15,
    levels: [
      "AI 사용 내역이 없거나 공유 링크가 열리지 않는다",
      "내역은 있지만 1개 작업뿐이거나, 결과물과 어떻게 이어지는지 확인되지 않는다",
      "이미지·카피·코드 중 2개 이상 작업의 프롬프트와 수정 과정이 링크로 확인된다",
    ],
  },
];

export const PRACTICAL_RUBRIC_TOTAL = PRACTICAL_RUBRIC.reduce((s, r) => s + r.points, 0); // 100

export function getThemeById(id: string): PracticalTheme | undefined {
  return PRACTICAL_THEMES.find((t) => t.id === id);
}

export function getWireframeById(id: string): PracticalWireframe | undefined {
  return DEFAULT_WIREFRAMES.find((w) => w.id === id);
}
