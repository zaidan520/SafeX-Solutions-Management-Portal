import { useCallback, useEffect, useState } from "react";
import { apiRequest } from "../../lib/api";
import {
  candidatePayload,
  normalizeCandidate,
  type ApiItem,
  type ApiList,
} from "../../lib/apiTransforms";
import type { Candidate } from "../../lib/types";

export function useCandidates(token: string | null) {
  const [items, setItems] = useState<Candidate[]>([]);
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
      const response = await apiRequest<ApiList<unknown>>("/candidates", { token });
      setItems(response.data.map(normalizeCandidate));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load candidates");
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
    create: async (candidate: Candidate) => {
      const response = await apiRequest<ApiItem<unknown>>("/candidates", {
        method: "POST",
        token: token ?? undefined,
        body: JSON.stringify(candidatePayload(candidate)),
      });
      await refresh();
      return normalizeCandidate(response.data);
    },
    replace: async (candidate: Candidate) => {
      const response = await apiRequest<ApiItem<unknown>>(`/candidates/${candidate.id}`, {
        method: "PUT",
        token: token ?? undefined,
        body: JSON.stringify(candidatePayload(candidate)),
      });
      await refresh();
      return normalizeCandidate(response.data);
    },
    update: async (id: string, patch: Partial<Candidate>) => {
      const response = await apiRequest<ApiItem<unknown>>(`/candidates/${id}`, {
        method: "PUT",
        token: token ?? undefined,
        body: JSON.stringify(candidatePayload({ id, ...patch } as Candidate)),
      });
      await refresh();
      return normalizeCandidate(response.data);
    },
    remove: async (id: string) => {
      await apiRequest<null>(`/candidates/${id}`, {
        method: "DELETE",
        token: token ?? undefined,
      });
      await refresh();
    },
  };
}
