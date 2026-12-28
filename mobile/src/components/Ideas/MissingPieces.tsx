import { StyleSheet, Text, View } from "react-native";
import { ButtonPrimary } from "@/components/Buttons/ButtonPrimary";
import { ButtonSecondary } from "@/components/Buttons/ButtonSecondary";
import { t, type MessageKey } from "@/i18n/t";
import type { ItemCategory } from "@/services/api/types";
import { displayStyle, useTheme } from "@/theme/useTheme";

type Props = { missing: ItemCategory[]; name: string; onAddPhoto: () => void; onAddBasics: () => void };

/** "Style this" with too few clothes: what to add first ("Add a top and shoes to style this"). */
export function MissingPieces({ missing, name, onAddPhoto, onAddBasics }: Props) {
  const { colors, spacing, fontSize, fontFamily } = useTheme();
  const pieces = missing.map((c) => t(`ideas.missing.${c}` as MessageKey)).join(t("ideas.missing.and"));
  return (
    <View testID="ideas-missing" style={{ gap: spacing.md, paddingTop: spacing.xl }}>
      <Text style={[displayStyle(34, colors.ink), styles.center]}>{t("ideas.missing.title", { pieces })}</Text>
      <Text style={[styles.center, { color: colors.muted, fontSize: fontSize.md, fontFamily: fontFamily.body, paddingBottom: spacing.sm }]}>{t("ideas.missing.body", { name })}</Text>
      <ButtonPrimary testID="ideas-add-photo" label={t("ideas.missing.photo")} onPress={onAddPhoto} />
      <ButtonSecondary testID="ideas-add-basics" label={t("ideas.missing.basics")} onPress={onAddBasics} />
    </View>
  );
}

const styles = StyleSheet.create({ center: { textAlign: "center" } });
