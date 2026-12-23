import { useEffect, useRef, useState } from "react";
import type { EditorPayload } from "@/recruitment/admission-editor";

export type StepProps = { schoolId: number; data: EditorPayload; onDirty: (dirty: boolean) => void; onNext: () => void };

/**
 * Bản nháp của một bước. Bước khác lưu xong thì dữ liệu máy chủ đổi: bước đang sạch nhận bản mới, bước đang sửa dở giữ nguyên
 * những gì người dùng đang gõ. `commit` chỉ coi là đã lưu nếu trong lúc gửi không ai gõ thêm.
 */
export function useDraft<T>(server: T, version: string, onDirty: (dirty: boolean) => void) {
  const [draft, setDraft] = useState(server);
  const [dirty, setDirty] = useState(false);
  const edits = useRef(0);
  const latest = useRef(server);
  latest.current = server;
  const applied = useRef(version);
  // Vừa lưu xong mà bản mới của máy chủ chưa tới thì giữ bản đang có, không nháy về bản cũ.
  useEffect(() => { if (!dirty && applied.current !== version) { applied.current = version; setDraft(latest.current); } }, [version, dirty]);
  useEffect(() => { onDirty(dirty); }, [dirty]); // eslint-disable-line react-hooks/exhaustive-deps
  const set = (next: T) => { edits.current++; setDraft(next); setDirty(true); };
  const commit = async (send: () => Promise<unknown>) => {
    const at = edits.current;
    await send();
    if (edits.current === at) setDirty(false);
  };
  return { draft, set, dirty, commit };
}
