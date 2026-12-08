import { Redirect } from 'expo-router';

/** Default entry — always start from the first step. */
export default function EditProfileIndex() {
  return <Redirect href="/edit-profile/identity" />;
}
