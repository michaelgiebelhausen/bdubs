// The product: the live lake map (TASK-016/017/018/021/025 + Phase 4 layers:
// green story pins, help pins, hazards, business pins, ride entries, Dock Me).
import { useMemo, useRef, useState } from "react";
import { Alert, Linking, Pressable, StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";
import Mapbox from "@rnmapbox/maps";
import Ionicons from "@expo/vector-icons/Ionicons";
import { SafeAreaView } from "react-native-safe-area-context";
import { LakeMap } from "../../components/map/LakeMap";
import { StatusStrip } from "../../components/map/StatusStrip";
import { MemberSheet } from "../../components/map/MemberSheet";
import { NavCard } from "../../components/map/NavCard";
import { Pill911 } from "../../components/ui/Pill911";
import { useLiveSession } from "../../hooks/useLiveSession";
import { useLakePins, useSquadmateIds, type Pin } from "../../hooks/useLakePins";
import { useOpenHelpRequests, useCreateHelpRequest, useFlushHelpQueue } from "../../hooks/useHelpRequests";
import { useLakeStories, useHazards, useBusinessPins, useAddHazard, greenSpots, spotKey } from "../../hooks/useScene";
import { useIncomingRideRequests } from "../../hooks/useRides";
import { useProfile } from "../../hooks/useProfile";
import { useSession } from "../../hooks/useSession";
import { strings } from "../../lib/strings";
import type { LatLng } from "../../lib/geo";
import { color, font, radius, shadow, space, text, touch } from "../../theme";

const BUSINESS_ICON: Record<string, string> = {
  gas_dock: "⛽", marina: "⚓", restaurant: "🍽️", service: "🔧",
};

export default function MapHome() {
  const router = useRouter();
  const { userId } = useSession();
  const { profile } = useProfile();
  const lakeId = profile?.home_lake_id ?? null;
  const { live, setSail, dock, updateSwitches } = useLiveSession();
  const [friendsOnly, setFriendsOnly] = useState(false);
  const squadmateIds = useSquadmateIds();
  const { pins, delayed, isLoading } = useLakePins(lakeId, friendsOnly, squadmateIds);
  const { requests: helpRequests } = useOpenHelpRequests(lakeId);
  const { data: stories = [] } = useLakeStories(lakeId);
  const { data: hazards = [] } = useHazards(lakeId);
  const { data: businesses = [] } = useBusinessPins(lakeId);
  const { data: incomingRides = [] } = useIncomingRideRequests();
  const addHazard = useAddHazard();
  const createHelp = useCreateHelpRequest();
  useFlushHelpQueue(); // offline help queue drains here (TASK-059)

  const [selected, setSelected] = useState<Pin | null>(null);
  const [navTarget, setNavTarget] = useState<{ to: LatLng; label: string } | null>(null);
  const cameraRef = useRef<Mapbox.Camera>(null);

  const myPosition: LatLng | null =
    live && live.lat !== null && live.lng !== null ? { lat: live.lat, lng: live.lng } : null;

  const green = useMemo(() => greenSpots(stories), [stories]);

  const pinGeoJSON = useMemo(
    () => ({
      type: "FeatureCollection" as const,
      features: pins
        .filter((p) => p.profile_id !== userId)
        .map((p) => ({
          type: "Feature" as const,
          id: p.id,
          geometry: { type: "Point" as const, coordinates: [p.lng!, p.lat!] },
          properties: {
            sessionId: p.id,
            intent: p.intent,
            fresh: green.has(spotKey(p.lat!, p.lng!)),
          },
        })),
    }),
    [pins, userId, green],
  );

  const helpGeoJSON = useMemo(
    () => ({
      type: "FeatureCollection" as const,
      features: helpRequests.map((r) => ({
        type: "Feature" as const,
        id: r.id,
        geometry: { type: "Point" as const, coordinates: [r.lng, r.lat] },
        properties: { requestId: r.id, claimed: r.status === "claimed" },
      })),
    }),
    [helpRequests],
  );

  function onPinPress(e: { features?: GeoJSON.Feature[] }) {
    const feature = e.features?.[0];
    if (!feature) return;
    const props = feature.properties as { cluster?: boolean; sessionId?: string } | null;
    const coords = (feature.geometry as GeoJSON.Point).coordinates;
    if (props?.cluster) {
      cameraRef.current?.setCamera({ centerCoordinate: coords, zoomLevel: 13.5, animationDuration: 400 });
      return;
    }
    const pin = pins.find((p) => p.id === props?.sessionId);
    if (pin) setSelected(pin);
  }

  function onHelpPress(e: { features?: GeoJSON.Feature[] }) {
    const props = e.features?.[0]?.properties as { requestId?: string } | null;
    if (props?.requestId) router.push(`/help/${props.requestId}`);
  }

  function onLongPress(lat: number, lng: number) {
    if (!live || !lakeId) return; // hazards only while live (RLS-enforced too)
    Alert.alert(strings.hazard.title, strings.hazard.disclaimer, [
      ...(["shallow", "debris", "rocks"] as const).map((kind) => ({
        text: strings.hazard.kinds[kind],
        onPress: () => addHazard.mutate({ lat, lng, kind, lakeId }),
      })),
      { text: strings.common.cancel, style: "cancel" as const },
    ]);
  }

  function openBusiness(b: (typeof businesses)[number]) {
    Alert.alert(
      `${BUSINESS_ICON[b.category] ?? ""} ${b.name}`,
      b.blurb ?? "",
      [
        ...(b.phone ? [{ text: "Call", onPress: () => Linking.openURL(`tel:${b.phone}`) }] : []),
        ...(b.link_url ? [{ text: "Website", onPress: () => Linking.openURL(b.link_url!) }] : []),
        { text: strings.common.ok, style: "cancel" as const },
      ],
    );
  }

  async function dockMe() {
    try {
      const result = await createHelp.mutateAsync({ type: "dock_me" });
      if ("requestId" in result && result.requestId) router.push(`/help/${result.requestId}`);
      else Alert.alert(strings.dockMe.sent);
    } catch (e) {
      Alert.alert(strings.common.genericError, (e as Error).message);
    }
  }

  return (
    <View style={styles.screen}>
      <LakeMap onLongPress={onLongPress}>
        <Mapbox.Camera ref={cameraRef} />

        {/* Members + clusters; green ring = fresh scene (design.md § pins) */}
        <Mapbox.ShapeSource id="member-pins" shape={pinGeoJSON} cluster clusterRadius={44} onPress={onPinPress}>
          <Mapbox.CircleLayer
            id="cluster-circle"
            filter={["has", "point_count"]}
            style={{ circleColor: color.hull, circleRadius: 17, circleStrokeWidth: 2.5, circleStrokeColor: color.bone }}
          />
          <Mapbox.SymbolLayer
            id="cluster-count"
            filter={["has", "point_count"]}
            style={{ textField: ["get", "point_count_abbreviated"], textSize: 15, textColor: color.bone, textAllowOverlap: true }}
          />
          <Mapbox.CircleLayer
            id="member-circle"
            filter={["!", ["has", "point_count"]]}
            style={{
              circleColor: color.hull,
              circleRadius: 9,
              circleStrokeWidth: 3,
              circleStrokeColor: [
                "case",
                ["get", "fresh"], color.sceneGreen,
                ["==", ["get", "intent"], "sober_captain"], color.teal,
                color.bone,
              ],
            }}
          />
        </Mapbox.ShapeSource>

        {/* Open help requests — orange, urgent, tap to claim (FR-009) */}
        <Mapbox.ShapeSource id="help-pins" shape={helpGeoJSON} onPress={onHelpPress}>
          <Mapbox.CircleLayer
            id="help-circle"
            style={{
              circleColor: color.orange,
              circleRadius: 13,
              circleStrokeWidth: 2.5,
              circleStrokeColor: ["case", ["get", "claimed"], color.teal, color.bone],
            }}
          />
        </Mapbox.ShapeSource>

        {/* Hazards — community-marked, not a chart (FR-021) */}
        {hazards.map((h) => (
          <Mapbox.PointAnnotation
            key={h.id}
            id={`hazard-${h.id}`}
            coordinate={[h.lng, h.lat]}
            onSelected={() =>
              Alert.alert(`⚠️ ${strings.hazard.kinds[h.kind] ?? h.kind}`, `${h.note ?? ""}\n\n${strings.hazard.disclaimer}`)
            }
          >
            <View style={styles.hazardPin}>
              <Text style={styles.hazardGlyph}>⚠️</Text>
            </View>
          </Mapbox.PointAnnotation>
        ))}

        {/* Business pins — squares are places, circles are people (design.md) */}
        {businesses.map((b) => (
          <Mapbox.PointAnnotation key={b.id} id={`biz-${b.id}`} coordinate={[b.lng, b.lat]} onSelected={() => openBusiness(b)}>
            <View style={styles.bizPin}>
              <Text style={styles.bizGlyph}>{BUSINESS_ICON[b.category] ?? "🏪"}</Text>
            </View>
          </Mapbox.PointAnnotation>
        ))}
      </LakeMap>

      <SafeAreaView style={styles.topChrome} pointerEvents="box-none">
        {live ? (
          <StatusStrip
            session={live}
            onChange={(patch) => updateSwitches.mutate(patch)}
            friendsOnly={friendsOnly}
            onToggleFriends={() => setFriendsOnly((f) => !f)}
            delayed={delayed}
          />
        ) : null}
        {live?.intent === "looking_for_ride" ? (
          <Pressable style={styles.rideChip} onPress={() => router.push("/ride/browse")}>
            <Text style={styles.rideChipText}>🛥️ Boats with seats →</Text>
          </Pressable>
        ) : null}
        {live?.intent === "looking_for_crew" && incomingRides.length > 0 ? (
          <Pressable style={styles.rideChip} onPress={() => router.push("/ride/requests")}>
            <Text style={styles.rideChipText}>👋 {incomingRides.length} crew request{incomingRides.length === 1 ? "" : "s"} →</Text>
          </Pressable>
        ) : null}
      </SafeAreaView>

      {!live ? (
        <View style={styles.setSailOverlay} pointerEvents="box-none">
          <Pressable
            style={styles.setSailButton}
            onPress={() => setSail.mutate()}
            accessibilityRole="button"
            accessibilityLabel="Set sail — go live on the map"
          >
            <Text style={styles.setSailText}>{setSail.isPending ? "…" : strings.map.setSail}</Text>
          </Pressable>
          {isLoading ? <Text style={[text.caption, styles.finding]}>{strings.map.finding}</Text> : null}
        </View>
      ) : null}

      <View style={styles.fabStack} pointerEvents="box-none">
        {live ? (
          <>
            <Pressable
              style={[styles.fab, styles.helpFab]}
              onPress={() => router.push("/help/new")}
              accessibilityRole="button"
              accessibilityLabel="Need help"
            >
              <Ionicons name="help-buoy" size={30} color={color.bone} />
            </Pressable>
            <Pressable
              style={[styles.fab, styles.cameraFab]}
              onPress={() => router.push("/story/new")}
              accessibilityRole="button"
              accessibilityLabel="Post the scene"
            >
              <Ionicons name="camera" size={26} color={color.ink} />
            </Pressable>
            <Pressable style={styles.dockMeChip} onPress={dockMe} accessibilityRole="button">
              <Text style={styles.dockMeText}>{strings.dockMe.button}</Text>
            </Pressable>
            <Pressable style={styles.dockChip} onPress={() => dock.mutate()} accessibilityRole="button" accessibilityLabel="Dock — leave the map">
              <Text style={styles.dockText}>{strings.map.dock}</Text>
            </Pressable>
          </>
        ) : null}
      </View>

      <Pill911 />

      <MemberSheet
        pin={selected}
        onClose={() => setSelected(null)}
        onPointMeThere={(pin) => {
          setSelected(null);
          if (pin.lat !== null && pin.lng !== null) {
            setNavTarget({ to: { lat: pin.lat, lng: pin.lng }, label: pin.profile?.display_name ?? "That pin" });
          }
        }}
        onSeeScene={
          selected && selected.lat !== null && selected.lng !== null && green.has(spotKey(selected.lat, selected.lng))
            ? (pin) => {
                setSelected(null);
                router.push(`/story/${spotKey(pin.lat!, pin.lng!)}`);
              }
            : undefined
        }
      />

      {navTarget ? (
        <NavCard from={myPosition} to={navTarget.to} label={navTarget.label} onClose={() => setNavTarget(null)} />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: color.water },
  topChrome: { position: "absolute", top: 0, left: 0, right: 0, gap: space.s },
  setSailOverlay: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: "rgba(247,244,236,0.55)",
    alignItems: "center",
    justifyContent: "center",
    gap: space.m,
  },
  setSailButton: {
    minHeight: 72,
    paddingHorizontal: space.xxl,
    borderRadius: radius.button,
    backgroundColor: color.teal,
    alignItems: "center",
    justifyContent: "center",
    ...shadow.fab,
  },
  setSailText: { fontFamily: font.displayItalic, fontSize: 32, color: color.bone, textTransform: "uppercase" },
  finding: { color: color.inkSoft },
  fabStack: { position: "absolute", right: space.l, bottom: space.xl, alignItems: "flex-end", gap: space.m },
  fab: { width: touch.fab, height: touch.fab, borderRadius: touch.fab / 2, alignItems: "center", justifyContent: "center", ...shadow.fab },
  helpFab: { backgroundColor: color.orange },
  cameraFab: { backgroundColor: color.bone, borderWidth: 1, borderColor: color.line },
  dockMeChip: {
    minHeight: 40,
    paddingHorizontal: space.m,
    borderRadius: radius.chip,
    backgroundColor: color.bone,
    borderWidth: 1,
    borderColor: color.line,
    alignItems: "center",
    justifyContent: "center",
    ...shadow.card,
  },
  dockMeText: { fontFamily: font.bodyMedium, fontSize: 13, color: color.ink },
  dockChip: {
    minHeight: 44,
    paddingHorizontal: space.l,
    borderRadius: radius.chip,
    backgroundColor: color.bone,
    borderWidth: 2,
    borderColor: color.teal,
    alignItems: "center",
    justifyContent: "center",
    ...shadow.card,
  },
  dockText: { fontFamily: font.display, fontSize: 18, color: color.teal },
  rideChip: {
    alignSelf: "flex-start",
    marginLeft: space.m,
    backgroundColor: color.teal,
    borderRadius: radius.chip,
    paddingHorizontal: space.l,
    paddingVertical: space.s,
    ...shadow.card,
  },
  rideChipText: { fontFamily: font.bodySemi, fontSize: 14, color: color.bone },
  hazardPin: {
    width: 26,
    height: 26,
    borderRadius: 6,
    backgroundColor: color.buoyYellow,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1.5,
    borderColor: color.ink,
  },
  hazardGlyph: { fontSize: 13 },
  bizPin: {
    width: 24,
    height: 24,
    borderRadius: 6,
    backgroundColor: color.sand,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1.5,
    borderColor: color.ink,
  },
  bizGlyph: { fontSize: 12 },
});
