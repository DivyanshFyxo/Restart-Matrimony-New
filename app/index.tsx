import { Redirect } from "expo-router";

/** `/` has no screen of its own: send it to the Home tab (the root guards take it from there). */
export default function Index() {
  return <Redirect href="/home" />;
}
