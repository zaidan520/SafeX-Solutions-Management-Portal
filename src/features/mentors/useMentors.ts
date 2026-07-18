import { useCallback, useEffect, useState } from "react";
import { apiRequest } from "../../lib/api";
import { mentorPayload, normalizeMentor, type ApiItem, type ApiList } from "../../lib/apiTransforms";
import type { Mentor } from "../../lib/types";

export function useMentors(token: string | null) {
  const [items, setItems] = useState<Mentor[]>([]);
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
      const response = await apiRequest<ApiList<unknown>>("/mentors", { token });
      setItems(response.data.map(normalizeMentor));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load mentors");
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
    create: async (mentor: Mentor) => {
      const response = await apiRequest<ApiItem<unknown>>("/mentors", {
        method: "POST",
        token: token ?? undefined,
        body: JSON.stringify(mentorPayload(mentor)),
      });
      await refresh();
      return normalizeMentor(response.data);
    },
    replace: async (mentor: Mentor) => {
      const response = await apiRequest<ApiItem<unknown>>(`/mentors/${mentor.id}`, {
        method: "PUT",
        token: token ?? undefined,
        body: JSON.stringify(mentorPayload(mentor)),
      });
      await refresh();
      return normalizeMentor(response.data);
    },
    remove: async (id: string) => {
      await apiRequest<null>(`/mentors/${id}`, {
        method: "DELETE",
        token: token ?? undefined,
      });
      await refresh();
    },
  };
}
