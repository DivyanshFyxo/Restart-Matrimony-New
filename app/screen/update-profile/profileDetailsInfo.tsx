import { UpdateGroupsScreen } from "@/components/editProfile";

export default function ProfileDetailsScreen() {
  return (
    <UpdateGroupsScreen
      title="Profile details"
      subtitle="Physical, community, career and family"
      groups={["physical", "faith", "education", "work", "familyBackground", "familyMembers"]}
    />
  );
}
