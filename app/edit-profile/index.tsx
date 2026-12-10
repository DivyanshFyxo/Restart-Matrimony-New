import { Redirect } from 'expo-router';

/** Default entry — always start from the first step (Basic Details). */
export default function EditProfileIndex() {
  return <Redirect href="/edit-profile/basic" />;
}
