// Minimal match chat (design.md § chat-thread): sand them / teal mine,
// mono timestamps, no avatars — the context is two people.
import { useState } from "react";
import { FlatList, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";
import { format } from "date-fns";
import { useMatchChat } from "../../hooks/useMatchChat";
import { color, font, radius, space } from "../../theme";

export function ChatThread({ contextType, contextId }: { contextType: "help" | "ride"; contextId: string }) {
  const { messages, send, myId } = useMatchChat(contextType, contextId);
  const [draft, setDraft] = useState("");

  function submit() {
    if (draft.trim().length === 0) return;
    send.mutate(draft);
    setDraft("");
  }

  return (
    <View style={styles.wrap}>
      <FlatList
        data={messages}
        keyExtractor={(m) => m.id}
        contentContainerStyle={styles.list}
        renderItem={({ item }) => {
          const mine = item.sender_id === myId;
          return (
            <View style={[styles.bubble, mine ? styles.mine : styles.theirs]}>
              <Text style={[styles.body, mine && { color: color.bone }]}>{item.body}</Text>
              <Text style={[styles.time, mine && { color: "rgba(247,244,236,0.7)" }]}>
                {format(new Date(item.created_at), "h:mm a")}
              </Text>
            </View>
          );
        }}
      />
      <View style={styles.inputRow}>
        <TextInput
          style={styles.input}
          value={draft}
          onChangeText={setDraft}
          placeholder="We're the blue bowrider…"
          placeholderTextColor={color.inkFaint}
          maxLength={500}
          onSubmitEditing={submit}
          returnKeyType="send"
        />
        <Pressable onPress={submit} style={styles.sendBtn} accessibilityLabel="Send message">
          <Ionicons name="arrow-up" size={22} color={color.bone} />
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, minHeight: 160 },
  list: { gap: space.s, padding: space.m },
  bubble: { maxWidth: "80%", borderRadius: radius.card, padding: space.m, gap: 2 },
  mine: { alignSelf: "flex-end", backgroundColor: color.teal },
  theirs: { alignSelf: "flex-start", backgroundColor: color.sand },
  body: { fontFamily: font.body, fontSize: 16, color: color.ink },
  time: { fontFamily: font.mono, fontSize: 10, color: color.inkSoft, alignSelf: "flex-end" },
  inputRow: { flexDirection: "row", gap: space.s, padding: space.m, alignItems: "center" },
  input: {
    flex: 1,
    minHeight: 44,
    borderRadius: radius.chip,
    borderWidth: 1.5,
    borderColor: color.line,
    paddingHorizontal: space.l,
    fontFamily: font.body,
    fontSize: 16,
    color: color.ink,
  },
  sendBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: color.teal,
    alignItems: "center",
    justifyContent: "center",
  },
});
