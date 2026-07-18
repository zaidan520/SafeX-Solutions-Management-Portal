import { useCallback, useEffect, useState } from "react";
import { apiRequest } from "../../lib/api";
import { normalizeTask, taskPayload, type ApiItem, type ApiList } from "../../lib/apiTransforms";
import type { InternshipTask } from "../../lib/types";

export function useTasks(token: string | null) {
  const [items, setItems] = useState<InternshipTask[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const refresh = useCallback(async () => {
    if (!token) {
      setItems([]);
      return;
    }

    setLoading(true);
    setError("");
    try {
      const response = await apiRequest<ApiList<unknown>>("/tasks", { token });
      setItems(response.data.map(normalizeTask));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load tasks");
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  return {
    items,
    loading,
    error,
    refresh,
    create: async (task: InternshipTask) => {
      const response = await apiRequest<ApiItem<unknown>>("/tasks", {
        method: "POST",
        token: token ?? undefined,
        body: JSON.stringify(taskPayload(task)),
      });
      await refresh();
      return normalizeTask(response.data);
    },
    replace: async (task: InternshipTask) => {
      const response = await apiRequest<ApiItem<unknown>>(`/tasks/${task.id}`, {
        method: "PUT",
        token: token ?? undefined,
        body: JSON.stringify(taskPayload(task)),
      });
      await refresh();
      return normalizeTask(response.data);
    },
    remove: async (id: string) => {
      await apiRequest<null>(`/tasks/${id}`, {
        method: "DELETE",
        token: token ?? undefined,
      });
      await refresh();
    },
  };
}
