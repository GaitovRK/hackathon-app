import { briefForItem } from "./useStyleItem";

describe("briefForItem", () => {
  it("uses the first occasion tag and the item's own formality", () => {
    expect(briefForItem({ id: "i1", occasions: ["date", "work"], formality: 4 })).toMatchObject({ anchorItemId: "i1", occasion: "date", vibe: "sharp", formality: 4 });
    expect(briefForItem({ id: "i1", occasions: ["work"], formality: 3 }).vibe).toBe("relaxed");
  });

  it("falls back to casual for an item without occasions", () => {
    expect(briefForItem({ id: "i1", occasions: [], formality: 2 }).occasion).toBe("casual");
  });
});
