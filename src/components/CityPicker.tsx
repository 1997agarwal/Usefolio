import { CITY_GROUPS, type City } from "../data/cities";

// Every state and city in one native picker, grouped by state. Typing jumps to a name.
export default function CityPicker({ value, onPick, label }: { value?: City; onPick: (city: City) => void; label: string }) {
  return (
    <select className="city-picker" aria-label={label} value={value ?? ""} onChange={(e) => onPick(e.target.value)}>
      <option value="" disabled>Pick your city</option>
      {CITY_GROUPS.map((g) => (
        <optgroup key={g.state} label={g.state}>
          {g.cities.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
        </optgroup>
      ))}
      <optgroup label="Not listed">
        <option value="other">My state isn't here</option>
      </optgroup>
    </select>
  );
}
