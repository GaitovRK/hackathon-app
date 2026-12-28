import { render, screen } from "@testing-library/react-native";
import { StyleSheet } from "react-native";
import { closetMockItems } from "@/dev/previews";
import { ClosetGrid } from "./ClosetGrid";

jest.mock("react-native/Libraries/Utilities/useWindowDimensions", () => ({ __esModule: true, default: () => ({ width: 390, height: 844, scale: 3, fontScale: 1 }) }));

it("three tiles span the page between the gutters", async () => {
  await render(<ClosetGrid items={closetMockItems} onOpenItem={() => undefined} />);
  const { width } = StyleSheet.flatten(screen.getByTestId(`item-${closetMockItems[0].id}`).props.style);
  const { gap } = StyleSheet.flatten(screen.getByTestId("closet-grid").props.style);
  // 390 - 2 × 20 = 350; under one point per column is lost to rounding.
  expect(width * 3 + gap * 2).toBeLessThanOrEqual(350);
  expect(width * 3 + gap * 2).toBeGreaterThan(347);
});
