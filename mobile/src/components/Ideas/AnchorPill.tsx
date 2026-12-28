import { StyleSheet, Text, View } from "react-native";
import { GarmentCutout, type TileGarment } from "@/components/Items/ItemTile";
import { t, type MessageKey } from "@/i18n/t";
import type { Occasion } from "@/services/api/types";
import { useTheme } from "@/theme/useTheme";

type Props = { garment: TileGarment; occasion: Occasion };

/** "Built around this": the picked garment above its ideas, in place of the brief. */
export function AnchorPill({ garment, occasion }: Props) {
  const { colors, radius, spacing, fontSize, fontFamily, block } = useTheme();
  return (
    <View
      testID="ideas-anchor"
      style={[styles.row, { gap: spacing.md, borderRadius: radius.full, borderWidth: 1, borderColor: colors.borderSoft, padding: spacing.sm, paddingRight: spacing.lg }]}
    >
      <View style={[styles.center, { width: block.iconButton, height: block.iconButton, borderRadius: radius.full, backgroundColor: colors.tile }]}>
        <GarmentCutout garment={garment} size={Math.round(block.iconButton * 0.72)} />
      </View>
      <View style={styles.flex}>
        <Text numberOfLines={1} style={{ color: colors.foreground, fontSize: fontSize.md, fontFamily: fontFamily.bodyBold }}>
          {garment.name}
        </Text>
        <Text style={{ color: colors.muted, fontSize: fontSize.xs, fontFamily: fontFamily.bodySemibold }}>
          {t("ideas.builtAround", { occasion: t(`occasion.${occasion}` as MessageKey) })}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({ row: { flexDirection: "row", alignItems: "center" }, center: { alignItems: "center", justifyContent: "center" }, flex: { flex: 1 } });
