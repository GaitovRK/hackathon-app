import { StyleSheet, View } from "react-native";
import { ItemTile } from "@/components/Items/ItemTile";
import { useColumnWidth } from "@/hooks/layout/useGridColumns";
import type { Item } from "@/services/api/types";
import { useTheme } from "@/theme/useTheme";

const COLUMNS = 3;

type Props = { items: Item[]; onOpenItem: (item: Item) => void };

/** 3-column grid of labelled cutout tiles (board option A); fills the page between the `Screen` gutters. */
export function ClosetGrid({ items, onOpenItem }: Props) {
  const { spacing } = useTheme();
  const size = useColumnWidth(COLUMNS, spacing.sm);
  return (
    <View testID="closet-grid" style={[styles.grid, { gap: spacing.sm }]}>
      {items.map((item) => (
        <ItemTile key={item.id} testID={`item-${item.id}`} garment={item} size={size} label onPress={() => onOpenItem(item)} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({ grid: { flexDirection: "row", flexWrap: "wrap" } });
