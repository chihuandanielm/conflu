// Two tabs (audit 2026-12-09 jkno-02): a goal marked done in one tab was lost when a second, stale tab saved its own
// copy. The app now listens for changes another tab makes to its keys and reloads them before it writes again.
import { act, renderHook } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { useOtherTabChanges } from "./storage.ts";

const fire = (key: string | null) => window.dispatchEvent(new StorageEvent("storage", { key, storageArea: window.localStorage }));

describe("changes made in another tab", () => {
  it("call back for the watched key, for a full clear, and never for other keys", () => {
    const cb = vi.fn();
    const { unmount } = renderHook(() => useOtherTabChanges("cpm.plan.v1", cb));
    act(() => fire("cpm.plan.v1"));
    act(() => fire("cpm.steps.v1"));
    act(() => fire(null)); // localStorage.clear() in another tab
    expect(cb).toHaveBeenCalledTimes(2);
    unmount();
    act(() => fire("cpm.plan.v1"));
    expect(cb).toHaveBeenCalledTimes(2);
  });
});
