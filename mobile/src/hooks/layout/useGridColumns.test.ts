import { renderHook } from "@testing-library/react-native";
import { spacing } from "@/theme/tokens";
import { useColumnWidth, useContentWidth } from "./useGridColumns";

const mockWindow = { width: 390, height: 844, scale: 3, fontScale: 1 };
jest.mock("react-native/Libraries/Utilities/useWindowDimensions", () => ({ __esModule: true, default: () => mockWindow }));

describe("grid columns", () => {
  it.each([320, 375, 390, 393, 430])("fill the page between the gutters at %i pt", async (width) => {
    mockWindow.width = width;
    const content = (await renderHook(() => useContentWidth())).result.current;
    expect(content).toBe(width - spacing.gutter * 2);
    for (const columns of [2, 3]) {
      const column = (await renderHook(() => useColumnWidth(columns, spacing.sm))).result.current;
      const used = column * columns + spacing.sm * (columns - 1);
      expect(used).toBeLessThanOrEqual(content);
      expect(content - used).toBeLessThan(columns);
    }
  });
});
