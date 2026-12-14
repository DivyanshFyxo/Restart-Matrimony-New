import { Redirect } from "expo-router";

import { selectIsLoggedIn, useAuthStore } from "@/store/authStore";
import { useChatbotStore } from "@/store/chatbotStore";

// hydrate() in chatbotStore resolves pendingChatbot (including API checks)
// before _layout.tsx mounts the navigator, so this is a pure sync redirect.
export default function Index() {
  const isLoggedIn = useAuthStore(selectIsLoggedIn);
  const pendingChatbot = useChatbotStore((s) => s.pendingChatbot);

  if (!isLoggedIn) {
    // Stack.Protected in _layout.tsx handles the actual auth redirect
    return <Redirect href="/(tabs)/home" />;
  }

  if (pendingChatbot) {
    return <Redirect href="/screen/ai-chatbot" />;
  }

  return <Redirect href="/(tabs)/home" />;
}
