import { useQueryClient } from "@tanstack/react-query";
import { useRef, useState } from "react";

import {
  pincodesQuery,
  statesAndCitiesQuery,
} from "@/api/dropdown/useDropdown";
import type { ChoiceOption } from "@/schemas/editProfile";

export const PINCODE_LENGTH = 6;

/** A pincode together with the city and state it belongs to. */
export type PincodePlace = {
  pincodeId: string;
  cityId: string;
  cityName: string;
  stateId: string;
  stateName: string;
};

type Lookup = {
  pincode: string;
  status: "loading" | "found" | "missing" | "failed";
  places: PincodePlace[];
};

type Options = {
  pincode: string;
  cityId: string;
  /** The typed text changed, so any earlier match no longer applies. */
  onType: (pincode: string) => void;
  onPlace: (place: PincodePlace) => void;
};

/**
 * Finds the state and city behind a typed pincode. A pincode can cover several
 * districts; those are returned as `choices` for the user to pick from.
 */
export function usePincodeField({ pincode, cityId, onType, onPlace }: Options) {
  const queryClient = useQueryClient();
  const [lookup, setLookup] = useState<Lookup | null>(null);
  // Only the newest lookup may fill in the form.
  const latest = useRef(0);

  /** Starts loading the large list early, so the match is instant after typing. */
  const preload = () => {
    void queryClient.prefetchQuery(pincodesQuery);
  };

  const cancel = () => {
    latest.current += 1;
    setLookup(null);
  };

  const find = async (text: string) => {
    const id = ++latest.current;
    setLookup({ pincode: text, status: "loading", places: [] });
    try {
      const [rowsByPincode, { cityById }] = await Promise.all([
        queryClient.fetchQuery(pincodesQuery),
        queryClient.fetchQuery(statesAndCitiesQuery),
      ]);
      if (id !== latest.current) return;

      const places = (rowsByPincode[text] ?? []).flatMap((row) => {
        const city = cityById[row.cityId];
        return city
          ? [
              {
                pincodeId: row.id,
                cityId: row.cityId,
                cityName: city.name,
                stateId: city.state.id,
                stateName: city.state.name,
              },
            ]
          : [];
      });
      setLookup({
        pincode: text,
        status: places.length > 0 ? "found" : "missing",
        places,
      });
      const match =
        places.length === 1
          ? places[0]
          : places.find((place) => place.cityId === cityId);
      if (match) onPlace(match);
    } catch {
      if (id === latest.current) {
        setLookup({ pincode: text, status: "failed", places: [] });
      }
    }
  };

  const type = (value: string) => {
    const text = value.replace(/\D/g, "").slice(0, PINCODE_LENGTH);
    if (text === pincode) return;
    cancel();
    onType(text);
    if (text.length === PINCODE_LENGTH) void find(text);
  };

  const current = lookup?.pincode === pincode ? lookup : null;
  const places = current?.places ?? [];

  return {
    preload,
    cancel,
    type,
    loading: current?.status === "loading",
    message:
      current?.status === "missing"
        ? "We couldn't find this pincode. Check it, or choose your state and city below."
        : current?.status === "failed"
          ? "Couldn't check this pincode. Clear it and choose your state and city below."
          : undefined,
    choices:
      places.length > 1
        ? places.map(
            (place): ChoiceOption => ({
              label: `${place.cityName}, ${place.stateName}`,
              value: place.pincodeId,
            }),
          )
        : [],
    choose: (pincodeId: string) => {
      const place = places.find((item) => item.pincodeId === pincodeId);
      if (place) onPlace(place);
    },
  };
}
