import { useState, useCallback, useRef } from 'react';

interface UseOptimisticMutationOptions<T> {
  items: T[];
  setItems: React.Dispatch<React.SetStateAction<T[]>>;
  getId: (item: T) => string;
  onFeedback: (message: string, severity: 'success' | 'error') => void;
}

interface UseOptimisticMutationResult<T> {
  optimisticCreate: (
    tempItem: T,
    apiCall: () => Promise<T>,
    successMessage: string
  ) => Promise<T | null>;
  optimisticUpdate: (
    id: string,
    updates: Partial<T>,
    apiCall: () => Promise<T>,
    successMessage: string
  ) => Promise<T | null>;
  optimisticDelete: (
    id: string,
    apiCall: () => Promise<void>,
    successMessage: string
  ) => Promise<boolean>;
  isMutating: boolean;
}

export function useOptimisticMutation<T>({
  items,
  setItems,
  getId,
  onFeedback,
}: UseOptimisticMutationOptions<T>): UseOptimisticMutationResult<T> {
  const [isMutating, setIsMutating] = useState(false);
  const itemsRef = useRef(items);
  itemsRef.current = items;

  const optimisticCreate = useCallback(
    async (
      tempItem: T,
      apiCall: () => Promise<T>,
      successMessage: string
    ): Promise<T | null> => {
      const snapshot = [...itemsRef.current];
      const tempId = getId(tempItem);

      setIsMutating(true);
      setItems(prev => [...prev, tempItem]);

      try {
        const serverItem = await apiCall();
        setItems(prev =>
          prev.map(item => (getId(item) === tempId ? serverItem : item))
        );
        onFeedback(successMessage, 'success');
        return serverItem;
      } catch (error) {
        setItems(snapshot);
        const msg = error instanceof Error ? error.message : 'Operation failed';
        onFeedback(msg, 'error');
        return null;
      } finally {
        setIsMutating(false);
      }
    },
    [setItems, getId, onFeedback]
  );

  const optimisticUpdate = useCallback(
    async (
      id: string,
      updates: Partial<T>,
      apiCall: () => Promise<T>,
      successMessage: string
    ): Promise<T | null> => {
      const snapshot = [...itemsRef.current];

      setIsMutating(true);
      setItems(prev =>
        prev.map(item =>
          getId(item) === id ? { ...item, ...updates } : item
        )
      );

      try {
        const serverItem = await apiCall();
        setItems(prev =>
          prev.map(item => (getId(item) === id ? serverItem : item))
        );
        onFeedback(successMessage, 'success');
        return serverItem;
      } catch (error) {
        setItems(snapshot);
        const msg = error instanceof Error ? error.message : 'Operation failed';
        onFeedback(msg, 'error');
        return null;
      } finally {
        setIsMutating(false);
      }
    },
    [setItems, getId, onFeedback]
  );

  const optimisticDelete = useCallback(
    async (
      id: string,
      apiCall: () => Promise<void>,
      successMessage: string
    ): Promise<boolean> => {
      const snapshot = [...itemsRef.current];

      setIsMutating(true);
      setItems(prev => prev.filter(item => getId(item) !== id));

      try {
        await apiCall();
        onFeedback(successMessage, 'success');
        return true;
      } catch (error) {
        setItems(snapshot);
        const msg = error instanceof Error ? error.message : 'Operation failed';
        onFeedback(msg, 'error');
        return false;
      } finally {
        setIsMutating(false);
      }
    },
    [setItems, getId, onFeedback]
  );

  return { optimisticCreate, optimisticUpdate, optimisticDelete, isMutating };
}
