import { UpdateGroupsScreen } from "@/components/editProfile";

export default function LocationInfoScreen() {
  return (
    <UpdateGroupsScreen
      title="Location"
      subtitle="Where you live and where you are from"
      groups={["location"]}
    />
  );
}
