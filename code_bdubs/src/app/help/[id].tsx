// Active Rescue — the converge screen, both roles (TASK-032/033/034).
// The most reassuring artifact in the product: watch the pins meet.
import { StyleSheet, Text, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import Mapbox from "@rnmapbox/maps";
import { Pressable } from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";
import { LakeMap } from "../../components/map/LakeMap";
import { ChatThread } from "../../components/ui/ChatThread";
import { Pill911 } from "../../components/ui/Pill911";
import { PrimaryButton, GhostButton } from "../../components/ui/Button";
import { useHelpRequest, useHelpActions, useClaimerPosition } from "../../hooks/useHelpRequests";
import { useSession } from "../../hooks/useSession";
import { navDataLine } from "../../lib/geo";
import { strings } from "../../lib/strings";
import { color, font, radius, shadow, space, text } from "../../theme";

export default function ActiveRescue() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { userId } = useSession();
  const { data: request } = useHelpRequest(id ?? null);
  const actions = useHelpActions(id!);
  const { data: claimerPos } = useClaimerPosition(request?.claimed_by ?? null);

  if (!request) {
    return (
      <View style={[styles.screen, styles.center]}>
        <Text style={text.body}>{strings.map.finding}</Text>
      </View>
    );
  }

  const isRequester = request.requester_id === userId;
  const isClaimer = request.claimed_by === userId;
  const open = request.status === "open_squads" || request.status === "open_lake";
  const person = isRequester ? request.claimer : request.requester;
  const personLabel = person
    ? `${person.display_name ?? "BDubber"} · ${person.school_name} ${person.class_year ? `'${String(person.class_year).slice(2)}` : ""} · ★ ${person.rep_count}`
    : null;

  const requesterPoint = { lat: request.lat, lng: request.lng };
  const eta =
    claimerPos && request.status === "claimed" ? navDataLine(claimerPos, requesterPoint) : null;

  return (
    <View style={styles.screen}>
      <View style={styles.mapWrap}>
        <LakeMap>
          <Mapbox.PointAnnotation id="requester" coordinate={[request.lng, request.lat]}>
            <View style={styles.helpPin}>
              <Ionicons name="help-buoy" size={16} color={color.bone} />
            </View>
          </Mapbox.PointAnnotation>
          {claimerPos ? (
            <Mapbox.PointAnnotation id="claimer" coordinate={[claimerPos.lng, claimerPos.lat]}>
              <View style={styles.claimerPin} />
            </Mapbox.PointAnnotation>
          ) : null}
        </LakeMap>
        <Pressable style={styles.back} onPress={() => router.back()} hitSlop={12}>
          <Ionicons name="chevron-back" size={26} color={color.ink} />
        </Pressable>
        {eta ? (
          <View style={styles.etaBanner}>
            <Text style={styles.etaText}>{eta}</Text>
          </View>
        ) : null}
      </View>

      <View style={styles.panel}>
        <Text style={styles.typeTitle}>
          {strings.help.types[request.type]?.toUpperCase()}
          {request.note ? ` — ${request.note}` : ""}
        </Text>

        {open && isRequester ? (
          <Text style={text.label}>
            {request.status === "open_squads" ? strings.help.pingingSquads : strings.help.widened}
          </Text>
        ) : null}

        {personLabel ? <Text style={text.caption}>{personLabel}</Text> : null}

        {/* Role-specific actions */}
        {open && !isRequester ? (
          <PrimaryButton label={strings.help.claim} onPress={() => actions.claim.mutate()} loading={actions.claim.isPending} rescue />
        ) : null}

        {request.status === "claimed" && isClaimer ? (
          <PrimaryButton label={strings.help.helperDone} onPress={() => actions.complete.mutate()} loading={actions.complete.isPending} />
        ) : null}

        {request.status === "completed" && isRequester ? (
          <PrimaryButton
            label={`${strings.help.confirmPrompt(request.claimer?.display_name ?? "they")} ${strings.help.thumbsUp}`}
            onPress={() => actions.confirm.mutate()}
            loading={actions.confirm.isPending}
          />
        ) : null}

        {request.status === "confirmed" ? (
          <Text style={styles.confirmed}>
            {isClaimer ? "🍺 Beers clinked into your cooler." : "All sorted. That's the club."}
          </Text>
        ) : null}

        {(request.status === "claimed" || request.status === "completed") && isRequester ? (
          <GhostButton label={strings.help.stillNeedHelp} onPress={() => actions.reopen.mutate()} />
        ) : null}
        {open && isRequester ? (
          <GhostButton label={strings.common.cancel} onPress={() => actions.cancel.mutate()} />
        ) : null}
        {!open && !isRequester && !isClaimer ? <Text style={text.caption}>{strings.help.handled}</Text> : null}

        {(isRequester || isClaimer) && request.claimed_by ? (
          <ChatThread contextType="help" contextId={request.id} />
        ) : null}
      </View>
      <Pill911 />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: color.bone },
  center: { alignItems: "center", justifyContent: "center" },
  mapWrap: { height: "42%" },
  back: {
    position: "absolute",
    top: 56,
    left: space.l,
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: color.bone,
    alignItems: "center",
    justifyContent: "center",
    ...shadow.card,
  },
  helpPin: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: color.orange,
    borderWidth: 2.5,
    borderColor: color.bone,
    alignItems: "center",
    justifyContent: "center",
  },
  claimerPin: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: color.hull,
    borderWidth: 2.5,
    borderColor: color.teal,
  },
  etaBanner: {
    position: "absolute",
    bottom: space.m,
    alignSelf: "center",
    backgroundColor: color.bone,
    borderRadius: radius.chip,
    paddingHorizontal: space.l,
    paddingVertical: space.s,
    ...shadow.card,
  },
  etaText: { fontFamily: font.mono, fontSize: 16, color: color.ink },
  panel: { flex: 1, padding: space.l, gap: space.m },
  typeTitle: { fontFamily: font.display, fontSize: 24, color: color.ink },
  confirmed: { fontFamily: font.bodySemi, fontSize: 17, color: color.sceneGreen },
});
