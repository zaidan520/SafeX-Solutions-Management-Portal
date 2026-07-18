import { CalendarCheck } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Badge } from "../components/ui/badge";
import { Button } from "../components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../components/ui/card";
import { Select } from "../components/ui/field";
import { today } from "../lib/utils";
import type { AttendanceRecord, Student, Subject } from "../lib/types";

type AttendancePageProps = {
  subjects: Subject[];
  students: Student[];
  records: AttendanceRecord[];
  loading: boolean;
  onLoad: (subjectId: string, date: string) => void;
  onSave: (subjectId: string, date: string, records: Array<{ studentId: string; present: boolean }>) => void;
};

export function AttendancePage({ subjects, students, records, loading, onLoad, onSave }: AttendancePageProps) {
  const [subjectId, setSubjectId] = useState(subjects[0]?.id ?? "");
  const [date, setDate] = useState(today());
  const [draft, setDraft] = useState<Record<string, boolean>>({});

  useEffect(() => {
    if (!subjectId && subjects[0]) {
      setSubjectId(subjects[0].id);
    }
  }, [subjectId, subjects]);

  useEffect(() => {
    if (subjectId) {
      onLoad(subjectId, date);
    }
  }, [date, onLoad, subjectId]);

  useEffect(() => {
    const next: Record<string, boolean> = {};
    for (const student of students) {
      const existing = records.find((record) => record.studentId === student.id);
      next[student.id] = existing?.present ?? false;
    }
    setDraft(next);
  }, [records, students]);

  const selectedSubject = subjects.find((subject) => subject.id === subjectId);
  const presentCount = useMemo(() => Object.values(draft).filter(Boolean).length, [draft]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-sm text-muted-foreground">Marks Entry System</p>
          <h2 className="text-2xl font-semibold tracking-normal">Attendance</h2>
        </div>
        <Badge tone="blue">{presentCount} present</Badge>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Daily attendance</CardTitle>
          <CardDescription>Select an assigned subject and mark students present or absent.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="grid gap-3 md:grid-cols-[minmax(0,1fr)_180px]">
            <Select value={subjectId} onChange={(event) => setSubjectId(event.target.value)}>
              <option value="">Select subject</option>
              {subjects.map((subject) => (
                <option key={subject.id} value={subject.id}>
                  {subject.code} - {subject.name}
                </option>
              ))}
            </Select>
            <input
              type="date"
              value={date}
              onChange={(event) => setDate(event.target.value)}
              className="h-10 rounded-md border bg-background px-3 text-sm"
            />
          </div>

          {!subjects.length ? (
            <div className="rounded-md border bg-background p-6 text-sm text-muted-foreground">
              No subjects are assigned yet.
            </div>
          ) : null}

          {selectedSubject ? (
            <div className="space-y-3">
              {students.map((student) => (
                <div key={student.id} className="flex items-center justify-between rounded-md border bg-background p-3">
                  <div>
                    <p className="font-semibold">{student.name}</p>
                    <p className="text-xs text-muted-foreground">{student.email}</p>
                  </div>
                  <label className="flex items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      checked={Boolean(draft[student.id])}
                      onChange={() => setDraft((current) => ({ ...current, [student.id]: !current[student.id] }))}
                      className="h-4 w-4 accent-[var(--primary)]"
                    />
                    Present
                  </label>
                </div>
              ))}
            </div>
          ) : null}

          <div className="flex justify-end">
            <Button
              disabled={!subjectId || loading}
              onClick={() =>
                onSave(
                  subjectId,
                  date,
                  students.map((student) => ({ studentId: student.id, present: Boolean(draft[student.id]) })),
                )
              }
            >
              <CalendarCheck className="h-4 w-4" />
              Save attendance
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
