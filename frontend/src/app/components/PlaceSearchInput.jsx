import { useState } from 'react';
import { Search } from 'lucide-react';
import { Input } from './ui/input';
import { usePlaceSearch } from '../hooks/usePlaceSearch';

/** Text input with OpenStreetMap suggestions. `onSelect` receives { name, latitude, longitude }. */
export default function PlaceSearchInput({ value, onChange, onSelect, placeholder, showIcon = false }) {
  const [open, setOpen] = useState(false);
  const { results, searching } = usePlaceSearch(open ? value : '');

  return (
    <div className="relative z-50 mt-2">
      {showIcon && (
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
      )}
      <Input
        value={value}
        placeholder={placeholder}
        className={showIcon ? 'pl-10' : ''}
        onBlur={() => setOpen(false)}
        onChange={(e) => {
          onChange(e.target.value);
          setOpen(true);
        }}
      />

      {open && value.trim().length >= 3 && (
        <div className="absolute z-[1000] mt-1 w-full rounded-md border bg-white shadow-sm max-h-52 overflow-y-auto">
          {searching ? (
            <div className="px-3 py-2 text-sm text-gray-500">Searching OpenStreetMap...</div>
          ) : results.length === 0 ? (
            <div className="px-3 py-2 text-sm text-gray-500">No matching places found</div>
          ) : (
            results.map((place) => (
              <button
                key={place.id}
                type="button"
                onMouseDown={(e) => e.preventDefault()} // keep focus until the click lands
                className="w-full text-left px-3 py-2 text-sm hover:bg-gray-50"
                onClick={() => {
                  setOpen(false);
                  onSelect(place);
                }}
              >
                {place.name}
              </button>
            ))
          )}
        </div>
      )}
    </div>
  );
}
