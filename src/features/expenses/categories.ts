import type { Ionicons } from "@expo/vector-icons";
import type { ComponentProps } from "react";
import type { ExpenseCategory } from "../../api/types";

type IconName = ComponentProps<typeof Ionicons>["name"];

export const CATEGORIES: ExpenseCategory[] = ["TRAVEL", "MATERIAL", "FOOD", "HOTEL", "MISC"];

export const CATEGORY_META: Record<ExpenseCategory, { label: string; icon: IconName; bg: string; fg: string }> = {
  TRAVEL: { label: "Travel", icon: "car-outline", bg: "#E6EEF9", fg: "#0B4A9E" },
  MATERIAL: { label: "Material", icon: "cube-outline", bg: "#FDF1DC", fg: "#B7791F" },
  FOOD: { label: "Food", icon: "restaurant-outline", bg: "#E3F5EA", fg: "#1E8A4C" },
  HOTEL: { label: "Hotel", icon: "bed-outline", bg: "#DDF3F3", fg: "#0F6E73" },
  MISC: { label: "Other", icon: "ellipsis-horizontal-circle-outline", bg: "#E8E0FA", fg: "#5B3FA6" },
};
