import { useCallback, useEffect, useState } from "react";
import { apiRequest } from "../../lib/api";
import {
  announcementPayload,
  normalizeAnnouncement,
  type ApiItem,
  type ApiList,
} from "../../lib/apiTransforms";
import type { Announcement } from "../../lib/types";

export function useAnnouncements(token: string | null) {
  const [items, setItems] = useState<Announcement[]>([]);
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
      const response = await apiRequest<ApiList<unknown>>("/announcements", { token });
      setItems(response.data.map(normalizeAnnouncement));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load announcements");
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
    create: async (announcement: Announcement) => {
      const response = await apiRequest<ApiItem<unknown>>("/announcements", {
        method: "POST",
        token: token ?? undefined,
        body: JSON.stringify(announcementPayload(announcement)),
      });
      await refresh();
      return normalizeAnnouncement(response.data);
    },
    remove: async (id: string) => {
      await apiRequest<null>(`/announcements/${id}`, {
        method: "DELETE",
        token: token ?? undefined,
      });
      await refresh();
    },
  };
}
