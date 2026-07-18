import PDFDocument from "pdfkit";
import { Result } from "../models/Result.js";

export const GRADE_TO_GPA_SCALE = [
  { min: 90, max: 100, gpa: 4.0 },
  { min: 80, max: 89, gpa: 3.0 },
  { min: 70, max: 79, gpa: 2.0 },
  { min: 60, max: 69, gpa: 1.0 },
  { min: 0, max: 59, gpa: 0.0 },
] as const;

export function gradeToGpa(grade: number) {
  return GRADE_TO_GPA_SCALE.find((item) => grade >= item.min && grade <= item.max)?.gpa ?? 0;
}

export function averageGpa(grades: number[]) {
  if (!grades.length) {
    return 0;
  }

  return Number((grades.reduce((sum, grade) => sum + gradeToGpa(grade), 0) / grades.length).toFixed(2));
}

export async function getStudentResults(studentId: string) {
  const results = await Result.find({ studentId })
    .populate("studentId", "name email")
    .populate("semesterId", "name startDate endDate status")
    .populate("subjectId", "name code")
    .sort({ createdAt: 1 })
    .lean();

  const grades = results.map((result) => result.grade);

  return {
    results: results.map((result) => ({
      ...result,
      gpa: gradeToGpa(result.grade),
    })),
    gpa: averageGpa(grades),
    scale: GRADE_TO_GPA_SCALE,
  };
}

export async function createTranscriptPdf(studentId: string) {
  const { results, gpa } = await getStudentResults(studentId);
  const doc = new PDFDocument({ margin: 48 });
  const chunks: Buffer[] = [];

  doc.on("data", (chunk) => chunks.push(Buffer.from(chunk)));

  const done = new Promise<Buffer>((resolve) => {
    doc.on("end", () => resolve(Buffer.concat(chunks)));
  });

  const student = results[0]?.studentId as { name?: string; email?: string } | undefined;

  doc.fontSize(20).text("SafeX Solutions Transcript", { align: "center" });
  doc.moveDown();
  doc.fontSize(12).text(`Student: ${student?.name ?? "Student"}`);
  doc.text(`Email: ${student?.email ?? "N/A"}`);
  doc.text(`Cumulative GPA: ${gpa.toFixed(2)}`);
  doc.moveDown();

  if (!results.length) {
    doc.text("No results are available yet.");
  }

  for (const result of results) {
    const semester = result.semesterId as { name?: string };
    const subject = result.subjectId as { name?: string; code?: string };
    doc.fontSize(11).text(`${semester?.name ?? "Semester"} - ${subject?.code ?? "SUB"} ${subject?.name ?? "Subject"}`);
    doc.text(`Grade: ${result.grade}% | GPA: ${gradeToGpa(result.grade).toFixed(1)}`);
    doc.moveDown(0.5);
  }

  doc.end();
  return done;
}
