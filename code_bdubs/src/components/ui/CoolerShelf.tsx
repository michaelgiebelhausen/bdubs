// The flex centerpiece (TASK-035, design.md § cooler-shelf): six coolers,
// thermometer fills, tier badges. Flat decal energy, buoy-yellow accents.
import { useQuery } from "@tanstack/react-query";
import { StyleSheet, Text, View } from "react-native";
import { supabase } from "../../lib/supabase";
import { strings } from "../../lib/strings";
import { color, font, radius, space, text } from "../../theme";
import type { Cooler } from "../../types/database";

const COOLERS: { key: Cooler; icon: string; label: string }[] = [
  { key: "tow", icon: "🛥️", label: strings.coolers.tow },
  { key: "wrench", icon: "🔧", label: strings.coolers.wrench },
  { key: "gas", icon: "⛽", label: strings.coolers.gas },
  { key: "shuttle", icon: "👯", label: strings.coolers.shuttle },
  { key: "dd", icon: "🫡", label: strings.coolers.dd },
  { key: "scout", icon: "⚠️", label: strings.coolers.scout },
];

export function tierFor(total: number): string | null {
  if (total >= 96) return strings.coolers.tiers.keg;
  if (total >= 24) return strings.coolers.tiers.case;
  if (total >= 6) return strings.coolers.tiers.sixPack;
  return null;
}

export function useCoolerTotals(profileId: string) {
  return useQuery({
    queryKey: ["coolers", profileId],
    queryFn: async (): Promise<Record<Cooler, number>> => {
      const { data, error } = await supabase
        .from("beer_awards")
        .select("cooler, amount")
        .eq("profile_id", profileId);
      if (error) throw error;
      const totals = { tow: 0, wrench: 0, gas: 0, shuttle: 0, dd: 0, scout: 0 } as Record<Cooler, number>;
      for (const row of data ?? []) totals[row.cooler as Cooler] += row.amount;
      return totals;
    },
  });
}

export function CoolerShelf({ profileId }: { profileId: string }) {
  const { data: totals } = useCoolerTotals(profileId);
  const grandTotal = totals ? Object.values(totals).reduce((a, b) => a + b, 0) : 0;

  return (
    <View style={styles.shelf}>
      <View style={styles.headerRow}>
        <Text style={text.heading}>Coolers</Text>
        <Text style={text.data}>🍺 {grandTotal}</Text>
      </View>
      <View style={styles.grid}>
        {COOLERS.map((c) => {
          const total = totals?.[c.key] ?? 0;
          const tier = tierFor(total);
          const fill = Math.min(1, total / 96); // keg = full
          return (
            <View key={c.key} style={styles.cooler} accessibilityLabel={`${c.label}: ${total} beers`}>
              <View style={styles.fillTrack}>
                <View style={[styles.fill, { height: `${Math.max(fill * 100, total > 0 ? 8 : 0)}%` }]} />
                <Text style={styles.icon}>{c.icon}</Text>
              </View>
              <Text style={styles.count}>{total}</Text>
              {tier ? (
                <View style={styles.tierBadge}>
                  <Text style={styles.tierText}>{tier}</Text>
                </View>
              ) : null}
            </View>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  shelf: { gap: space.m },
  headerRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: space.m },
  cooler: { width: 96, alignItems: "center", gap: space.xs },
  fillTrack: {
    width: 72,
    height: 72,
    borderRadius: radius.card,
    borderWidth: 2,
    borderColor: color.ink,
    backgroundColor: color.bone,
    overflow: "hidden",
    alignItems: "center",
    justifyContent: "center",
  },
  fill: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: color.buoyYellow,
  },
  icon: { fontSize: 28 },
  count: { fontFamily: font.mono, fontSize: 16, color: color.ink },
  tierBadge: {
    backgroundColor: color.buoyYellow,
    borderRadius: radius.chip,
    paddingHorizontal: space.s,
    paddingVertical: 2,
  },
  tierText: { fontFamily: font.displayItalic, fontSize: 11, color: color.ink },
});
