import { UpdateGroupsScreen } from "@/components/editProfile";

export default function PhysicalInfoScreen() {
  return (
    <UpdateGroupsScreen
      title="Physical details"
      subtitle="Height, weight and health"
      groups={["physical"]}
    />
  );
}
