import { useCallback, useEffect, useState } from "react";
import { apiRequest } from "../../lib/api";
import { normalizeAttendance, normalizeStudent } from "../../lib/apiTransforms";
import type { AttendanceRecord, Student, Subject } from "../../lib/types";

type AttendanceResponse = {
  data: {
    subject: Subject;
    students: Student[];
    records: unknown[];
  };
};

export function useAttendance(token: string | null) {
  const [records, setRecords] = useState<AttendanceRecord[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(
    async (subjectId: string, date: string) => {
      if (!token || !subjectId || !date) {
        return;
      }
      setLoading(true);
      setError("");
      try {
        const response = await apiRequest<AttendanceResponse>(`/attendance?subjectId=${subjectId}&date=${date}`, { token });
        setStudents(response.data.students.map(normalizeStudent));
        setRecords(response.data.records.map(normalizeAttendance));
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load attendance");
      } finally {
        setLoading(false);
      }
    },
    [token],
  );

  const save = async (subjectId: string, date: string, nextRecords: Array<{ studentId: string; present: boolean }>) => {
    await apiRequest<{ data: unknown[] }>("/attendance", {
      method: "POST",
      token: token ?? undefined,
      body: JSON.stringify({ subjectId, date, records: nextRecords }),
    });
    await load(subjectId, date);
  };

  return { records, students, loading, error, load, save };
}

