import { router, type Href } from "expo-router";

// Go back to the previous screen. If there is none (the page was opened or reloaded directly), go to `fallback` instead.
export function goBack(fallback: Href = "/") {
  if (router.canGoBack()) router.back();
  else router.replace(fallback);
}
