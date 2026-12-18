import { ImageManipulator, SaveFormat } from "expo-image-manipulator";
import * as ImagePicker from "expo-image-picker";

// The server accepts a receipt of up to 400 KB; base64 is a third bigger than the bytes it carries.
const MAX_BASE64_LENGTH = Math.floor((400_000 * 4) / 3) - 2_000;
// Tried in turn until the photo is small enough. Text on a bill stays readable at these sizes.
const STEPS = [
  { width: 1280, quality: 0.55 },
  { width: 1100, quality: 0.45 },
  { width: 900, quality: 0.4 },
  { width: 700, quality: 0.35 },
] as const;

export interface Receipt {
  uri: string; // for showing it back to the person
  base64: string; // what is sent to the server
}

// Lets the person photograph a receipt or pick one from the gallery (for example a UPI payment screenshot), then
// shrinks it. Returns null if they backed out. Throws an Error with a message to show if it cannot be used.
export async function pickReceipt(source: "camera" | "gallery"): Promise<Receipt | null> {
  if (source === "camera") {
    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted) {
      throw new Error("Allow camera access in your phone's settings to photograph a receipt, or choose a photo from your gallery.");
    }
  }
  const options = { mediaTypes: ["images"], quality: 0.9 } satisfies ImagePicker.ImagePickerOptions;
  const picked = source === "camera" ? await ImagePicker.launchCameraAsync(options) : await ImagePicker.launchImageLibraryAsync(options);
  const asset = picked.canceled ? null : picked.assets[0];
  if (!asset) return null;

  for (const step of STEPS) {
    let image = ImageManipulator.manipulate(asset.uri);
    if (asset.width > step.width) image = image.resize({ width: step.width });
    const rendered = await image.renderAsync();
    const out = await rendered.saveAsync({ format: SaveFormat.JPEG, compress: step.quality, base64: true });
    if (out.base64 && out.base64.length <= MAX_BASE64_LENGTH) return { uri: out.uri, base64: out.base64 };
  }
  throw new Error("That photo is too large to send. Take a closer photo of the receipt.");
}
