import AsyncStorage from "@react-native-async-storage/async-storage";
import React, { createContext, useContext, useEffect, useState } from "react";
import {
  INITIAL_CONVERSATIONS,
  INITIAL_MATCHES,
  MessageItem,
} from "@/data/mockData";

const STORAGE_KEYS = {
  PROFILE: "@duodate:profile",
  LIKED: "@duodate:liked",
  PASSED: "@duodate:passed",
  MATCHES: "@duodate:matches",
  CONVERSATIONS: "@duodate:conversations",
  STREAK: "@duodate:streak",
  LAST_OPEN: "@duodate:lastOpen",
};

export interface MyProfile {
  name1: string;
  name2: string;
  interests: string[];
  vibe: string;
  matchTypes: string[];
  coupleLevel: number;
}

interface AppContextType {
  profile: MyProfile | null;
  isLoading: boolean;
  liked: string[];
  passed: string[];
  matches: string[];
  conversations: Record<string, MessageItem[]>;
  streakDays: number;
  setupProfile: (data: Omit<MyProfile, "coupleLevel">) => Promise<void>;
  likeCouple: (id: string) => boolean;
  passCouple: (id: string) => void;
  sendMessage: (coupleId: string, text: string) => void;
  unmatch: (coupleId: string) => void;
}

const AppContext = createContext<AppContextType | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [profile, setProfile] = useState<MyProfile | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [liked, setLiked] = useState<string[]>([]);
  const [passed, setPassed] = useState<string[]>([]);
  const [matches, setMatches] = useState<string[]>(INITIAL_MATCHES);
  const [conversations, setConversations] = useState<Record<string, MessageItem[]>>(
    INITIAL_CONVERSATIONS
  );
  const [streakDays, setStreakDays] = useState(0);

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    try {
      const [profileStr, likedStr, passedStr, matchesStr, conversationsStr, streakStr, lastOpenStr] =
        await Promise.all([
          AsyncStorage.getItem(STORAGE_KEYS.PROFILE),
          AsyncStorage.getItem(STORAGE_KEYS.LIKED),
          AsyncStorage.getItem(STORAGE_KEYS.PASSED),
          AsyncStorage.getItem(STORAGE_KEYS.MATCHES),
          AsyncStorage.getItem(STORAGE_KEYS.CONVERSATIONS),
          AsyncStorage.getItem(STORAGE_KEYS.STREAK),
          AsyncStorage.getItem(STORAGE_KEYS.LAST_OPEN),
        ]);

      if (profileStr) setProfile(JSON.parse(profileStr));
      if (likedStr) setLiked(JSON.parse(likedStr));
      if (passedStr) setPassed(JSON.parse(passedStr));
      if (matchesStr) setMatches(JSON.parse(matchesStr));
      if (conversationsStr) setConversations(JSON.parse(conversationsStr));

      const today = new Date().toDateString();
      if (streakStr && lastOpenStr) {
        const streak = JSON.parse(streakStr);
        const lastOpen = lastOpenStr;
        const yesterday = new Date();
        yesterday.setDate(yesterday.getDate() - 1);
        if (lastOpen === today) {
          setStreakDays(streak);
        } else if (lastOpen === yesterday.toDateString()) {
          const newStreak = streak + 1;
          setStreakDays(newStreak);
          await AsyncStorage.setItem(STORAGE_KEYS.STREAK, JSON.stringify(newStreak));
        } else {
          setStreakDays(1);
          await AsyncStorage.setItem(STORAGE_KEYS.STREAK, JSON.stringify(1));
        }
      } else {
        setStreakDays(1);
        await AsyncStorage.setItem(STORAGE_KEYS.STREAK, JSON.stringify(1));
      }
      await AsyncStorage.setItem(STORAGE_KEYS.LAST_OPEN, today);
    } catch (_) {
    } finally {
      setIsLoading(false);
    }
  }

  async function setupProfile(data: Omit<MyProfile, "coupleLevel">) {
    const fullProfile: MyProfile = { ...data, coupleLevel: 1 };
    setProfile(fullProfile);
    await AsyncStorage.setItem(STORAGE_KEYS.PROFILE, JSON.stringify(fullProfile));
    setMatches(INITIAL_MATCHES);
    setConversations(INITIAL_CONVERSATIONS);
    await AsyncStorage.setItem(STORAGE_KEYS.MATCHES, JSON.stringify(INITIAL_MATCHES));
    await AsyncStorage.setItem(STORAGE_KEYS.CONVERSATIONS, JSON.stringify(INITIAL_CONVERSATIONS));
  }

  function likeCouple(id: string): boolean {
    const newLiked = [...liked, id];
    setLiked(newLiked);
    AsyncStorage.setItem(STORAGE_KEYS.LIKED, JSON.stringify(newLiked));

    const isMatch = Math.random() < 0.75;
    if (isMatch && !matches.includes(id)) {
      const newMatches = [...matches, id];
      setMatches(newMatches);
      AsyncStorage.setItem(STORAGE_KEYS.MATCHES, JSON.stringify(newMatches));

      if (!conversations[id]) {
        const icebreaker: MessageItem = {
          id: Date.now().toString(),
          text: "You matched! Send them a message to get the conversation started.",
          senderId: "system",
          timestamp: new Date().toISOString(),
        };
        const newConversations = { ...conversations, [id]: [icebreaker] };
        setConversations(newConversations);
        AsyncStorage.setItem(STORAGE_KEYS.CONVERSATIONS, JSON.stringify(newConversations));
      }
    }
    return isMatch;
  }

  function passCouple(id: string) {
    const newPassed = [...passed, id];
    setPassed(newPassed);
    AsyncStorage.setItem(STORAGE_KEYS.PASSED, JSON.stringify(newPassed));
  }

  function sendMessage(coupleId: string, text: string) {
    const newMessage: MessageItem = {
      id: Date.now().toString() + Math.random().toString(36).substr(2, 5),
      text,
      senderId: "me",
      timestamp: new Date().toISOString(),
    };
    const existing = conversations[coupleId] ?? [];
    const updated = { ...conversations, [coupleId]: [...existing, newMessage] };
    setConversations(updated);
    AsyncStorage.setItem(STORAGE_KEYS.CONVERSATIONS, JSON.stringify(updated));
  }

  function unmatch(coupleId: string) {
    const newMatches = matches.filter((id) => id !== coupleId);
    setMatches(newMatches);
    AsyncStorage.setItem(STORAGE_KEYS.MATCHES, JSON.stringify(newMatches));
  }

  return (
    <AppContext.Provider
      value={{
        profile,
        isLoading,
        liked,
        passed,
        matches,
        conversations,
        streakDays,
        setupProfile,
        likeCouple,
        passCouple,
        sendMessage,
        unmatch,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used within AppProvider");
  return ctx;
}
