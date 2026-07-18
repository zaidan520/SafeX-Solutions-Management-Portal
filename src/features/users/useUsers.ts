import { useCallback, useEffect, useState } from "react";
import { apiRequest } from "../../lib/api";
import { normalizeManagedUser, type ApiItem, type ApiList } from "../../lib/apiTransforms";
import type { ManagedUser, Role } from "../../lib/types";

export function useUsers(token: string | null) {
  const [items, setItems] = useState<ManagedUser[]>([]);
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
      const response = await apiRequest<ApiList<unknown>>("/users", { token });
      setItems(response.data.map(normalizeManagedUser));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load users");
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
    changeRole: async (id: string, role: Role) => {
      const response = await apiRequest<ApiItem<unknown>>(`/users/${id}/role`, {
        method: "PATCH",
        token: token ?? undefined,
        body: JSON.stringify({ role }),
      });
      await refresh();
      return normalizeManagedUser(response.data);
    },
    changeStatus: async (id: string, active: boolean) => {
      const response = await apiRequest<ApiItem<unknown>>(`/users/${id}/status`, {
        method: "PATCH",
        token: token ?? undefined,
        body: JSON.stringify({ active }),
      });
      await refresh();
      return normalizeManagedUser(response.data);
    },
  };
}
