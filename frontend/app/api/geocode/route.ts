import { NextResponse } from "next/server";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const lat = searchParams.get("lat");
  const lng = searchParams.get("lng");
  const query = searchParams.get("q");

  try {
    // 1. Reverse Geocode (Coordinates -> Address via Nominatim)
    if (lat && lng) {
      const url = `https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lng}&format=json&addressdetails=1`;
      const res = await fetch(url, {
        headers: {
          "User-Agent": "AquaSense-SIH-Flood-Platform/1.0 (contact@aquasense.civic.local)",
        },
      });

      if (res.ok) {
        const data = await res.json();
        const address = data.display_name || `${lat}, ${lng}`;
        const ward =
          data.address?.suburb ||
          data.address?.neighbourhood ||
          data.address?.quarter ||
          data.address?.residential ||
          "Ward 12";
        const district =
          data.address?.city ||
          data.address?.county ||
          data.address?.state_district ||
          "Mumbai";

        return NextResponse.json({ address, ward, district });
      }
    }

    // 2. Forward Search (Query -> Coordinates via Nominatim)
    if (query) {
      const url = `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(
        query
      )}&format=json&addressdetails=1&limit=5`;
      const res = await fetch(url, {
        headers: {
          "User-Agent": "AquaSense-SIH-Flood-Platform/1.0 (contact@aquasense.civic.local)",
        },
      });

      if (res.ok) {
        const results = await res.json();
        return NextResponse.json(results);
      }
    }
  } catch (error) {
    console.error("Nominatim geocoding error:", error);
  }

  // Graceful fallback
  return NextResponse.json({
    address: lat && lng ? `${lat}, ${lng} — Coastal Sector, Mumbai` : "Mumbai, Maharashtra",
    ward: "Ward 12",
    district: "Mumbai",
  });
}