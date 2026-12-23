export const CATEGORIES = ["transport", "lodging", "food", "activity", "shopping", "other"] as const;
export type Category = (typeof CATEGORIES)[number];
export const CATEGORY_LABEL: Record<Category, string> = {
  transport: "Transportasi",
  lodging: "Penginapan",
  food: "Makan",
  activity: "Aktivitas",
  shopping: "Belanja",
  other: "Lainnya",
};

export const RESERVATION_KINDS = ["hotel", "flight", "train", "bus", "ferry", "car"] as const;
export type ReservationKind = (typeof RESERVATION_KINDS)[number];
export const RESERVATION_KIND_LABEL: Record<ReservationKind, string> = {
  hotel: "Hotel",
  flight: "Pesawat",
  train: "Kereta",
  bus: "Bus",
  ferry: "Kapal",
  car: "Mobil",
};
export const reservationCategory = (kind: ReservationKind): Category => (kind === "hotel" ? "lodging" : "transport");

export const RESERVATION_STATUSES = ["booked", "confirmed", "cancelled"] as const;
export type ReservationStatus = (typeof RESERVATION_STATUSES)[number];
export const RESERVATION_STATUS_LABEL: Record<ReservationStatus, string> = {
  booked: "Dipesan",
  confirmed: "Dikonfirmasi",
  cancelled: "Dibatalkan",
};

export const SPLIT_METHODS = ["equal", "exact", "percent", "shares"] as const;
export type SplitMethod = (typeof SPLIT_METHODS)[number];
export const SPLIT_METHOD_LABEL: Record<SplitMethod, string> = { equal: "Rata", exact: "Nominal", percent: "Persen", shares: "Porsi" };
