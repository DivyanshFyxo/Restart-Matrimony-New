import { UpdateGroupsScreen } from "@/components/editProfile";

export default function CareerInfoScreen() {
  return (
    <UpdateGroupsScreen
      title="Education & career"
      subtitle="What you studied and what you do"
      groups={["education", "work"]}
    />
  );
}
