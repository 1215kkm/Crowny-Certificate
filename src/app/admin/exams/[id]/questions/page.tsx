"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { useAuth } from "@/contexts/auth-context";
import {
  getDocument,
  questionsCollection,
  type ExamDoc,
  type ExamQuestionDoc,
  type QuestionType,
  type CertificateTypeDoc,
} from "@/lib/firestore";
import { getDocs, query, orderBy } from "firebase/firestore";
import { adminCreate, adminUpdate, adminDelete } from "@/lib/admin-api";

const QUESTION_TYPES: { value: QuestionType; label: string }[] = [
  { value: "MULTIPLE_CHOICE", label: "객관식" },
  { value: "SHORT_ANSWER", label: "단답형" },
  { value: "ESSAY", label: "서술형" },
  { value: "FILE_UPLOAD", label: "파일 업로드" },
];

interface QuestionRow extends ExamQuestionDoc {
  docId: string;
}

interface FormData {
  type: QuestionType;
  content: string;
  options: string[];
  correctAnswer: string;
  points: number;
  order: number;
  explanation: string;
}

const DEFAULT_FORM: FormData = {
  type: "MULTIPLE_CHOICE",
  content: "",
  options: ["", "", "", ""],
  correctAnswer: "",
  points: 10,
  order: 1,
  explanation: "",
};

export default function AdminQuestionsPage() {
  const { isAdmin, loading: authLoading } = useAuth();
  const params = useParams();
  const examId = params.id as string;

  const [exam, setExam] = useState<(ExamDoc & { id: string }) | null>(null);
  const [questions, setQuestions] = useState<QuestionRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formData, setFormData] = useState<FormData>(DEFAULT_FORM);
  const [seeding, setSeeding] = useState(false);
  const [examGrade, setExamGrade] = useState<number | "special" | null>(null);
  const gradeLabel = examGrade === "special" ? "특급" : `${examGrade}급`;
  const canSeed = examGrade === 1 || examGrade === 2 || examGrade === 3 || examGrade === "special";

  const fetchData = async () => {
    try {
      const examDoc = await getDocument<ExamDoc>("exams", examId);
      setExam(examDoc);

      // 시험의 자격증 등급 확인 (기본 문제 불러오기 데이터셋 결정용)
      if (examDoc?.certificateTypeId) {
        const ct = await getDocument<CertificateTypeDoc>(
          "certificateTypes",
          examDoc.certificateTypeId
        );
        setExamGrade(
          ct?.grade === "GRADE_1" ? 1 : ct?.grade === "GRADE_2" ? 2 : ct?.grade === "GRADE_3" ? 3 : ct?.grade === "SPECIAL" ? "special" : null
        );
      }

      const q = query(questionsCollection(examId), orderBy("order"));
      const snap = await getDocs(q);
      const qs: QuestionRow[] = snap.docs.map((d) => ({
        docId: d.id,
        ...(d.data() as ExamQuestionDoc),
      }));
      setQuestions(qs);
    } catch (error) {
      console.error("문항 로드 실패:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (authLoading || !isAdmin) {
      setLoading(false);
      return;
    }
    fetchData();
  }, [isAdmin, authLoading, examId]);

  const handleSave = async () => {
    if (!formData.content) {
      alert("문제 내용을 입력해주세요.");
      return;
    }

    try {
      // 객관식 정답은 화면에서 1-based(예: 1=첫 번째 보기)로 입력받지만,
      // 채점/시드 데이터는 0-based 인덱스를 사용하므로 -1 하여 저장한다.
      const correctAnswer =
        formData.type === "MULTIPLE_CHOICE" && formData.correctAnswer
          ? String(Number(formData.correctAnswer) - 1)
          : formData.correctAnswer || null;
      const payload = {
        type: formData.type,
        content: formData.content,
        options: formData.type === "MULTIPLE_CHOICE" ? formData.options.filter(Boolean) : [],
        correctAnswer,
        points: formData.points,
        order: formData.order,
        explanation: formData.explanation || null,
      };
      if (editingId) {
        await adminUpdate(["exams", examId, "questions", editingId], payload);
      } else {
        await adminCreate(["exams", examId, "questions"], { examId, ...payload });
      }

      // 저장 후 목록 갱신
      // (questionCount는 "출제 문항 수"이므로 등록된 총 문항 수로 덮어쓰지 않는다.
      //  출제 개수는 시험 관리에서 관리자가 설정한다.)
      setShowForm(false);
      setEditingId(null);
      setFormData({ ...DEFAULT_FORM, order: questions.length + 2 });
      setLoading(true);
      await fetchData();
    } catch (error) {
      console.error("문항 저장 실패:", error);
      alert(error instanceof Error ? error.message : "저장에 실패했습니다.");
    }
  };

  const handleSeed = async (replace = false) => {
    const message = replace
      ? `지금 등록된 문항 ${questions.length}개를 보관함으로 옮기고, ${gradeLabel} 기본 문제은행 100문항으로 교체합니다.\n보관된 문항은 지워지지 않지만, 이 화면과 응시 화면에서는 더 이상 쓰이지 않습니다.\n예전 응시 기록의 문항별 풀이 화면에는 옛 문항이 보이지 않을 수 있습니다. 계속하시겠습니까?`
      : `${gradeLabel} 기본 문제은행 100문항(객관식)을 이 시험에 일괄 등록합니다.\n응시자에게는 시험 관리의 「출제 문항 수」만큼 무작위로 출제됩니다. 계속하시겠습니까?`;
    if (!confirm(message)) return;
    setSeeding(true);
    try {
      const { getFirebaseAuth } = await import("@/lib/firebase");
      const token = await getFirebaseAuth().currentUser?.getIdToken();
      const res = await fetch("/api/admin/seed-questions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ examId, grade: examGrade, replace }),
      });
      const data = await res.json();
      if (res.ok) {
        alert(data.message || "문제가 등록되었습니다.");
        setLoading(true);
        await fetchData();
        // questionCount(출제 문항 수)는 시험 관리에서 관리자가 설정하므로 시드 후 덮어쓰지 않는다.
      } else {
        alert(data.error || "등록에 실패했습니다.");
      }
    } catch (error) {
      console.error("문제 일괄 등록 실패:", error);
      alert("등록 중 오류가 발생했습니다.");
    } finally {
      setSeeding(false);
    }
  };

  const handleEdit = (question: QuestionRow) => {
    setEditingId(question.docId);
    setFormData({
      type: question.type,
      content: question.content,
      options:
        question.options.length > 0
          ? [...question.options, ...Array(Math.max(0, 4 - question.options.length)).fill("")]
          : ["", "", "", ""],
      // 저장된 0-based 정답을 화면 입력용 1-based로 변환
      correctAnswer:
        question.type === "MULTIPLE_CHOICE" && question.correctAnswer
          ? String(Number(question.correctAnswer) + 1)
          : question.correctAnswer || "",
      points: question.points,
      order: question.order,
      explanation: question.explanation || "",
    });
    setShowForm(true);
  };

  const handleDelete = async (docId: string) => {
    if (!confirm("정말 삭제하시겠습니까?")) return;
    try {
      await adminDelete(["exams", examId, "questions", docId]);
      setQuestions((prev) => prev.filter((q) => q.docId !== docId));
      // questionCount(출제 문항 수)는 시험 관리에서 관리자가 설정하므로 여기서 변경하지 않는다.
    } catch (error) {
      console.error("문항 삭제 실패:", error);
      alert(error instanceof Error ? error.message : "삭제에 실패했습니다.");
    }
  };

  const updateOption = (index: number, value: string) => {
    const newOptions = [...formData.options];
    newOptions[index] = value;
    setFormData({ ...formData, options: newOptions });
  };

  const addOption = () => {
    setFormData({ ...formData, options: [...formData.options, ""] });
  };

  const removeOption = (index: number) => {
    if (formData.options.length <= 2) return;
    const newOptions = formData.options.filter((_, i) => i !== index);
    setFormData({ ...formData, options: newOptions });
  };

  if (!isAdmin && !authLoading) {
    return (
      <div className="max-w-[1400px] mx-auto px-4 py-12 text-center">
        <h1 className="text-2xl font-bold">접근 권한이 없습니다</h1>
      </div>
    );
  }

  return (
    <div className="max-w-[1400px] mx-auto px-4 py-12">
      <div className="flex items-center justify-between mb-8">
        <div>
          <Link
            href="/admin/exams"
            className="text-sm text-muted-foreground hover:text-primary mb-2 inline-block"
          >
            &larr; 시험 관리
          </Link>
          <h1 className="text-2xl font-bold">
            문항 관리 {exam ? `- ${exam.title}` : ""}
          </h1>
          {exam && (
            <p className="text-sm text-muted-foreground">
              등록된 문항: {questions.length}개
            </p>
          )}
        </div>
        <div className="flex gap-2">
          {questions.length === 0 && canSeed && (
            <button
              onClick={() => handleSeed(false)}
              disabled={seeding}
              className="border border-primary text-primary px-4 py-2 rounded-lg text-sm font-medium hover:bg-primary/5 transition disabled:opacity-50"
            >
              {seeding ? "등록 중..." : `${gradeLabel} 기본 문제 100개 불러오기`}
            </button>
          )}
          {questions.length > 0 && canSeed && (
            <button
              onClick={() => handleSeed(true)}
              disabled={seeding}
              className="border border-border text-foreground px-4 py-2 rounded-lg text-sm font-medium hover:bg-muted transition disabled:opacity-50"
            >
              {seeding ? "교체 중..." : `${gradeLabel} 문제은행 100개로 교체`}
            </button>
          )}
          <button
            onClick={() => {
              setShowForm(true);
              setEditingId(null);
              setFormData({ ...DEFAULT_FORM, order: questions.length + 1 });
            }}
            className="bg-primary text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-primary-dark transition"
          >
            + 새 문항 추가
          </button>
        </div>
      </div>

      {/* 등록/수정 폼 */}
      {showForm && (
        <div className="border border-border rounded-xl p-6 mb-6 bg-muted">
          <h3 className="font-bold mb-4">
            {editingId ? "문항 수정" : "새 문항 추가"}
          </h3>
          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium mb-1">
                  문항 유형
                </label>
                <select
                  value={formData.type}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      type: e.target.value as QuestionType,
                    })
                  }
                  className="w-full px-3 py-2 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                >
                  {QUESTION_TYPES.map((t) => (
                    <option key={t.value} value={t.value}>
                      {t.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">배점</label>
                <input
                  type="number"
                  value={formData.points}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      points: Number(e.target.value),
                    })
                  }
                  className="w-full px-3 py-2 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">순서</label>
                <input
                  type="number"
                  value={formData.order}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      order: Number(e.target.value),
                    })
                  }
                  className="w-full px-3 py-2 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium mb-1">
                문제 내용
              </label>
              <textarea
                value={formData.content}
                onChange={(e) =>
                  setFormData({ ...formData, content: e.target.value })
                }
                rows={3}
                className="w-full px-3 py-2 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                placeholder="문제 내용을 입력하세요"
              />
            </div>

            {/* 객관식 보기 */}
            {formData.type === "MULTIPLE_CHOICE" && (
              <div>
                <label className="block text-sm font-medium mb-2">
                  보기 (선택지)
                </label>
                <div className="space-y-2">
                  {formData.options.map((opt, idx) => (
                    <div key={idx} className="flex items-center gap-2">
                      <span className="text-sm font-medium w-6">
                        {idx + 1}.
                      </span>
                      <input
                        value={opt}
                        onChange={(e) => updateOption(idx, e.target.value)}
                        placeholder={`보기 ${idx + 1}`}
                        className="flex-1 px-3 py-2 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                      />
                      <button
                        onClick={() => removeOption(idx)}
                        className="text-red-500 hover:text-red-700 text-sm px-2"
                        type="button"
                      >
                        삭제
                      </button>
                    </div>
                  ))}
                </div>
                <button
                  onClick={addOption}
                  className="mt-2 text-primary hover:underline text-sm"
                  type="button"
                >
                  + 보기 추가
                </button>
              </div>
            )}

            <div>
              <label className="block text-sm font-medium mb-1">
                정답{" "}
                {formData.type === "MULTIPLE_CHOICE"
                  ? "(정답 보기 번호, 예: 1 = 첫 번째 보기)"
                  : "(텍스트)"}
              </label>
              <input
                value={formData.correctAnswer}
                onChange={(e) =>
                  setFormData({ ...formData, correctAnswer: e.target.value })
                }
                placeholder={
                  formData.type === "ESSAY" || formData.type === "FILE_UPLOAD"
                    ? "서술형/파일은 수동 채점 (비워두세요)"
                    : "정답 입력"
                }
                className="w-full px-3 py-2 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-1">
                해설 (선택)
              </label>
              <textarea
                value={formData.explanation}
                onChange={(e) =>
                  setFormData({ ...formData, explanation: e.target.value })
                }
                rows={2}
                className="w-full px-3 py-2 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                placeholder="채점 후 표시될 해설"
              />
            </div>
          </div>

          <div className="flex gap-3 mt-4">
            <button
              onClick={handleSave}
              className="bg-primary text-white px-4 py-2 rounded-lg text-sm font-medium"
            >
              {editingId ? "수정" : "추가"}
            </button>
            <button
              onClick={() => {
                setShowForm(false);
                setEditingId(null);
              }}
              className="border border-border px-4 py-2 rounded-lg text-sm font-medium"
            >
              취소
            </button>
          </div>
        </div>
      )}

      {/* 문항 목록 */}
      {loading ? (
        <div className="animate-pulse">
          <div className="h-64 bg-gray-200 rounded-xl" />
        </div>
      ) : questions.length === 0 ? (
        <div className="border border-border rounded-xl p-8 text-center text-muted-foreground">
          <p className="mb-4">등록된 문항이 없습니다.</p>
          {canSeed ? (
            <>
              <p className="mb-4 text-sm">
                <strong>&quot;{gradeLabel} 기본 문제 100개 불러오기&quot;</strong>로 내장된 문제은행을 한 번에 등록할 수 있습니다.
                <br />
                직접 만들려면 <strong>&quot;+ 새 문항 추가&quot;</strong>를 클릭하세요.
              </p>
              <button
                onClick={() => handleSeed(false)}
                disabled={seeding}
                className="bg-primary text-white px-5 py-2.5 rounded-lg text-sm font-medium hover:bg-primary-dark transition disabled:opacity-50"
              >
                {seeding ? "등록 중..." : `${gradeLabel} 기본 문제 100개 불러오기`}
              </button>
            </>
          ) : (
            <p className="text-sm">위의 <strong>&quot;+ 새 문항 추가&quot;</strong> 버튼으로 문항을 등록하세요.</p>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          {questions.map((q, idx) => {
            const typeLabel =
              QUESTION_TYPES.find((t) => t.value === q.type)?.label || q.type;
            return (
              <div
                key={q.docId}
                className="border border-border rounded-xl p-5"
              >
                <div className="flex items-start justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <span className="bg-primary text-white text-xs px-2 py-0.5 rounded">
                      {q.order || idx + 1}번
                    </span>
                    <span className="text-xs px-2 py-0.5 rounded bg-muted text-muted-foreground">
                      {typeLabel}
                    </span>
                    <span className="text-xs text-muted-foreground">
                      {q.points}점
                    </span>
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={() => handleEdit(q)}
                      className="text-primary hover:underline text-sm"
                    >
                      수정
                    </button>
                    <button
                      onClick={() => handleDelete(q.docId)}
                      className="text-red-500 hover:underline text-sm"
                    >
                      삭제
                    </button>
                  </div>
                </div>
                <p className="font-medium mb-2 whitespace-pre-wrap break-words">{q.content}</p>
                {q.type === "MULTIPLE_CHOICE" && q.options.length > 0 && (
                  <div className="ml-4 space-y-1">
                    {q.options.map((opt, optIdx) => (
                      <div
                        key={optIdx}
                        className={`text-sm ${
                          q.correctAnswer === String(optIdx)
                            ? "text-green-600 font-medium"
                            : "text-muted-foreground"
                        }`}
                      >
                        {optIdx + 1}. {opt}
                        {q.correctAnswer === String(optIdx) && " (정답)"}
                      </div>
                    ))}
                  </div>
                )}
                {q.correctAnswer &&
                  q.type !== "MULTIPLE_CHOICE" && (
                    <div className="text-sm text-green-600 mt-1">
                      정답: {q.correctAnswer}
                    </div>
                  )}
                {q.explanation && (
                  <div className="text-sm text-muted-foreground mt-2 bg-muted rounded-lg p-2">
                    해설: {q.explanation}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
