import { Redirect } from "expo-router";
import { useChatbotStore } from "@/store/chatbotStore";

export default function Index() {
  const pendingChatbot = useChatbotStore((s) => s.pendingChatbot);
  if (pendingChatbot) {
    return <Redirect href="/screen/ai-chatbot" />;
  }
  return <Redirect href="/home" />;
}
