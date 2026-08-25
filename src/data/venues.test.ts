import { describe, expect, it } from "vitest";
import { VENUES, directionsUrl } from "./venues";

describe("directionsUrl", () => {
  it("builds a Google Maps directions link with the address encoded", () => {
    expect(directionsUrl("Av. de Jaén, 132")).toBe(
      "https://www.google.com/maps/dir/?api=1&destination=Av.%20de%20Ja%C3%A9n%2C%20132",
    );
  });

  it("produces a parseable URL for every venue address", () => {
    for (const venue of VENUES) {
      const url = new URL(directionsUrl(venue.address));
      expect(url.searchParams.get("destination")).toBe(venue.address);
    }
  });
});

describe("VENUES", () => {
  it("has unique keys", () => {
    const keys = VENUES.map((v) => v.key);
    expect(new Set(keys).size).toBe(keys.length);
  });

  it("gives every venue a name, an address and an HH:MM time", () => {
    for (const venue of VENUES) {
      expect(venue.name).not.toHaveLength(0);
      expect(venue.address).not.toHaveLength(0);
      expect(venue.time).toMatch(/^\d{2}:\d{2}$/);
    }
  });

  it("lists venues in chronological order", () => {
    const times = VENUES.map((v) => v.time);
    expect(times).toEqual([...times].sort());
  });
});
