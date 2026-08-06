import type { UserAddress } from "@/types/user";

export const formatPhoneNumbers = (phones: string[] | null): string =>
  phones?.length ? phones.join(", ") : "—";

export const formatLocation = (address: UserAddress | null): string => {
  if (!address) return "—";
  return [address.city, address.state, address.country].filter(Boolean).join(", ") || "—";
};

export const formatDate = (value?: string | null): string => {
  if (!value) return "—";

  const parsedDate = new Date(value);
  if (Number.isNaN(parsedDate.getTime())) return "—";

  return parsedDate.toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
};


export const formatEnumLabel = (value?: string | null): string => {
  if (!value) return "—";
  // Split by underscore, capitalise each part, join with space
  return value
    .split("_")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(" ");
};