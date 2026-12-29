// Where a user can say they live. Used only to pick petrol and diesel prices.
// Four metros have official daily prices (PPAC). Everywhere else gets an estimate from the state's tax rate,
// so all cities in a state show the same estimate. State names must match scripts/fuel_tax.py.

export type Metro = "delhi" | "mumbai" | "chennai" | "kolkata";
export type City = string; // a city id below, "in:<state>" for the rest of a state, or "other"

const METROS: Metro[] = ["delhi", "mumbai", "chennai", "kolkata"];
export const DEFAULT_METRO: Metro = "delhi";

const BY_STATE: Record<string, string[]> = {
  "Andaman and Nicobar": ["Port Blair"],
  "Andhra Pradesh": ["Visakhapatnam", "Vijayawada", "Guntur", "Tirupati"],
  "Arunachal Pradesh": ["Itanagar"],
  Assam: ["Guwahati"],
  Bihar: ["Patna", "Gaya"],
  Chandigarh: ["Chandigarh"],
  Chhattisgarh: ["Raipur", "Bhilai"],
  Delhi: ["Delhi"],
  Goa: ["Panaji"],
  Gujarat: ["Ahmedabad", "Surat", "Vadodara", "Rajkot"],
  Haryana: ["Gurugram", "Faridabad", "Panipat"],
  "Himachal Pradesh": ["Shimla"],
  "Jammu and Kashmir": ["Srinagar", "Jammu"],
  Jharkhand: ["Ranchi", "Jamshedpur", "Dhanbad"],
  Karnataka: ["Bengaluru", "Mysuru", "Mangaluru", "Hubballi"],
  Kerala: ["Kochi", "Thiruvananthapuram", "Kozhikode"],
  "Madhya Pradesh": ["Bhopal", "Indore", "Gwalior", "Jabalpur"],
  Maharashtra: ["Mumbai", "Pune", "Nagpur", "Nashik"],
  Manipur: ["Imphal"],
  Meghalaya: ["Shillong"],
  Mizoram: ["Aizawl"],
  Nagaland: ["Kohima"],
  Odisha: ["Bhubaneswar", "Cuttack"],
  Punjab: ["Ludhiana", "Amritsar", "Jalandhar", "Mohali"],
  Rajasthan: ["Jaipur", "Jodhpur", "Udaipur", "Kota"],
  Sikkim: ["Gangtok"],
  "Tamil Nadu": ["Chennai", "Coimbatore", "Madurai", "Tiruchirappalli"],
  Telangana: ["Hyderabad", "Warangal"],
  Tripura: ["Agartala"],
  "Uttar Pradesh": ["Lucknow", "Noida", "Ghaziabad", "Kanpur", "Varanasi", "Agra", "Prayagraj"],
  Uttarakhand: ["Dehradun", "Haridwar"],
  "West Bengal": ["Kolkata", "Howrah", "Siliguri"],
};
const ONE_CITY = ["Delhi", "Chandigarh"]; // no "rest of the state"

const idOf = (name: string) => name.toLowerCase().replace(/\s+/g, "-");

export interface CityGroup { state: string; cities: { id: City; label: string }[] }

export const CITY_GROUPS: CityGroup[] = Object.entries(BY_STATE).map(([state, names]) => ({
  state,
  cities: [
    ...names.map((name) => ({ id: idOf(name), label: name })),
    ...(ONE_CITY.includes(state) ? [] : [{ id: `in:${state}`, label: `Elsewhere in ${state}` }]),
  ],
}));

export const POPULAR_CITIES = ["Bengaluru", "Delhi", "Mumbai", "Hyderabad", "Chennai", "Pune", "Kolkata", "Ahmedabad"]
  .map((name) => ({ value: idOf(name) as City, label: name }));

export type Place =
  | { kind: "metro"; metro: Metro; label: string } // official price
  | { kind: "state"; state: string; label: string } // estimate
  | { kind: "none"; label: string }; // nothing for this place, so Delhi is shown and labelled

export function placeFor(city?: City): Place {
  for (const g of CITY_GROUPS) {
    const found = g.cities.find((c) => c.id === city);
    if (!found) continue;
    const metro = METROS.find((m) => m === city);
    return metro
      ? { kind: "metro", metro, label: found.label }
      : { kind: "state", state: g.state, label: found.id.startsWith("in:") ? g.state : found.label };
  }
  return { kind: "none", label: "Delhi" };
}
