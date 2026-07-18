import { useCallback } from "react";
import { useLocalStorage } from "./useLocalStorage";

type Entity = {
  id: string;
};

export function useCrudStorage<T extends Entity>(key: string, initialValue: T[]) {
  const [items, setItems] = useLocalStorage<T[]>(key, initialValue);

  const create = useCallback(
    (item: T) => {
      setItems((current) => [item, ...current]);
    },
    [setItems],
  );

  const update = useCallback(
    (id: string, patch: Partial<T>) => {
      setItems((current) =>
        current.map((item) => (item.id === id ? { ...item, ...patch } : item)),
      );
    },
    [setItems],
  );

  const replace = useCallback(
    (item: T) => {
      setItems((current) => current.map((existing) => (existing.id === item.id ? item : existing)));
    },
    [setItems],
  );

  const remove = useCallback(
    (id: string) => {
      setItems((current) => current.filter((item) => item.id !== id));
    },
    [setItems],
  );

  return {
    items,
    setItems,
    create,
    update,
    replace,
    remove,
  };
}
