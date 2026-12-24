import { UpdateGroupsScreen } from "@/components/editProfile";

export default function FamilyInfoScreen() {
  return (
    <UpdateGroupsScreen
      title="Family"
      subtitle="Your family background"
      groups={["familyBackground", "familyMembers"]}
    />
  );
}
