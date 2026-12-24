import { UpdateGroupsScreen } from "@/components/editProfile";

export default function BasicInfoScreen() {
  return (
    <UpdateGroupsScreen
      title="Basic info"
      subtitle="Who you are and how to reach you"
      groups={["about", "contact", "settings"]}
    />
  );
}
