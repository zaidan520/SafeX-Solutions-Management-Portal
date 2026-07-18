import { useCallback, useEffect, useState } from "react";
import { apiRequest } from "../../lib/api";
import { groupPayload, normalizeGroup, type ApiItem, type ApiList } from "../../lib/apiTransforms";
import type { Group } from "../../lib/types";

export function useGroups(token: string | null) {
  const [items, setItems] = useState<Group[]>([]);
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
      const response = await apiRequest<ApiList<unknown>>("/groups", { token });
      setItems(response.data.map(normalizeGroup));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load groups");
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
    create: async (group: Group) => {
      const response = await apiRequest<ApiItem<unknown>>("/groups", {
        method: "POST",
        token: token ?? undefined,
        body: JSON.stringify(groupPayload(group)),
      });
      await refresh();
      return normalizeGroup(response.data);
    },
    replace: async (group: Group) => {
      const response = await apiRequest<ApiItem<unknown>>(`/groups/${group.id}`, {
        method: "PUT",
        token: token ?? undefined,
        body: JSON.stringify(groupPayload(group)),
      });
      await refresh();
      return normalizeGroup(response.data);
    },
    remove: async (id: string) => {
      await apiRequest<null>(`/groups/${id}`, {
        method: "DELETE",
        token: token ?? undefined,
      });
      await refresh();
    },
    addMember: async (groupId: string, candidateId: string) => {
      const response = await apiRequest<ApiItem<unknown>>(`/groups/${groupId}/members`, {
        method: "POST",
        token: token ?? undefined,
        body: JSON.stringify({ candidateId }),
      });
      await refresh();
      return normalizeGroup(response.data);
    },
    removeMember: async (groupId: string, candidateId: string) => {
      const response = await apiRequest<ApiItem<unknown>>(`/groups/${groupId}/members/${candidateId}`, {
        method: "DELETE",
        token: token ?? undefined,
      });
      await refresh();
      return normalizeGroup(response.data);
    },
    setAttendance: async (groupId: string, candidateId: string, present: boolean) => {
      const response = await apiRequest<ApiItem<unknown>>(`/groups/${groupId}/attendance`, {
        method: "PATCH",
        token: token ?? undefined,
        body: JSON.stringify({
          candidateId,
          present,
          date: new Date().toISOString(),
        }),
      });
      await refresh();
      return normalizeGroup(response.data);
    },
  };
}
