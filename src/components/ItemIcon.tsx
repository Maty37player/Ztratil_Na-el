import {
  Backpack,
  KeyRound,
  Headphones,
  Wallet,
  Umbrella,
  Gem,
  Smartphone,
} from "lucide-react";
import { PublicCase } from "@/lib/types";
export function ItemIcon({
  item,
  size = 36,
}: {
  item: PublicCase;
  size?: number;
}) {
  const Icon =
    item.category === "Batohy a tašky"
      ? Backpack
      : item.category === "Klíče"
        ? KeyRound
        : item.category === "Peněženky"
          ? Wallet
          : item.category === "Elektronika"
            ? item.title.includes("elefon")
              ? Smartphone
              : Headphones
            : item.category === "Oblečení a doplňky"
              ? Umbrella
              : Gem;
  return <Icon size={size} strokeWidth={1.5} />;
}
