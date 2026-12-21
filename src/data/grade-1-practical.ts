import type { LeveledRubricItem } from "@/lib/rubric";

/**
 * 1급 실기(AI 앱 제작·배포) 시험용 데이터.
 * - 응시자가 주제를 선택해 앱을 직접 제작·배포하고, 배포 URL과 정보를 제출.
 * - 관리자가 채점표(체크리스트)에 따라 100점 만점으로 채점한다.
 */

export interface AppTheme {
  id: string;
  name: string;
  desc: string;
}

export const APP_THEMES: AppTheme[] = [
  { id: "game", name: "게임", desc: "점수·랭킹이 있는 웹 게임 (배경음/버튼음, 이미지 활용)" },
  { id: "community", name: "아파트·동호회 커뮤니티 앱", desc: "공지·게시판·댓글 중심 커뮤니티" },
  { id: "chat", name: "가족·친구 채팅 앱", desc: "실시간 메시지 공유 채팅" },
  { id: "food", name: "맛집 공유 앱", desc: "맛집 등록·후기·평점 공유" },
  { id: "challenge", name: "습관·운동 챌린지 앱", desc: "인증·기록·점수·랭킹으로 함께 도전" },
];

export type RubricItem = LeveledRubricItem;

/**
 * 1급 실기 채점표 (총 100점, 60점 이상 합격, 필수 항목이 "미충족"이면 불합격)
 * 항목마다 미충족(0) / 부분(배점 절반) / 충족(만점) 3단계. 채점자는 서로 다른 계정 2개로 직접 시험한다.
 */
export const APP_RUBRIC: RubricItem[] = [
  {
    id: "deploy", label: "실제 배포 (접속 가능한 URL)", points: 20, required: true,
    levels: [
      "URL이 열리지 않거나 첫 화면부터 오류가 난다",
      "열리지만 일부 화면 이동이나 새로고침에서 오류(404·흰 화면)가 난다",
      "모든 화면이 열리고 새로고침·주소 직접 입력에도 정상 동작한다",
    ],
  },
  {
    id: "auth", label: "회원가입 / 로그인 (서버 인증)", points: 15,
    levels: [
      "로그인이 없거나 화면에서만 흉내 낸다(비밀번호 검사 없음, 새로고침하면 풀림)",
      "서버 인증은 되지만 로그아웃·오류 안내·비로그인 접근 차단 중 하나가 빠졌다",
      "서버 인증으로 가입·로그인·로그아웃이 되고, 로그인하지 않으면 쓰기 기능이 막힌다",
    ],
  },
  {
    id: "data", label: "글쓰기 등 데이터 작성·조회 (서버 저장)", points: 15, required: true,
    levels: [
      "새로고침하거나 다른 기기에서 보면 데이터가 사라진다(서버 저장 없음)",
      "서버에 저장·조회되지만 수정·삭제가 안 되거나, 남의 글을 고칠 수 있다",
      "작성·조회·수정·삭제가 되고, 자기 글만 수정·삭제할 수 있다",
    ],
  },
  {
    id: "interaction", label: "댓글 등 사용자 상호작용", points: 15,
    levels: [
      "다른 사용자 글에 반응할 방법이 없다",
      "댓글·좋아요 등은 있지만 다른 계정에서 바로 보이지 않거나 개수가 틀린다",
      "두 계정으로 시험했을 때 서로의 댓글·반응이 저장되고 맞게 보인다",
    ],
  },
  {
    id: "multiscore", label: "다중 사용자 + 점수 카운트·순위 비교 (서버)", points: 20,
    levels: [
      "점수가 없거나 내 브라우저에만 저장된다",
      "점수가 서버에 저장되지만 순위가 틀리거나, 남의 점수를 바꿀 수 있다",
      "두 계정 이상의 점수가 서버에 쌓이고 순위가 맞게 정렬되며, 자기 점수만 기록할 수 있다",
    ],
  },
  {
    id: "aiimage", label: "AI 이미지 생성·활용", points: 10,
    levels: [
      "AI로 만든 이미지가 없다",
      "AI 이미지가 1~2장뿐이거나 앱 내용과 어울리지 않는다",
      "AI 이미지가 주요 화면 3곳 이상에 내용에 맞게 쓰였고 AI 사용 내역으로 확인된다",
    ],
  },
  {
    id: "sound", label: "사운드(배경음/버튼음)·완성도", points: 5,
    levels: [
      "소리가 없다",
      "소리는 있지만 켜고 끌 수 없거나 자동 재생으로 거슬린다",
      "배경음·버튼음이 있고 사용자가 켜고 끌 수 있다",
    ],
  },
];

export const APP_RUBRIC_TOTAL = APP_RUBRIC.reduce((s, r) => s + r.points, 0); // 100
export const APP_PASSING_SCORE = 60;

export function getAppThemeById(id: string): AppTheme | undefined {
  return APP_THEMES.find((t) => t.id === id);
}
