// The Mapbox stage (TASK-010). NOTE: @rnmapbox/maps needs a custom dev client —
// Expo Go will never render this. `eas build --profile development`.
import { type ReactNode, useMemo } from "react";
import { StyleSheet, Text, View } from "react-native";
import Mapbox from "@rnmapbox/maps";
import { color, space, text } from "../../theme";
import { strings } from "../../lib/strings";

const token = process.env.EXPO_PUBLIC_MAPBOX_PUBLIC_TOKEN ?? "";
if (token) Mapbox.setAccessToken(token);

// Custom "bdubs-chart" Studio style (design.md § Map Style). Until it exists,
// Mapbox's Light style is the closest chart-flat stand-in.
const STYLE_URL = process.env.EXPO_PUBLIC_MAPBOX_STYLE_URL || Mapbox.StyleURL.Light;

// Lake Hartwell camera home (mirrors the lakes seed row; TASK-066 refines).
export const HARTWELL = { lat: 34.4531, lng: -82.8563, zoom: 11 };

type Props = {
  children?: ReactNode;
  onLongPress?: (lat: number, lng: number) => void;
  followUser?: boolean;
};

export function LakeMap({ children, onLongPress, followUser }: Props) {
  const camera = useMemo(
    () => ({ centerCoordinate: [HARTWELL.lng, HARTWELL.lat] as [number, number], zoomLevel: HARTWELL.zoom }),
    [],
  );

  if (!token) {
    return (
      <View style={styles.fallback}>
        <Text style={text.title}>No map token</Text>
        <Text style={[text.caption, styles.fallbackHint]}>
          Set EXPO_PUBLIC_MAPBOX_PUBLIC_TOKEN in .env — see .env.example.
        </Text>
      </View>
    );
  }

  return (
    <Mapbox.MapView
      style={styles.map}
      styleURL={STYLE_URL}
      logoEnabled={false}
      attributionPosition={{ bottom: 8, right: 8 }}
      scaleBarEnabled={false}
      onLongPress={(feature) => {
        const coords = (feature.geometry as GeoJSON.Point | undefined)?.coordinates;
        if (coords && onLongPress) onLongPress(coords[1], coords[0]);
      }}
    >
      <Mapbox.Camera
        defaultSettings={camera}
        followUserLocation={followUser}
        followZoomLevel={13}
      />
      <Mapbox.UserLocation visible showsUserHeadingIndicator />
      {children}
    </Mapbox.MapView>
  );
}

const styles = StyleSheet.create({
  map: { flex: 1 },
  fallback: {
    flex: 1,
    backgroundColor: color.water,
    alignItems: "center",
    justifyContent: "center",
    padding: space.xl,
    gap: space.s,
  },
  fallbackHint: { textAlign: "center" },
});

export { strings as mapStrings };
