import type { CSSProperties } from "react";
import { directionsUrl } from "../../data/venues";
import type { Venue } from "../../data/venues";
import { venueStyles } from "../../sharedStyles";

interface VenueBlockProps {
  venue: Venue;
  /** Extra block styles (e.g. the mobile horizontal padding). */
  style?: CSSProperties;
}

// One venue's details: time, name, address, description and its links. Shown
// identically by the "Paradas" section and the footer.
const VenueBlock = ({ venue, style }: VenueBlockProps) => (
  <div style={style ? { ...venueStyles.block, ...style } : venueStyles.block}>
    {venue.time && (
      <div style={venueStyles.time}>
        <strong>Hora: </strong>
        {venue.time}
      </div>
    )}
    <div style={venueStyles.name}>{venue.name}</div>
    <div style={venueStyles.address}>{venue.address}</div>
    {venue.description && <p style={venueStyles.text}>{venue.description}</p>}
    {venue.phone && (
      <a
        style={venueStyles.link}
        href={`tel:${venue.phone.replace(/\s+/g, "")}`}
      >
        {venue.phone}
      </a>
    )}
    {venue.website && (
      <a
        style={venueStyles.link}
        href={venue.website}
        target="_blank"
        rel="noreferrer"
      >
        Web
      </a>
    )}
    <a
      style={venueStyles.link}
      href={directionsUrl(venue.address)}
      target="_blank"
      rel="noreferrer"
    >
      Cómo llegar
    </a>
  </div>
);

export default VenueBlock;
