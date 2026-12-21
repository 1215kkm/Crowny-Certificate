import { NextResponse } from "next/server";
import { adminAuth, adminDb } from "@/lib/firebase-admin";
import { GRADE_3_QUESTIONS } from "@/data/grade-3-questions";
import { GRADE_2_QUESTIONS } from "@/data/grade-2-questions";
import { GRADE_1_QUESTIONS } from "@/data/grade-1-questions";
import { GRADE_SPECIAL_QUESTIONS } from "@/data/grade-special-questions";

/**
 * 시험 문제 시드 API
 * POST /api/admin/seed-questions
 * Body: { examId: string, grade?: 1 | 2 | 3 | "special", replace?: boolean }  (grade 미지정 시 3)
 *
 * 관리자 인증 필요. 지정된 시험의 questions 서브컬렉션에 문제를 일괄 등록합니다.
 * replace: true 이면 기존 문항을 exams/{id}/questionArchive 로 옮겨 보관한 뒤 새 문제은행으로 교체합니다.
 * (기존 응시 기록이 참조하던 문항을 잃지 않도록 삭제 대신 보관)
 */
export async function POST(request: Request) {
  try {
    // 인증 확인
    const authHeader = request.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return NextResponse.json(
        { error: "인증이 필요합니다." },
        { status: 401 }
      );
    }

    const token = authHeader.split("Bearer ")[1];
    const decodedToken = await adminAuth.verifyIdToken(token);
    const userId = decodedToken.uid;

    // 관리자 역할 확인
    const userDoc = await adminDb.collection("users").doc(userId).get();
    const userRole = userDoc.data()?.role;
    if (!userDoc.exists || (userRole !== "ADMIN" && userRole !== "SUPER_ADMIN")) {
      return NextResponse.json(
        { error: "관리자 권한이 필요합니다." },
        { status: 403 }
      );
    }

    const { examId, grade, replace } = await request.json();

    if (!examId) {
      return NextResponse.json(
        { error: "examId가 필요합니다." },
        { status: 400 }
      );
    }

    const QUESTIONS =
      grade === "special"
        ? GRADE_SPECIAL_QUESTIONS
        : Number(grade) === 1
          ? GRADE_1_QUESTIONS
          : Number(grade) === 2
            ? GRADE_2_QUESTIONS
            : GRADE_3_QUESTIONS;

    // 시험 존재 여부 확인
    const examDoc = await adminDb.collection("exams").doc(examId).get();
    if (!examDoc.exists) {
      return NextResponse.json(
        { error: "존재하지 않는 시험입니다." },
        { status: 404 }
      );
    }

    const questionsRef = adminDb
      .collection("exams")
      .doc(examId)
      .collection("questions");

    // 기존 문제 존재 여부 확인
    const existingQuestions = await questionsRef.get();
    let archivedCount = 0;

    if (!existingQuestions.empty) {
      if (replace !== true) {
        return NextResponse.json(
          {
            error:
              "이미 문제가 등록된 시험입니다. 「문제은행 교체」로 기존 문항을 보관하고 새로 등록하세요.",
            existingCount: existingQuestions.size,
          },
          { status: 409 }
        );
      }

      // 기존 문항을 보관 컬렉션으로 옮긴 뒤 삭제 (배치당 400 작업 이내로 나눔)
      const archiveRef = adminDb
        .collection("exams")
        .doc(examId)
        .collection("questionArchive");
      const archivedAt = new Date();
      const docs = existingQuestions.docs;
      for (let i = 0; i < docs.length; i += 200) {
        const moveBatch = adminDb.batch();
        for (const d of docs.slice(i, i + 200)) {
          moveBatch.set(archiveRef.doc(d.id), { ...d.data(), archivedAt });
          moveBatch.delete(d.ref);
        }
        await moveBatch.commit();
      }
      archivedCount = docs.length;
    }

    // Firestore 배치 쓰기 (500개 제한 — 급당 100문항은 한 배치로 처리 가능)
    const batch = adminDb.batch();

    const now = new Date();

    for (const question of QUESTIONS) {
      const docRef = questionsRef.doc();
      batch.set(docRef, {
        examId,
        type: question.type,
        content: question.content,
        options: question.options,
        correctAnswer: question.correctAnswer,
        points: question.points,
        order: question.order,
        explanation: question.explanation,
        createdAt: now,
      });
    }

    await batch.commit();

    return NextResponse.json({
      message:
        archivedCount > 0
          ? `기존 문항 ${archivedCount}개를 보관하고, 새 문제 ${QUESTIONS.length}개를 등록했습니다.`
          : `${QUESTIONS.length}개의 문제가 성공적으로 등록되었습니다.`,
      archivedCount,
      questionCount: QUESTIONS.length,
      totalPoints: QUESTIONS.reduce((sum, q) => sum + q.points, 0),
    });
  } catch (error) {
    console.error("Seed questions error:", error);
    return NextResponse.json(
      { error: "문제 등록 중 오류가 발생했습니다." },
      { status: 500 }
    );
  }
}
