import { render, screen } from "@testing-library/react-native";
import { StyleSheet } from "react-native";
import { starterImageFor } from "@/content/starterImages";
import { GarmentCutout, ItemTile, type TileGarment } from "./ItemTile";

const tee: TileGarment = { name: "White t-shirt", category: "top", subcategory: "tshirt", primaryColor: "white", starterKey: "white-tee" };

const mockWindow = { width: 390, height: 844, scale: 3, fontScale: 1 };
jest.mock("react-native/Libraries/Utilities/useWindowDimensions", () => ({ __esModule: true, default: () => mockWindow }));

describe("GarmentCutout", () => {
  it("shows the bundled product cutout for a common starter basic", async () => {
    await render(<GarmentCutout garment={tee} />);
    expect(screen.getByLabelText("White t-shirt").props.source).toEqual(expect.anything());
    expect(starterImageFor("white-tee")).toBeDefined();
  });

  it("has no photo for unknown or missing keys", () => {
    expect(starterImageFor("not-a-starter")).toBeUndefined();
    expect(starterImageFor(null)).toBeUndefined();
  });

  it("covers the most common basics", () => {
    for (const key of ["white-tee", "black-tee", "blue-jeans", "white-sneakers", "white-oxford-shirt", "grey-hoodie", "black-midi-dress", "silver-watch", "black-oxfords", "floral-wrap-dress"]) expect(starterImageFor(key)).toBeDefined();
  });
});

describe("ItemTile label", () => {
  it.each([1, 2])("reserves two lines for a short name at font scale %i, so a row lines up", async (fontScale) => {
    mockWindow.fontScale = fontScale;
    await render(<ItemTile garment={tee} label />);
    const { lineHeight, minHeight } = StyleSheet.flatten(screen.getByText(tee.name).props.style);
    expect(minHeight).toBe(lineHeight * 2 * fontScale);
  });
});
