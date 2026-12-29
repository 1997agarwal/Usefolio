// Cities with official daily petrol and diesel prices (PPAC publishes these four only).
export type FuelCity = "delhi" | "mumbai" | "chennai" | "kolkata";
export type City = FuelCity | "other"; // "other": we do not have this user's city

export const FUEL_CITIES: { id: FuelCity; label: string }[] = [
  { id: "delhi", label: "Delhi" },
  { id: "mumbai", label: "Mumbai" },
  { id: "chennai", label: "Chennai" },
  { id: "kolkata", label: "Kolkata" },
];

export const CITY_OPTIONS: { value: City; label: string }[] = [
  ...FUEL_CITIES.map((c) => ({ value: c.id as City, label: c.label })),
  { value: "other", label: "Somewhere else" },
];

export const DEFAULT_FUEL_CITY: FuelCity = "delhi";

export function fuelCityFor(city?: City): FuelCity {
  return city && city !== "other" ? city : DEFAULT_FUEL_CITY;
}

export function cityLabel(id: FuelCity): string {
  return FUEL_CITIES.find((c) => c.id === id)!.label;
}
