import { useRef, useState } from "react";
import { localDate, type IdeasRequest, type Item } from "@/services/api/types";
import { useAppDispatch } from "@/store";
import { useGenerateIdeasMutation } from "@/store/api";
import { ideasReceived } from "@/store/ideasSlice";

/** The brief for "Style this": the item's first occasion and its own formality, so no questions are asked. */
export function briefForItem(item: Pick<Item, "id" | "occasions" | "formality">): IdeasRequest {
  return {
    occasion: item.occasions[0] ?? "casual",
    vibe: item.formality >= 4 ? "sharp" : "relaxed",
    formality: item.formality,
    date: localDate(),
    anchorItemId: item.id,
  };
}

/** Builds ideas around one closet item and puts them in the ideas session. `style` resolves true when the ideas screen can open. */
export function useStyleItem() {
  const dispatch = useAppDispatch();
  const [generate, state] = useGenerateIdeasMutation();
  const request = useRef<{ abort: () => void } | null>(null);
  const [failed, setFailed] = useState(false);

  const style = async (item: Item): Promise<boolean> => {
    const brief = briefForItem(item);
    setFailed(false);
    const current = generate(brief);
    request.current = current;
    try {
      const result = await current.unwrap();
      if (request.current !== current) return false;
      dispatch(ideasReceived({ brief, result }));
      return true;
    } catch {
      if (request.current === current) setFailed(true);
      return false;
    }
  };

  /** The sheet was closed: drop a request in flight so the ideas screen doesn't open on its own. */
  const cancel = () => {
    request.current?.abort();
    request.current = null;
    state.reset();
    setFailed(false);
  };

  return { style, cancel, busy: state.isLoading, failed };
}
