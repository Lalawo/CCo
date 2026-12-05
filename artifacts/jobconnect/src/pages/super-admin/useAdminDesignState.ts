import { useCallback, useEffect, useRef, useState, type Dispatch, type SetStateAction } from "react";

type Initial<T> = { state: T; error: string | null };

export function useAdminDesignState<T>(
  moduleId: string,
  makeInitial: () => T,
  isValid: (value: unknown) => value is T,
): { state: T; setState: Dispatch<SetStateAction<T>>; reset: () => void; storageError: string | null } {
  const key = `careerconnect:admin-design:${moduleId}:v1`;
  const factory = useRef(makeInitial);
  const [initial] = useState<Initial<T>>(() => {
    try {
      const raw = localStorage.getItem(key);
      if (!raw) return { state: makeInitial(), error: null };
      const saved: unknown = JSON.parse(raw);
      if (typeof saved !== "object" || saved === null ||
        !("version" in saved) || saved.version !== 1 ||
        !("data" in saved) || !isValid(saved.data)) {
        return { state: makeInitial(), error: "Bản thiết kế đã lưu không còn phù hợp. Đang hiển thị mẫu ban đầu; bạn có thể khôi phục mẫu hoặc bắt đầu chỉnh sửa lại." };
      }
      return { state: saved.data, error: null };
    } catch {
      return { state: makeInitial(), error: "Không đọc được bản thiết kế đã lưu trên trình duyệt. Đang hiển thị mẫu ban đầu." };
    }
  });
  const [state, setStateRaw] = useState(initial.state);
  const [dirty, setDirty] = useState(false);
  const [storageError, setStorageError] = useState(initial.error);
  const setState: Dispatch<SetStateAction<T>> = useCallback((next: SetStateAction<T>) => {
    setStateRaw(next);
    setDirty(true);
  }, []);
  const reset = useCallback(() => {
    setStateRaw(factory.current());
    setDirty(true);
  }, []);
  useEffect(() => {
    if (!dirty) return;
    try {
      localStorage.setItem(key, JSON.stringify({ version: 1, data: state }));
      setStorageError(null);
    } catch {
      setStorageError("Không lưu được thay đổi trên trình duyệt. Bạn vẫn có thể thử thao tác, nhưng thay đổi có thể mất khi tải lại trang.");
    }
  }, [dirty, key, state]);
  return { state, setState, reset, storageError };
}