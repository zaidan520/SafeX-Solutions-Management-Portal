import { zodResolver } from "@hookform/resolvers/zod";
import { Download, Edit3, Plus, Trash2 } from "lucide-react";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Badge } from "../components/ui/badge";
import { Button } from "../components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../components/ui/card";
import { Drawer } from "../components/ui/drawer";
import { FieldError, Input, Label, Select } from "../components/ui/field";
import type { ResultRecord, ResultsResponse, Role, Semester, Student, Subject } from "../lib/types";

const resultSchema = z.object({
  studentId: z.string().min(1, "Select a student"),
  semesterId: z.string().min(1, "Select a semester"),
  subjectId: z.string().min(1, "Select a subject"),
  grade: z.coerce.number().min(0).max(100),
});

type ResultForm = z.infer<typeof resultSchema>;

type ResultsPageProps = {
  role: Role;
  students: Student[];
  semesters: Semester[];
  subjects: Subject[];
  selectedStudentId?: string;
  results: ResultsResponse;
  onSelectStudent: (studentId: string) => void;
  onCreateResult: (result: Omit<ResultRecord, "id" | "gpa">) => void | Promise<void>;
  onUpdateResult: (result: ResultRecord) => void | Promise<void>;
  onDeleteResult: (resultId: string) => void | Promise<void>;
  onDownloadTranscript: (studentId?: string) => void;
};

export function ResultsPage({
  role,
  students,
  semesters,
  subjects,
  selectedStudentId,
  results,
  onSelectStudent,
  onCreateResult,
  onUpdateResult,
  onDeleteResult,
  onDownloadTranscript,
}: ResultsPageProps) {
  const canManageResults = role === "SuperAdmin" || role === "Admin";
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editing, setEditing] = useState<ResultRecord | null>(null);
  const form = useForm<ResultForm>({
    resolver: zodResolver(resultSchema),
    defaultValues: {
      studentId: selectedStudentId ?? "",
      semesterId: semesters[0]?.id ?? "",
      subjectId: subjects[0]?.id ?? "",
      grade: 0,
    },
  });

  useEffect(() => {
    if (!drawerOpen) return;
    form.reset(
      editing
        ? {
            studentId: editing.studentId,
            semesterId: editing.semesterId,
            subjectId: editing.subjectId,
            grade: editing.grade,
          }
        : {
            studentId: selectedStudentId ?? "",
            semesterId: semesters[0]?.id ?? "",
            subjectId: subjects[0]?.id ?? "",
            grade: 0,
          },
    );
  }, [drawerOpen, editing, form, selectedStudentId, semesters, subjects]);

  const grouped = useMemo(() => {
    const groups = new Map<string, { semester: Pick<Semester, "id" | "name" | "status">; rows: ResultRecord[] }>();

    for (const semester of semesters) {
      groups.set(semester.id, { semester, rows: [] });
    }

    for (const result of results.results) {
      const semesterId = result.semesterId;
      if (!groups.has(semesterId)) {
        groups.set(semesterId, {
          semester: {
            id: semesterId,
            name: result.semesterName ?? "Semester",
            status: result.semesterStatus ?? "Active",
          },
          rows: [],
        });
      }
      groups.get(semesterId)?.rows.push(result);
    }

    return Array.from(groups.values()).filter(({ rows }) => rows.length || canManageResults);
  }, [canManageResults, results.results, semesters]);

  const submit = async (values: ResultForm) => {
    if (editing) {
      await onUpdateResult({ ...editing, ...values, gpa: editing.gpa });
    } else {
      if (canManageResults) {
        onSelectStudent(values.studentId);
      }
      await onCreateResult(values);
    }
    setDrawerOpen(false);
    setEditing(null);
  };

  const openCreate = () => {
    setEditing(null);
    setDrawerOpen(true);
  };

  const openEdit = (result: ResultRecord) => {
    setEditing(result);
    setDrawerOpen(true);
  };

  const activeStudent = students.find((student) => student.id === selectedStudentId);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-sm text-muted-foreground">Marks Entry System</p>
          <h2 className="text-2xl font-semibold tracking-normal">Results</h2>
          {canManageResults && activeStudent ? <p className="text-sm text-muted-foreground">Viewing {activeStudent.name}</p> : null}
        </div>
        <div className="flex flex-wrap gap-2">
          {canManageResults ? (
            <Button variant="secondary" onClick={openCreate}>
              <Plus className="h-4 w-4" />
              Add result
            </Button>
          ) : null}
          <Button disabled={canManageResults && !selectedStudentId} onClick={() => onDownloadTranscript(selectedStudentId)}>
            <Download className="h-4 w-4" />
            Download Transcript
          </Button>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>GPA summary</CardTitle>
          <CardDescription>GPA scale: 90-100=4.0, 80-89=3.0, 70-79=2.0, 60-69=1.0, below 60=0.0.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {canManageResults ? (
            <Select value={selectedStudentId ?? ""} onChange={(event) => onSelectStudent(event.target.value)}>
              <option value="">Select student</option>
              {students.map((student) => (
                <option key={student.id} value={student.id}>
                  {student.name}
                </option>
              ))}
            </Select>
          ) : null}
          <div className="rounded-md border bg-background p-4">
            <p className="text-sm text-muted-foreground">Cumulative GPA</p>
            <p className="mt-2 text-3xl font-semibold">{results.gpa.toFixed(2)}</p>
          </div>
        </CardContent>
      </Card>

      {canManageResults && !selectedStudentId ? (
        <div className="rounded-md border bg-card p-6 text-sm text-muted-foreground">Select a student to review existing results, or add a new result.</div>
      ) : null}

      {grouped.map(({ semester, rows }) => (
        <Card key={semester.id}>
          <CardHeader>
            <div className="flex items-center justify-between gap-3">
              <div>
                <CardTitle>{semester.name}</CardTitle>
                <CardDescription>{semester.status}</CardDescription>
              </div>
              <Badge>{rows.length} results</Badge>
            </div>
          </CardHeader>
          <CardContent>
            {rows.length ? (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[640px] text-sm">
                  <thead className="text-left text-xs uppercase tracking-[0.12em] text-muted-foreground">
                    <tr>
                      <th className="border-b pb-3">Subject</th>
                      <th className="border-b pb-3">Grade</th>
                      <th className="border-b pb-3">GPA</th>
                      {canManageResults ? <th className="border-b pb-3 text-right">Actions</th> : null}
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((result) => {
                      const subject = subjects.find((item) => item.id === result.subjectId);
                      const subjectLabel = subject
                        ? `${subject.code} - ${subject.name}`
                        : result.subjectCode && result.subjectName
                          ? `${result.subjectCode} - ${result.subjectName}`
                          : "Subject";
                      return (
                        <tr key={result.id}>
                          <td className="border-b py-3 font-semibold">{subjectLabel}</td>
                          <td className="border-b py-3">{result.grade}%</td>
                          <td className="border-b py-3">{result.gpa.toFixed(1)}</td>
                          {canManageResults ? (
                            <td className="border-b py-3 text-right">
                              <div className="flex justify-end gap-2">
                                <Button variant="secondary" size="sm" onClick={() => openEdit(result)}>
                                  <Edit3 className="h-4 w-4" />
                                  Edit
                                </Button>
                                <Button variant="ghost" size="icon" onClick={() => onDeleteResult(result.id)} aria-label="Delete result">
                                  <Trash2 className="h-4 w-4 text-danger" />
                                </Button>
                              </div>
                            </td>
                          ) : null}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="rounded-md border bg-background p-4 text-sm text-muted-foreground">No results for this semester.</div>
            )}
          </CardContent>
        </Card>
      ))}

      <Drawer open={drawerOpen} onClose={() => setDrawerOpen(false)} title={editing ? "Edit result" : "Add result"} description="Admin-only marks entry.">
        <form className="space-y-4" onSubmit={form.handleSubmit(submit)}>
          <Field label="Student" error={form.formState.errors.studentId?.message}>
            <Select {...form.register("studentId")}>
              <option value="">Select student</option>
              {students.map((student) => (
                <option key={student.id} value={student.id}>{student.name}</option>
              ))}
            </Select>
          </Field>
          <Field label="Semester" error={form.formState.errors.semesterId?.message}>
            <Select {...form.register("semesterId")}>
              <option value="">Select semester</option>
              {semesters.map((semester) => (
                <option key={semester.id} value={semester.id}>{semester.name}</option>
              ))}
            </Select>
          </Field>
          <Field label="Subject" error={form.formState.errors.subjectId?.message}>
            <Select {...form.register("subjectId")}>
              <option value="">Select subject</option>
              {subjects.map((subject) => (
                <option key={subject.id} value={subject.id}>{subject.code} - {subject.name}</option>
              ))}
            </Select>
          </Field>
          <Field label="Grade" error={form.formState.errors.grade?.message}>
            <Input type="number" min="0" max="100" {...form.register("grade")} />
          </Field>
          <div className="flex justify-end gap-3">
            <Button type="button" variant="secondary" onClick={() => setDrawerOpen(false)}>Cancel</Button>
            <Button type="submit">{editing ? "Save result" : "Create result"}</Button>
          </div>
        </form>
      </Drawer>
    </div>
  );
}

function Field({ label, error, children }: { label: string; error?: string; children: ReactNode }) {
  return (
    <Label className="block space-y-2">
      <span>{label}</span>
      {children}
      <FieldError message={error} />
    </Label>
  );
}
