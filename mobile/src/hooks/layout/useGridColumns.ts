import { useWindowDimensions } from "react-native";
import { useTheme } from "@/theme/useTheme";

/** Width inside `Screen`: the window minus both side gutters. */
export function useContentWidth(): number {
  const { spacing } = useTheme();
  return useWindowDimensions().width - spacing.gutter * 2;
}

/** Column width of a `columns`-wide grid that fills the content width with `gap` between columns. */
export function useColumnWidth(columns: number, gap: number): number {
  return Math.floor((useContentWidth() - gap * (columns - 1)) / columns);
}
