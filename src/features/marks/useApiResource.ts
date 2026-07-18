import { useCallback, useEffect, useState } from "react";
import { apiRequest } from "../../lib/api";
import { profilePayload, type ApiItem, type ApiList } from "../../lib/apiTransforms";

type Entity = { id: string };

export function useApiResource<T extends Entity>(
  token: string | null,
  path: string,
  normalize: (value: unknown) => T,
) {
  const [items, setItems] = useState<T[]>([]);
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
      const response = await apiRequest<ApiList<unknown>>(path, { token });
      setItems(response.data.map(normalize));
    } catch (err) {
      setError(err instanceof Error ? err.message : `Failed to load ${path}`);
    } finally {
      setLoading(false);
    }
  }, [normalize, path, token]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  return {
    items,
    loading,
    error,
    refresh,
    create: async (item: T) => {
      const response = await apiRequest<ApiItem<unknown>>(path, {
        method: "POST",
        token: token ?? undefined,
        body: JSON.stringify(profilePayload(item)),
      });
      await refresh();
      return normalize(response.data);
    },
    replace: async (item: T) => {
      const response = await apiRequest<ApiItem<unknown>>(`${path}/${item.id}`, {
        method: "PUT",
        token: token ?? undefined,
        body: JSON.stringify(profilePayload(item)),
      });
      await refresh();
      return normalize(response.data);
    },
    remove: async (id: string) => {
      await apiRequest<null>(`${path}/${id}`, { method: "DELETE", token: token ?? undefined });
      await refresh();
    },
  };
}
