import { useCallback, useEffect, useState } from "react";
import { apiRequest } from "../../lib/api";
import { normalizeResult, type ApiItem } from "../../lib/apiTransforms";
import type { ResultRecord, ResultsResponse } from "../../lib/types";

type ApiResults = {
  data: {
    results: unknown[];
    gpa: number;
    scale: Array<{ min: number; max: number; gpa: number }>;
  };
};

type ResultInput = Omit<ResultRecord, "id" | "gpa">;

export function useResults(token: string | null, studentId?: string, requireStudentId = false) {
  const [data, setData] = useState<ResultsResponse>({ results: [], gpa: 0, scale: [] });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const refresh = useCallback(async () => {
    if (!token) {
      setData({ results: [], gpa: 0, scale: [] });
      return;
    }
    if (requireStudentId && !studentId) {
      setData({ results: [], gpa: 0, scale: [] });
      return;
    }
    setLoading(true);
    setError("");
    try {
      const query = studentId ? `?studentId=${studentId}` : "";
      const response = await apiRequest<ApiResults>(`/results${query}`, { token });
      setData({ ...response.data, results: response.data.results.map(normalizeResult) });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load results");
    } finally {
      setLoading(false);
    }
  }, [requireStudentId, studentId, token]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  return {
    data,
    loading,
    error,
    refresh,
    create: async (input: ResultInput) => {
      const response = await apiRequest<ApiItem<unknown>>("/results", {
        method: "POST",
        token: token ?? undefined,
        body: JSON.stringify(input),
      });
      if (!requireStudentId || studentId === input.studentId) {
        await refresh();
      }
      return normalizeResult(response.data);
    },
    replace: async (result: ResultRecord) => {
      const response = await apiRequest<ApiItem<unknown>>(`/results/${result.id}`, {
        method: "PUT",
        token: token ?? undefined,
        body: JSON.stringify({
          studentId: result.studentId,
          semesterId: result.semesterId,
          subjectId: result.subjectId,
          grade: result.grade,
        }),
      });
      await refresh();
      return normalizeResult(response.data);
    },
    remove: async (id: string) => {
      await apiRequest<null>(`/results/${id}`, { method: "DELETE", token: token ?? undefined });
      await refresh();
    },
  };
}
