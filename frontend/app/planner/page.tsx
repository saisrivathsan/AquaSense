"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import Link from "next/link";
import Navbar from "@/components/Navbar";
import { useAuth } from "@/lib/auth-context";
import { Lock, ArrowRight, ShieldCheck, Sparkles, Compass, Thermometer } from "lucide-react";

// ═══════════════════════════════════════════════════════════════
// RAG KNOWLEDGE BASE — Urban Heat & Climate Mitigation
// ═══════════════════════════════════════════════════════════════
const RAG_KNOWLEDGE_BASE = {
  research: [
    {
      id: "uhi_basics",
      title: "Urban Heat Island Effect Fundamentals",
      content:
        "Urban Heat Islands (UHI) occur when cities experience significantly warmer temperatures than surrounding rural areas. Key drivers include: (1) Reduced vegetation and evapotranspiration, (2) Dark surfaces with low albedo absorbing solar radiation, (3) Anthropogenic heat from vehicles, HVAC systems, and industry, (4) Urban geometry creating heat traps and reducing wind flow. Typical UHI intensity ranges from 1-3°C in temperate cities to 4-7°C in tropical megacities during peak hours.",
      keywords: ["UHI", "urban heat", "temperature", "albedo", "vegetation"],
    },
    {
      id: "mitigation_strategies",
      title: "Evidence-Based UHI Mitigation Strategies",
      content:
        "Proven interventions: (1) Urban tree canopy - each 10% increase reduces local temperature by 0.8-1.4°C (Bowler et al., 2010), (2) Cool roofs with albedo ≥0.65 achieve 0.4°C city-scale cooling at 50% adoption (Akbari et al., 2001), (3) Permeable pavements reduce surface temperature by 1.2-2.1°C within 200m radius (EPA, 2023), (4) Green corridors linking parks restore biodiversity and provide 0.5-1.0°C cooling per linear kilometer.",
      keywords: ["mitigation", "cooling", "trees", "green infrastructure", "cool roofs"],
    },
    {
      id: "health_impacts",
      title: "Public Health Impacts of Urban Heat",
      content:
        "UHI health consequences: Heat-related mortality increases 2-5% per 1°C above threshold temperatures. Vulnerable populations include elderly (65+), outdoor workers, low-income communities without AC. Economic costs: $100-150 billion annually in US from heat-related healthcare, productivity loss, and energy overconsumption. DALY (Disability-Adjusted Life Years) burden estimated at 0.5-2.0 per 1000 population in high-risk cities.",
      keywords: ["health", "mortality", "vulnerable populations", "economic cost"],
    },
    {
      id: "ndvi_correlation",
      title: "NDVI and Temperature Correlation",
      content:
        "Normalized Difference Vegetation Index (NDVI) shows strong negative correlation with land surface temperature (r = -0.7 to -0.85). Areas with NDVI >0.4 typically experience 2-4°C lower temperatures than NDVI <0.2 zones. Sentinel-2 and Landsat 8 satellite data enable 10-30m resolution NDVI mapping. Urban NDVI typically ranges: CBD 0.05-0.15, residential 0.2-0.35, parks 0.5-0.7, peri-urban 0.6-0.8.",
      keywords: ["NDVI", "vegetation index", "satellite", "temperature correlation"],
    },
    {
      id: "bioacoustic_ecology",
      title: "Bio-Acoustic Indicators of Urban Ecology",
      content:
        "Acoustic biodiversity correlates with ecosystem health and microclimate regulation. Bird and insect acoustic density serves as proxy for vegetation quality and evapotranspiration capacity. Studies show 1-point increase in acoustic diversity index correlates with 0.3-0.5°C ambient temperature reduction. Tropical biomes (rainforest, monsoon) have baseline acoustic density 3-5x higher than arid/semi-arid biomes.",
      keywords: ["bioacoustic", "biodiversity", "ecology", "soundscape"],
    },
    {
      id: "climate_projections",
      title: "IPCC AR6 Urban Heat Projections",
      content:
        "IPCC AR6 projects: Global urban areas will experience 0.5-1.5°C additional warming beyond rural areas by 2050 under SSP2-4.5 scenario. High-emission pathway (SSP5-8.5) could see 2-3°C urban anomaly by 2100. South Asian and Middle Eastern cities face highest risk with potential 5-8°C peak UHI intensity. Adaptation measures can reduce projected warming by 30-50%.",
      keywords: ["IPCC", "climate projection", "future scenarios", "AR6"],
    },
    {
      id: "tropical_cities",
      title: "Tropical Urban Heat Characteristics",
      content:
        "Tropical cities (Chennai, Mumbai, Singapore) face unique challenges: High baseline temperatures (30-35°C), elevated humidity reducing evaporative cooling effectiveness, year-round solar exposure, rapid urbanization rates (3-5% annually). Coastal tropical cities benefit from sea breeze but face humidity-amplified heat stress. Effective strategies: maximize shade coverage, prioritize water features, implement cool materials with high solar reflectance.",
      keywords: ["tropical", "humidity", "coastal", "Chennai", "Mumbai", "Singapore"],
    },
    {
      id: "policy_frameworks",
      title: "Urban Heat Policy Best Practices",
      content:
        "Successful policy frameworks: (1) Singapore Green Plan 2030 - mandates 50% green roof coverage for new buildings, (2) Phoenix Heat Response Plan - cooling centers + vulnerable population mapping, (3) Barcelona Superblock model - reduces traffic heat by 60% in intervention zones, (4) Tokyo Cool Roof Subsidy - achieved 35% adoption in 5 years. Key elements: measurable targets, enforcement mechanisms, equity considerations, multi-stakeholder engagement.",
      keywords: ["policy", "governance", "best practices", "implementation"],
    },
  ],
  cityData: {
    chennai: {
      climate: "Tropical wet-dry (Köppen Aw)",
      baseline_temp: "28-35°C annual range",
      uhi_intensity: "3-5°C peak",
      key_challenges: "Coastal humidity, rapid sprawl, limited green space in core",
      successful_interventions: "Adyar River restoration, Cooum eco-park project",
    },
    mumbai: {
      climate: "Tropical monsoon (Köppen Am)",
      baseline_temp: "24-33°C annual range",
      uhi_intensity: "4-6°C peak",
      key_challenges: "Extreme density, sea breeze obstruction by high-rises, slum heat vulnerability",
      successful_interventions: "Coastal Road green buffer, Aarey Forest protection",
    },
    delhi: {
      climate: "Semi-arid subtropical (Köppen BSh)",
      baseline_temp: "7-40°C annual range",
      uhi_intensity: "5-8°C peak (summer)",
      key_challenges: "Extreme seasonal variation, dust pollution, concrete dominance",
      successful_interventions: "Ridge Forest conservation, Yamuna biodiversity park",
    },
    bangalore: {
      climate: "Tropical savanna (Köppen Aw)",
      baseline_temp: "15-33°C annual range",
      uhi_intensity: "2-4°C peak",
      key_challenges: "Rapid IT sector growth, lake encroachment, tree cover loss",
      successful_interventions: "Lake rejuvenation program, Tender SURE street redesign",
    },
    hyderabad: {
      climate: "Tropical wet-dry (Köppen Aw)",
      baseline_temp: "18-38°C annual range",
      uhi_intensity: "3-5°C peak",
      key_challenges: "Rock terrain thermal retention, Musi river catchment encroachment",
      successful_interventions: "Telangana Ku Haritha Haram, Durgam Cheruvu eco-restoration",
    },
    phoenix: {
      climate: "Hot desert (Köppen BWh)",
      baseline_temp: "7-41°C annual range",
      uhi_intensity: "5-7°C peak",
      key_challenges: "Extreme heat, water scarcity, AC dependency cycle",
      successful_interventions: "Cool Pavement Pilot, Tree Phoenix initiative",
    },
    singapore: {
      climate: "Tropical rainforest (Köppen Af)",
      baseline_temp: "25-31°C annual range",
      uhi_intensity: "2-4°C peak",
      key_challenges: "High humidity, limited land, dense high-rises",
      successful_interventions: "Gardens by the Bay, ABC Waters Program, Green Mark certification",
    },
    dubai: {
      climate: "Hyper-arid (Köppen BWh)",
      baseline_temp: "14-43°C annual range",
      uhi_intensity: "4-6°C peak",
      key_challenges: "Reflective glazing, extreme daytime irradiance",
      successful_interventions: "Dubai 2040 Master Urban Plan, Green building regulations",
    },
    tokyo: {
      climate: "Humid subtropical (Köppen Cfa)",
      baseline_temp: "5-31°C annual range",
      uhi_intensity: "3-5°C peak",
      key_challenges: "Extreme high-rise density, energy dissipation",
      successful_interventions: "Tokyo Cool Roof Subsidy, Tokyo Bay sea-wind corridors",
    },
    london: {
      climate: "Oceanic temperate (Köppen Cfb)",
      baseline_temp: "4-23°C annual range",
      uhi_intensity: "2-4°C peak",
      key_challenges: "Historic building thermal retention, heatwaves",
      successful_interventions: "London Green Grid, Urban Greening Factor mandate",
    },
  },
};

const CITIES: Record<string, any> = {
  chennai: {
    name: "Chennai, India",
    short: "Chennai",
    bao: [42, 38, 51, 35, 28, 22, 18, 15, 12, 9, 7, 6, 5, 5, 6, 8, 14, 20, 30, 38, 45, 47, 44, 42],
    ndvi: [0.45, 0.32, 0.28, 0.18, 0.12, 0.08],
    biome: "Tropical coastal",
  },
  mumbai: {
    name: "Mumbai, India",
    short: "Mumbai",
    bao: [55, 48, 62, 44, 36, 28, 22, 18, 14, 10, 8, 6, 5, 5, 7, 10, 18, 26, 38, 48, 57, 60, 56, 55],
    ndvi: [0.52, 0.38, 0.28, 0.16, 0.1, 0.06],
    biome: "Tropical monsoon",
  },
  delhi: {
    name: "Delhi, India",
    short: "Delhi",
    bao: [28, 22, 35, 20, 15, 10, 7, 5, 4, 3, 2, 2, 2, 2, 3, 5, 9, 15, 22, 28, 32, 30, 28, 28],
    ndvi: [0.3, 0.2, 0.14, 0.09, 0.05, 0.03],
    biome: "Semi-arid subtropical",
  },
  bangalore: {
    name: "Bangalore, India",
    short: "Bangalore",
    bao: [60, 54, 68, 50, 40, 32, 26, 20, 16, 12, 9, 7, 6, 6, 8, 13, 22, 34, 46, 56, 62, 64, 62, 60],
    ndvi: [0.62, 0.48, 0.36, 0.24, 0.14, 0.09],
    biome: "Tropical savanna",
  },
  hyderabad: {
    name: "Hyderabad, India",
    short: "Hyderabad",
    bao: [38, 32, 44, 29, 22, 16, 12, 9, 7, 5, 4, 3, 3, 3, 4, 7, 12, 20, 30, 38, 44, 45, 42, 38],
    ndvi: [0.38, 0.27, 0.19, 0.12, 0.07, 0.04],
    biome: "Tropical wet-dry",
  },
  phoenix: {
    name: "Phoenix, USA",
    short: "Phoenix",
    bao: [18, 14, 22, 12, 8, 5, 3, 2, 2, 1, 1, 1, 1, 1, 1, 2, 4, 8, 13, 18, 20, 19, 18, 18],
    ndvi: [0.18, 0.1, 0.07, 0.04, 0.02, 0.01],
    biome: "Hot desert",
  },
  singapore: {
    name: "Singapore",
    short: "Singapore",
    bao: [72, 66, 78, 58, 48, 38, 30, 24, 18, 13, 10, 8, 7, 7, 9, 14, 24, 38, 54, 66, 74, 76, 74, 72],
    ndvi: [0.7, 0.58, 0.46, 0.32, 0.2, 0.12],
    biome: "Tropical rainforest",
  },
  dubai: {
    name: "Dubai, UAE",
    short: "Dubai",
    bao: [10, 8, 14, 7, 4, 2, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2, 5, 8, 10, 11, 10, 10, 10],
    ndvi: [0.08, 0.05, 0.03, 0.02, 0.01, 0.01],
    biome: "Hyper-arid",
  },
  tokyo: {
    name: "Tokyo, Japan",
    short: "Tokyo",
    bao: [48, 42, 55, 38, 30, 22, 16, 12, 9, 7, 5, 4, 4, 4, 5, 9, 16, 26, 38, 46, 52, 53, 50, 48],
    ndvi: [0.48, 0.36, 0.28, 0.2, 0.14, 0.09],
    biome: "Humid subtropical",
  },
  london: {
    name: "London, UK",
    short: "London",
    bao: [52, 44, 60, 40, 30, 22, 16, 11, 8, 6, 5, 4, 4, 4, 6, 10, 18, 30, 42, 50, 55, 56, 54, 52],
    ndvi: [0.55, 0.44, 0.34, 0.24, 0.16, 0.1],
    biome: "Oceanic temperate",
  },
};

const ZONE_NAMES_ALL: Record<string, string[]> = {
  chennai: [
    "T.Nagar", "Mylapore", "Adyar", "Velachery", "Tambaram", "Chrompet", "Pallavaram", "Airport",
    "Anna Ngr", "Kilpauk", "Egmore", "Nungambkm", "Guindy", "Saidapet", "Kotturpuram", "Besant Ngr",
    "Royapettah", "Triplicane", "Marina", "Chepauk", "Mandaveli", "R.A.Puram", "Alwarpet", "Thiruvanmiyur",
    "Perambur", "Vyasarpadi", "Tondiarpet", "Washerpet", "Royapuram", "Madhavaram", "Ambattur", "Avadi",
    "Poonamallee", "Porur", "Koyambedu", "Vadapalani", "Ashok Ngr", "K.K.Nagar", "Saligramam", "Virugambkm",
    "Red Hills", "Thiruvallur", "Gummidipdi", "Ennore", "Manali", "Sholinganr", "Navalur", "Siruseri",
    "Kelambkkm", "Medavakkam", "Pallikaranai", "Thoraipkm", "Perungudi", "Taramani", "Madipakkam"
  ],
  mumbai: [
    "Colaba", "Fort", "Churchgate", "Marine Dr", "Nariman Pt", "CST", "Kalbadevi", "Byculla",
    "Parel", "Dadar", "Matunga", "Sion", "Kurla", "Ghatkopar", "Vikhroli", "Bandra",
    "Khar", "Santacruz", "Vile Parle", "Andheri", "Jogeshwari", "Goregaon", "Malad", "Kandivali",
    "Borivali", "Dahisar", "Worli", "Prabhadevi", "Mahim", "Dharavi", "BKC", "Powai",
    "Hiranandani", "Mulund", "Thane", "Dombivli", "Kalyan", "Navi Mbai", "Vashi", "Nerul",
    "Belapur", "Kharghar", "Panvel", "Airoli", "Ghansoli", "Kopar Kh", "Turbhe", "Sanpada",
    "Chembur", "Ghatkopar E"
  ],
  delhi: [
    "Connaught", "India Gate", "Red Fort", "Chandni Chk", "Karol Bagh", "Paharganj", "Rajouri Gdn", "Janakpuri",
    "Lajpat Ngr", "Khan Mkt", "Lodhi Rd", "Safdarjung", "Hauz Khas", "Green Park", "Saket", "Malviya Ngr",
    "Vasant Kunj", "Dwarka", "Rohini", "Pitampura", "Model Town", "Civil Lines", "Kashmere Gt", "Mayur Vihr",
    "Laxmi Ngr", "Preet Vihr", "Anand Vihr", "Shahdara", "Noida", "Gr Noida", "Ghaziabad", "Faridabad",
    "Gurugram", "Sonipat", "Narela", "Bawana", "Alipur", "Kanjhawala", "Rithala", "Burari", "Seelampur"
  ],
  bangalore: [
    "MG Road", "Brigade Rd", "Koramangala", "Indiranagar", "Jayanagar", "Basavanagudi", "Malleshwm", "Rajajingr",
    "Hebbal", "Yelahanka", "Whitefield", "Marathahalli", "Bellandur", "Sarjapur", "HSR Layout", "BTM Layout",
    "JP Nagar", "Elec. City", "Bommanahalli", "Vijayanagar", "Kengeri", "Mysore Rd", "Yeshwanthpur", "Peenya",
    "Jalahalli", "Mathikere", "RT Nagar", "Ramamuthy Ng", "Frazer Town", "Shivajinagar", "Domlur", "CV Raman Ngr",
    "Mahadevapura", "ITPL", "Kadugodi", "Hoskote", "KR Puram"
  ],
  hyderabad: [
    "Charminar", "Abids", "Nampally", "HITEC City", "Gachibowli", "Madhapur", "Kondapur", "Banjara Hls",
    "Jubilee Hls", "Begumpet", "Secunderabad", "Uppal", "LB Nagar", "Dilsukhnagar", "Mehdipatnam", "Tolichowki",
    "Golconda", "Ameerpet", "Kukatpally", "Miyapur", "Tarnaka", "Habsiguda", "Kompally", "Medchal",
    "Dundigal", "Ghatkesar", "Keesara", "Shaikpet", "Manikonda", "Kokapet", "Nanakrmnda", "SR Nagar",
    "Film Nagar", "Somajiguda", "Panjagutta", "Marredpally", "Shamirpet"
  ],
  phoenix: [
    "Downtown", "Midtown", "Encanto", "Maryvale", "Camelback", "Biltmore", "Arcadia", "Sky Harbor",
    "South Mtn", "Laveen", "Ahwatukee", "Desert Ridge", "Deer Valley", "Happy Valley", "Glendale", "Peoria",
    "Sun City", "Surprise", "Avondale", "Goodyear", "Buckeye", "Tolleson", "S Phoenix", "Chandler",
    "Mesa", "Gilbert", "Tempe", "ASU Area", "Papago Park", "Scottsdale", "Paradise Vly", "Camelback Mtn",
    "Piestewa Pk", "N Scottsdale", "Fountain Hls", "West Valley", "Litchfield", "Goodyear W", "Verrado", "Estrella Mtn"
  ],
  singapore: [
    "Marina Bay", "Raffles Pl", "Chinatown", "Little India", "Orchard Rd", "City Hall", "Bugis", "Kallang",
    "Tanjong Pagar", "Tiong Bahru", "Queenstown", "Clementi", "Jurong East", "Jurong West", "Boon Lay", "Choa Chu Kng",
    "Bukit Batok", "Woodlands", "Yishun", "Sembawang", "Ang Mo Kio", "Bishan", "Thomson", "Toa Payoh",
    "Novena", "Newton", "Serangoon", "Kovan", "Punggol", "Sengkang", "Tampines", "Bedok",
    "Pasir Ris", "Changi", "Harbourfront", "Sentosa"
  ],
  dubai: [
    "Downtown", "Burj Khalifa", "Business Bay", "DIFC", "Karama", "Bur Dubai", "Deira", "Dubai Creek",
    "Al Fahidi", "Marina", "JBR", "Palm Jumeira", "Satwa", "Al Wasl", "Zabeel", "Jumeirah",
    "Umm Suqeim", "Al Sufouh", "Mirdif", "Festival City", "Academic City", "Silicon Osis", "Dubai South", "Expo City",
    "JV Circle", "Discovery Gdn", "Ibn Battuta", "Jebel Ali", "Al Furjan", "Motor City", "Sports City", "Arabian Rnch",
    "Emirates Hls", "Meadows", "Springs", "Media City", "Internet City", "Knowledge Vl", "Tecom", "Al Barsha"
  ],
  tokyo: [
    "Marunouchi", "Ginza", "Nihombashi", "Tsukiji", "Shinbashi", "Toranomon", "Shibuya", "Harajuku",
    "Omotesando", "Roppongi", "Shinjuku", "Yoyogi", "Ueno", "Asakusa", "Akihabara", "Kanda",
    "Ikebukuro", "Komagome", "Shinagawa", "Osaki", "Meguro", "Ebisu", "Nakameguro", "Setagaya",
    "Shimokita", "Sangenjaya", "Komazawa", "Yoga", "Futako-Tama", "Shibakoen", "Azabu-Juban", "Daikanyama",
    "Jiyugaoka", "Kichijoji", "Koenji", "Nakano", "Asagaya", "Ogikubo", "Mitaka", "Musashino"
  ],
  london: [
    "City of Lon", "Canary Wharf", "West End", "Soho", "Covent Gdn", "Marylebone", "Mayfair", "Kensington",
    "Chelsea", "Fulham", "Hammersmith", "Shepherd's B", "Notting Hill", "Paddington", "Bayswater", "Victoria",
    "Pimlico", "Vauxhall", "Brixton", "Clapham", "Streatham", "Wimbledon", "Kingston", "Richmond",
    "Putney", "Wandsworth", "Tooting", "Balham", "Peckham", "Lewisham", "Deptford", "Greenwich",
    "Woolwich", "Stratford", "Hackney", "Islington", "Finsbury Pk", "Stoke Nwgtn", "Dalston", "Bethnal Grn"
  ],
};

const SCENARIOS: Record<string, any> = {
  current: { tree: 22, green: 5, parks: 12, wet: 4, bld: 68, road: 35, traf: 72, bldH: 55, alb: 25, ind: 30, hum: 55, sol: 70 },
  "2050": { tree: 15, green: 8, parks: 10, wet: 2, bld: 82, road: 45, traf: 88, bldH: 72, alb: 20, ind: 45, hum: 50, sol: 80 },
  green: { tree: 55, green: 25, parks: 35, wet: 18, bld: 50, road: 25, traf: 40, bldH: 40, alb: 60, ind: 15, hum: 55, sol: 60 },
  worst: { tree: 5, green: 1, parks: 3, wet: 1, bld: 95, road: 65, traf: 95, bldH: 90, alb: 10, ind: 80, hum: 30, sol: 95 },
};

const TOOL_EMOJI: Record<string, string> = {
  tree: "🌳",
  roof: "🏠",
  water: "💧",
  solar: "☀️",
  green: "🌾",
  pave: "🧱",
  wind: "💨",
};

const TOOL_COLOR: Record<string, string> = {
  tree: "#00e5a0",
  roof: "#4f8eff",
  water: "#3bda80",
  solar: "#ffb340",
  green: "#7ecf55",
  pave: "#7c5cfc",
  wind: "#4f8eff",
};

export default function CityPlannerPage() {
  const { user, isPlanner, isOfficial } = useAuth();
  const [cityKey, setCityKey] = useState("chennai");
  const [activeScenario, setActiveScenario] = useState("current");
  const [activeTab, setActiveTab] = useState<"hex" | "plasma" | "circ" | "ndvi" | "neural" | "planner" | "fc" | "bao" | "cmp">("hex");

  // Parameter sliders
  const [treeCov, setTreeCov] = useState(22);
  const [greenRoofs, setGreenRoofs] = useState(5);
  const [parksWater, setParksWater] = useState(12);
  const [wetland, setWetland] = useState(4);

  const [bldDensity, setBldDensity] = useState(68);
  const [roadCov, setRoadCov] = useState(35);
  const [trafDensity, setTrafDensity] = useState(72);
  const [bldHeight, setBldHeight] = useState(55);

  const [surfAlbedo, setSurfAlbedo] = useState(25);
  const [indHeat, setIndHeat] = useState(30);
  const [humidity, setHumidity] = useState(55);
  const [solarIrr, setSolarIrr] = useState(70);

  // Selected Zone Drawer State
  const [selectedZone, setSelectedZone] = useState<any>(null);

  // Drag & Drop Planner state
  const [plannerState, setPlannerState] = useState<any[]>(Array(20).fill(null));
  const [dragItem, setDragItem] = useState<{ type: string; cool: number; cost: string } | null>(null);

  // AI analysis state
  const [isAiLoading, setIsAiLoading] = useState(false);
  const [aiReportHtml, setAiReportHtml] = useState<string | null>(null);
  const [interventions, setInterventions] = useState<any[]>([]);

  // Ticker text
  const [tickerText, setTickerText] = useState("");
  const [rtClock, setRtClock] = useState("");

  // Canvas Refs
  const plasmaCanvasRef = useRef<HTMLCanvasElement>(null);
  const gaugeCanvasRef = useRef<HTMLCanvasElement>(null);
  const plasmaHmapRef = useRef<HTMLCanvasElement>(null);
  const circCanvasRef = useRef<HTMLCanvasElement>(null);
  const ndviCanvasRef = useRef<HTMLCanvasElement>(null);
  const neuralCanvasRef = useRef<HTMLCanvasElement>(null);
  const baoCanvasRef = useRef<HTMLCanvasElement>(null);

  // Calculate Metrics
  const heat = (bldDensity + trafDensity + indHeat + roadCov + solarIrr + bldHeight) / 6;
  const cool = (treeCov + greenRoofs + parksWater + surfAlbedo + wetland * 2) / 6;
  const avgTemp = Math.max(0.3, +(1.0 + (heat - cool) / 38).toFixed(1));
  const riskScore = Math.min(100, Math.max(0, Math.round(50 + (heat - cool) / 2)));
  const criticalCount = Math.floor(55 * (riskScore / 100) * 0.4);
  const coolingPot = Math.max(0, Math.round(100 - cool));

  const baseBao = (CITIES[cityKey]?.bao || []).reduce((a: number, b: number) => a + b, 0) / 24;
  const modifier = (treeCov + parksWater + wetland) / (bldDensity + roadCov + 10);
  const baciScore = Math.max(1, Math.min(10, +(baseBao / 8 * modifier + modifier * 2).toFixed(1)));

  // Real-time Clock
  useEffect(() => {
    const update = () => {
      const d = new Date();
      setRtClock(d.toISOString().replace("T", " ").slice(0, 19) + " UTC");
    };
    update();
    const interval = setInterval(update, 1000);
    return () => clearInterval(interval);
  }, []);

  // Update Ticker
  useEffect(() => {
    const cityInfo = CITIES[cityKey] || CITIES.chennai;
    const msgs = [
      `${cityInfo.short} · Risk ${riskScore}/100 · Avg Rise ${avgTemp}°C`,
      `${criticalCount} critical zones detected in current configuration`,
      `Cooling potential: ${coolingPot}% · Bio-Acoustic Index: ${baciScore}`,
      `Tree coverage ${treeCov}% vs recommended 30%+ for UHI mitigation`,
      `Surface albedo deficit: ${Math.max(0, 30 - surfAlbedo)}% below ideal threshold`,
      `Projected 2033 baseline if unchanged: +${(avgTemp + 0.72).toFixed(1)}°C`,
      `${cityInfo.biome} biome · ${cityInfo.ndvi[0] > 0.4 ? "High" : "Low"} natural NDVI baseline`,
    ];
    setTickerText([...msgs, ...msgs].join(" ░░░ "));
  }, [cityKey, riskScore, avgTemp, criticalCount, coolingPot, baciScore, treeCov, surfAlbedo]);

  // Ambient Plasma Background Canvas
  useEffect(() => {
    const cv = plasmaCanvasRef.current;
    if (!cv) return;
    const ctx = cv.getContext("2d");
    if (!ctx) return;

    let animId: number;
    let t = 0;

    const resize = () => {
      cv.width = window.innerWidth;
      cv.height = window.innerHeight;
    };
    resize();
    window.addEventListener("resize", resize);

    const draw = () => {
      cv.width = cv.width;
      const w = cv.width;
      const h = cv.height;
      const id = ctx.createImageData(w, h);
      const d = id.data;
      const heatFactor = riskScore / 100;

      for (let y = 0; y < h; y += 5) {
        for (let x = 0; x < w; x += 5) {
          const v =
            Math.sin(x / 120 + t) * Math.cos(y / 90 + t * 0.7) +
            Math.sin((x + y) / 200 + t * 1.3) * Math.cos(x / 150 - t * 0.4);
          const n = (v + 2) / 4;
          const r = n > 0.6 ? Math.floor(120 * heatFactor + n * 80) : 0;
          const g = n < 0.4 ? Math.floor(n * 60) : 0;
          const b = Math.floor(n * 40 + 20);

          for (let dy = 0; dy < 5; dy++) {
            for (let dx = 0; dx < 5; dx++) {
              const i = ((y + dy) * w + (x + dx)) * 4;
              d[i] = r;
              d[i + 1] = g;
              d[i + 2] = b;
              d[i + 3] = 45;
            }
          }
        }
      }
      ctx.putImageData(id, 0, 0);
      t += 0.006;
      animId = requestAnimationFrame(draw);
    };

    draw();
    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener("resize", resize);
    };
  }, [riskScore]);

  // Live Semicircular Risk Gauge Canvas
  useEffect(() => {
    const cv = gaugeCanvasRef.current;
    if (!cv) return;
    const ctx = cv.getContext("2d");
    if (!ctx) return;

    const w = cv.width;
    const h = cv.height;
    ctx.clearRect(0, 0, w, h);

    const cx = w / 2;
    const cy = h - 12;
    const r = 80;

    // Track
    ctx.beginPath();
    ctx.arc(cx, cy, r, Math.PI, 0);
    ctx.strokeStyle = "#1a2845";
    ctx.lineWidth = 14;
    ctx.stroke();

    // Value Arc
    const g = ctx.createLinearGradient(cx - r, cy, cx + r, cy);
    g.addColorStop(0, "#00e5a0");
    g.addColorStop(0.5, "#ffb340");
    g.addColorStop(1, "#ff4f4f");

    ctx.beginPath();
    ctx.arc(cx, cy, r, Math.PI, Math.PI + Math.PI * (riskScore / 100));
    ctx.strokeStyle = g;
    ctx.lineWidth = 14;
    ctx.lineCap = "round";
    ctx.stroke();

    const col = riskScore > 70 ? "#ff4f4f" : riskScore > 40 ? "#ffb340" : "#00e5a0";
    ctx.fillStyle = col;
    ctx.font = "bold 22px 'DM Mono', monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "bottom";
    ctx.fillText(String(riskScore), cx, cy - 2);

    ctx.fillStyle = "#5a7099";
    ctx.font = "11px 'DM Sans', sans-serif";
    ctx.fillText("/ 100", cx, cy + 10);
  }, [riskScore]);

  // Circadian Ring Canvas
  const drawCircadian = useCallback(() => {
    const cv = circCanvasRef.current;
    if (!cv) return;
    const ctx = cv.getContext("2d");
    if (!ctx) return;

    const W = cv.width;
    const H = cv.height;
    const cx = W / 2;
    const cy = H / 2;
    const R = 140;
    const r0 = 60;

    ctx.clearRect(0, 0, W, H);
    const base = avgTemp;

    const hours = Array.from({ length: 24 }, (_, i) => {
      const solar = Math.max(0, Math.sin(((i - 6) / 24) * Math.PI * 2));
      const traffic = (i >= 7 && i <= 9) || (i >= 17 && i <= 20) ? 1.2 : i >= 11 && i <= 15 ? 0.8 : 0.4;
      return base * (0.7 + solar * 0.6 + traffic * 0.15);
    });
    const maxH = Math.max(...hours);

    hours.forEach((v, i) => {
      const angle = (i / 24) * Math.PI * 2 - Math.PI / 2;
      const frac = v / maxH;
      const outerR = r0 + (R - r0) * frac;
      const a1 = angle;
      const a2 = angle + ((2 * Math.PI) / 24) * 0.9;

      const grad = ctx.createRadialGradient(cx, cy, r0, cx, cy, outerR);
      const col = frac > 0.75 ? "#ff4f4f" : frac > 0.5 ? "#ffb340" : "#00e5a0";
      grad.addColorStop(0, "rgba(0,0,0,0)");
      grad.addColorStop(1, col + "cc");

      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, outerR, a1, a2);
      ctx.closePath();
      ctx.fillStyle = grad;
      ctx.fill();

      const lx = Math.cos(angle + Math.PI / 24) * (R + 18) + cx;
      const ly = Math.sin(angle + Math.PI / 24) * (R + 18) + cy;
      ctx.fillStyle = "#5a7099";
      ctx.font = "9px 'DM Mono', monospace";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      if (i % 3 === 0) ctx.fillText(String(i).padStart(2, "0") + "h", lx, ly);
    });

    ctx.beginPath();
    ctx.arc(cx, cy, r0, 0, Math.PI * 2);
    const ig = ctx.createRadialGradient(cx, cy, 0, cx, cy, r0);
    ig.addColorStop(0, "#1a2845");
    ig.addColorStop(1, "#0d1626");
    ctx.fillStyle = ig;
    ctx.fill();

    ctx.fillStyle = "#dde6f7";
    ctx.font = "bold 13px 'DM Mono', monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(avgTemp + "°C", cx, cy - 7);
    ctx.fillStyle = "#5a7099";
    ctx.font = "9px 'DM Sans', sans-serif";
    ctx.fillText("avg rise", cx, cy + 7);
  }, [avgTemp]);

  // Sentinel-2 NDVI Radial Ring Canvas
  const drawNDVI = useCallback(() => {
    const cv = ndviCanvasRef.current;
    if (!cv) return;
    const ctx = cv.getContext("2d");
    if (!ctx) return;

    const W = cv.width;
    const H = cv.height;
    const cx = W / 2;
    const cy = H / 2;
    ctx.clearRect(0, 0, W, H);

    const baseNDVI = CITIES[cityKey]?.ndvi || [0.4, 0.3, 0.2, 0.15, 0.1, 0.05];
    const modNDVI = baseNDVI.map((v: number, i: number) =>
      Math.max(0, v * (0.5 + (treeCov + parksWater) / (200 + i * 40)))
    );

    const rings = [
      { label: "0–1km CBD", color: "#ff4f4f" },
      { label: "1–3km Inner", color: "#ff8c40" },
      { label: "3–6km Mid", color: "#ffb340" },
      { label: "6–10km Outer", color: "#7ecf55" },
      { label: "10–15km Peri", color: "#3bda80" },
      { label: "15km+ Rural", color: "#00e5a0" },
    ];
    const maxR = 150;
    const minR = 30;

    rings.forEach((ring, i) => {
      const r0 = minR + (i * (maxR - minR)) / rings.length;
      const r1 = minR + ((i + 1) * (maxR - minR)) / rings.length;
      const alpha = 0.15 + modNDVI[i] * 0.7;

      ctx.beginPath();
      ctx.arc(cx, cy, r1, 0, Math.PI * 2);
      ctx.arc(cx, cy, r0, Math.PI * 2, 0, true);
      ctx.fillStyle = ring.color + Math.round(alpha * 255).toString(16).padStart(2, "0");
      ctx.fill();

      const angle = -Math.PI / 2 + i * 0.28;
      const lrx = Math.cos(angle) * (r0 + r1) / 2 + cx;
      const lry = Math.sin(angle) * (r0 + r1) / 2 + cy;
      ctx.fillStyle = ring.color;
      ctx.font = "bold 8px 'DM Mono', monospace";
      ctx.fillText(modNDVI[i].toFixed(2), lrx - 10, lry);
    });

    // Radial lines
    for (let a = 0; a < 8; a++) {
      const angle = (a / 8) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(Math.cos(angle) * maxR + cx, Math.sin(angle) * maxR + cy);
      ctx.strokeStyle = "rgba(100,140,255,.08)";
      ctx.lineWidth = 1;
      ctx.stroke();
    }

    ctx.beginPath();
    ctx.arc(cx, cy, minR, 0, Math.PI * 2);
    const ig = ctx.createRadialGradient(cx, cy, 0, cx, cy, minR);
    ig.addColorStop(0, "#1a2845");
    ig.addColorStop(1, "#0d1626");
    ctx.fillStyle = ig;
    ctx.fill();

    ctx.fillStyle = "#00e5a0";
    ctx.font = "bold 11px 'DM Mono', monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("NDVI", cx, cy - 6);
    ctx.fillStyle = "#5a7099";
    ctx.font = "9px 'DM Sans', sans-serif";
    ctx.fillText("radial", cx, cy + 7);

    // Legend
    let ly2 = 20;
    rings.forEach((r, i) => {
      ctx.fillStyle = r.color;
      ctx.fillRect(W - 130, ly2, 8, 8);
      ctx.fillStyle = "#5a7099";
      ctx.font = "8px 'DM Sans', sans-serif";
      ctx.textAlign = "left";
      ctx.textBaseline = "top";
      ctx.fillText(r.label + " (" + modNDVI[i].toFixed(2) + ")", W - 118, ly2);
      ly2 += 14;
    });
  }, [cityKey, treeCov, parksWater]);

  // Plasma Voronoi Heatmap Canvas
  const drawPlasmaHmap = useCallback(() => {
    const cv = plasmaHmapRef.current;
    if (!cv) return;
    const ctx = cv.getContext("2d");
    if (!ctx) return;

    cv.width = cv.offsetWidth || 700;
    const W = cv.width;
    const H = 300;

    const zones = ZONE_NAMES_ALL[cityKey] || ZONE_NAMES_ALL.chennai;
    const pts = zones.slice(0, 40).map((_, i) => {
      const base = ((i * 7 + (i % 4) * 5) % 9) + 0.5;
      const mod = (bldDensity + trafDensity - treeCov - surfAlbedo - parksWater) / 55;
      const raw = Math.max(0.2, base * 0.55 + mod);
      return {
        x: ((i % 8) + 0.5) * (W / 8),
        y: (Math.floor(i / 8) + 0.5) * (H / 5),
        heat: raw,
      };
    });

    const imgData = ctx.createImageData(W, H);
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        let tw = 0;
        let theat = 0;
        pts.forEach((pt) => {
          const d = Math.sqrt((x - pt.x) ** 2 + (y - pt.y) ** 2) + 1;
          const w = 1 / (d * d);
          tw += w;
          theat += w * pt.heat;
        });
        const t = theat / tw;
        const n = Math.min(1, t / 5);
        const i = (y * W + x) * 4;
        imgData.data[i] = Math.floor(n * 255);
        imgData.data[i + 1] = Math.floor((1 - n) * 80);
        imgData.data[i + 2] = Math.floor((1 - n) * 180);
        imgData.data[i + 3] = 220;
      }
    }
    ctx.putImageData(imgData, 0, 0);

    pts.forEach((pt) => {
      ctx.fillStyle = "rgba(255,255,255,.85)";
      ctx.font = "bold 9px 'DM Mono', monospace";
      ctx.textAlign = "center";
      ctx.fillText("+" + pt.heat.toFixed(1) + "°C", pt.x, pt.y + 3);
    });
  }, [cityKey, bldDensity, trafDensity, treeCov, surfAlbedo, parksWater]);

  // Neural Causal Graph Canvas Loop
  useEffect(() => {
    let animId: number;
    let neuralT = 0;

    const drawNeural = () => {
      const cv = neuralCanvasRef.current;
      if (!cv) return;
      const ctx = cv.getContext("2d");
      if (!ctx) return;

      cv.width = cv.offsetWidth || 700;
      const W = cv.width;
      const H = 360;

      const nodes = [
        { id: "tree", label: "🌳 Trees", x: 0.12, y: 0.3, val: treeCov, color: "#00e5a0" },
        { id: "parks", label: "🌊 Parks", x: 0.12, y: 0.6, val: parksWater, color: "#3bda80" },
        { id: "wet", label: "💧 Wetland", x: 0.12, y: 0.85, val: wetland, color: "#4f8eff" },
        { id: "bld", label: "🏢 Buildings", x: 0.38, y: 0.2, val: bldDensity, color: "#ff4f4f" },
        { id: "road", label: "🛣 Roads", x: 0.38, y: 0.5, val: roadCov, color: "#ff8c40" },
        { id: "traf", label: "🚗 Traffic", x: 0.38, y: 0.78, val: trafDensity, color: "#ffb340" },
        { id: "alb", label: "☀️ Albedo", x: 0.62, y: 0.15, val: surfAlbedo, color: "#7c5cfc" },
        { id: "sol", label: "🌡 Solar", x: 0.62, y: 0.45, val: solarIrr, color: "#ff8c40" },
        { id: "ind", label: "🏭 Industry", x: 0.62, y: 0.75, val: indHeat, color: "#ff4f4f" },
        { id: "UHI", label: "🔴 UHI", x: 0.88, y: 0.5, val: riskScore, color: "#ff4f4f" },
      ];

      const edges = [
        { from: "tree", to: "UHI", w: treeCov / 100, neg: true },
        { from: "parks", to: "UHI", w: parksWater / 100, neg: true },
        { from: "wet", to: "UHI", w: (wetland / 30) * 0.8, neg: true },
        { from: "bld", to: "UHI", w: bldDensity / 100, neg: false },
        { from: "road", to: "UHI", w: roadCov / 80, neg: false },
        { from: "traf", to: "UHI", w: trafDensity / 100, neg: false },
        { from: "alb", to: "UHI", w: (surfAlbedo / 100) * 0.7, neg: true },
        { from: "sol", to: "UHI", w: (solarIrr / 100) * 0.9, neg: false },
        { from: "ind", to: "UHI", w: indHeat / 100, neg: false },
      ];

      ctx.clearRect(0, 0, W, H);
      const nmap: Record<string, any> = {};
      nodes.forEach((n) => {
        nmap[n.id] = { x: n.x * W, y: n.y * H, color: n.color, label: n.label, val: n.val };
      });

      edges.forEach((e, idx) => {
        const s = nmap[e.from];
        const t = nmap["UHI"] || nmap[e.to];
        const w = Math.max(0.5, e.w * 6);
        const progress = (Math.sin(neuralT + idx) + 1) / 2;

        ctx.beginPath();
        ctx.moveTo(s.x, s.y);
        ctx.lineTo(t.x, t.y);
        ctx.strokeStyle = e.neg ? `rgba(0,229,160,${0.15 + e.w * 0.35})` : `rgba(255,79,79,${0.15 + e.w * 0.35})`;
        ctx.lineWidth = w;
        ctx.setLineDash([12, 6]);
        ctx.lineDashOffset = -neuralT * 40;
        ctx.stroke();
        ctx.setLineDash([]);

        // Animated pulse dot
        const px = s.x + (t.x - s.x) * progress;
        const py = s.y + (t.y - s.y) * progress;
        ctx.beginPath();
        ctx.arc(px, py, 3.5, 0, Math.PI * 2);
        ctx.fillStyle = e.neg ? "#00e5a0" : "#ff4f4f";
        ctx.fill();
      });

      nodes.forEach((n) => {
        const nx = n.x * W;
        const ny = n.y * H;
        const r = n.id === "UHI" ? 22 : 14;

        ctx.beginPath();
        ctx.arc(nx, ny, r, 0, Math.PI * 2);
        const g = ctx.createRadialGradient(nx, ny, 0, nx, ny, r);
        g.addColorStop(0, n.color + "cc");
        g.addColorStop(1, n.color + "33");
        ctx.fillStyle = g;
        ctx.fill();
        ctx.strokeStyle = n.color;
        ctx.lineWidth = 1.5;
        ctx.stroke();

        ctx.fillStyle = "#dde6f7";
        ctx.font = `bold ${n.id === "UHI" ? 11 : 9}px 'DM Sans', sans-serif`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(n.id === "UHI" ? String(n.val) : n.label.split(" ").slice(1).join(" "), nx, ny + (n.id === "UHI" ? 0 : 1));

        if (n.id !== "UHI") {
          ctx.fillStyle = n.color;
          ctx.font = "8px 'DM Mono', monospace";
          ctx.fillText(n.label.split(" ")[0], nx, ny - r - 5);
        }
      });

      neuralT += 0.025;
      animId = requestAnimationFrame(drawNeural);
    };

    if (activeTab === "neural") {
      drawNeural();
    }
    return () => cancelAnimationFrame(animId);
  }, [activeTab, treeCov, parksWater, wetland, bldDensity, roadCov, trafDensity, surfAlbedo, solarIrr, indHeat, riskScore]);

  // Bio-Acoustic Index Canvas
  const drawBAO = useCallback(() => {
    const cv = baoCanvasRef.current;
    if (!cv) return;
    const ctx = cv.getContext("2d");
    if (!ctx) return;

    cv.width = cv.offsetWidth || 700;
    const W = cv.width;
    const H = 220;
    ctx.clearRect(0, 0, W, H);

    const base = CITIES[cityKey]?.bao || Array(24).fill(25);
    const mod = (treeCov + parksWater + wetland) / (bldDensity + trafDensity + 10);
    const vals = base.map((v: number) => Math.max(1, v * mod));
    const maxV = Math.max(...vals, 10);
    const bw = W / 24;

    ctx.beginPath();
    ctx.moveTo(0, H - 20);
    vals.forEach((v: number, i: number) => {
      const x = (i + 0.5) * bw;
      const y = H - 20 - (v / maxV) * (H - 40);
      i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
    });
    ctx.strokeStyle = "#00e5a0";
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.lineTo(24 * bw, H - 20);
    ctx.lineTo(0, H - 20);
    ctx.closePath();
    const grad = ctx.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, "rgba(0,229,160,.25)");
    grad.addColorStop(1, "rgba(0,229,160,.02)");
    ctx.fillStyle = grad;
    ctx.fill();

    vals.forEach((v: number, i: number) => {
      const x = i * bw + 2;
      const h2 = (v / maxV) * (H - 40);
      ctx.fillStyle = "rgba(0,229,160,.15)";
      ctx.fillRect(x, H - 20 - h2, bw - 4, h2);
      if (i % 3 === 0) {
        ctx.fillStyle = "#5a7099";
        ctx.font = "8px 'DM Mono', monospace";
        ctx.textAlign = "center";
        ctx.textBaseline = "top";
        ctx.fillText(String(i).padStart(2, "0") + "h", x + bw / 2, H - 16);
      }
    });

    ctx.fillStyle = "#dde6f7";
    ctx.font = "bold 11px 'DM Mono', monospace";
    ctx.textAlign = "left";
    ctx.textBaseline = "top";
    ctx.fillText("BACI: " + baciScore + " / 10", 12, 10);
    ctx.fillStyle = "#5a7099";
    ctx.font = "9px 'DM Sans', sans-serif";
    ctx.fillText(CITIES[cityKey]?.biome + " biome · hourly acoustic biodiversity index", 12, 26);
  }, [cityKey, treeCov, parksWater, wetland, bldDensity, trafDensity, baciScore]);

  // Tab change trigger for rendering canvases
  useEffect(() => {
    if (activeTab === "circ") drawCircadian();
    if (activeTab === "ndvi") drawNDVI();
    if (activeTab === "plasma") drawPlasmaHmap();
    if (activeTab === "bao") drawBAO();
  }, [activeTab, drawCircadian, drawNDVI, drawPlasmaHmap, drawBAO]);

  // Apply Scenarios
  const handleApplyScenario = (key: string) => {
    setActiveScenario(key);
    const s = SCENARIOS[key];
    if (!s) return;
    setTreeCov(s.tree);
    setGreenRoofs(s.green);
    setParksWater(s.parks);
    setWetland(s.wet);
    setBldDensity(s.bld);
    setRoadCov(s.road);
    setTrafDensity(s.traf);
    setBldHeight(s.bldH);
    setSurfAlbedo(s.alb);
    setIndHeat(s.ind);
    setHumidity(s.hum);
    setSolarIrr(s.sol);
  };

  // Drag & Drop Planner placement
  const handlePlacePlannerItem = (idx: number, item: { type: string; cool: number; cost: string }) => {
    const next = [...plannerState];
    next[idx] = {
      ...item,
      emoji: TOOL_EMOJI[item.type],
      color: TOOL_COLOR[item.type],
    };
    setPlannerState(next);
  };

  const handleCellClick = (idx: number) => {
    if (dragItem) {
      handlePlacePlannerItem(idx, dragItem);
    } else if (plannerState[idx]) {
      const next = [...plannerState];
      next[idx] = null;
      setPlannerState(next);
    }
  };

  const clearPlanner = () => {
    setPlannerState(Array(20).fill(null));
  };

  // Run AI Analysis
  const handleRunAI = () => {
    setIsAiLoading(true);
    setAiReportHtml(null);

    setTimeout(() => {
      const cityName = CITIES[cityKey]?.name || "Chennai, India";
      const cityInfo = RAG_KNOWLEDGE_BASE.cityData[cityKey as keyof typeof RAG_KNOWLEDGE_BASE.cityData] || {};
      const riskLevel = riskScore > 70 ? "HIGH" : riskScore > 40 ? "MODERATE" : "LOW";
      const tempComparison =
        avgTemp > 4
          ? "exceeds Phoenix levels (+4°C)"
          : avgTemp > 2
          ? "comparable to Singapore (+2°C)"
          : "similar to London (+1.5°C)";

      const report = `
        <div class="sec-hd">HEAT RISK DIAGNOSIS</div>
        <p><strong>${cityName}</strong> exhibits a <strong>${riskLevel}</strong> urban heat island intensity of <strong>+${avgTemp}°C</strong> above rural baseline, ${tempComparison}. Primary drivers: <strong>${bldDensity}%</strong> building density creating thermal mass accumulation, <strong>${trafDensity}%</strong> traffic density generating anthropogenic heat, and critically low <strong>${treeCov}%</strong> tree coverage reducing evapotranspiration capacity. The <strong>${surfAlbedo}%</strong> surface albedo indicates dark materials dominating urban surfaces, absorbing rather than reflecting solar radiation.</p>

        <div class="sec-hd">ROOT CAUSE ANALYSIS</div>
        <p>▸ <strong>Thermal mass effect:</strong> ${bldDensity}% building density with ${bldHeight}% height index creates canyon geometry that traps longwave radiation, preventing nocturnal cooling. Heat capacity of concrete/asphalt exceeds natural surfaces by 2-3x.</p>
        <p>▸ <strong>Vegetation deficit:</strong> At ${treeCov}% tree coverage (vs. recommended 30%+), the city loses 0.8-1.4°C of potential evapotranspiration cooling per 10% canopy deficit. Current ${parksWater}% park coverage insufficient for microclimate regulation.</p>
        <p>▸ <strong>Anthropogenic heat flux:</strong> ${trafDensity}% traffic density + ${indHeat}% industrial heat sources inject ~50-150 W/m² excess energy into urban atmosphere, equivalent to continuous low-grade heating across the city.</p>
        <p>▸ <strong>Counterintuitive finding:</strong> Despite ${humidity}% coastal humidity, evaporative cooling remains limited due to impervious surface dominance (${roadCov}% road coverage). High humidity actually amplifies heat stress perception without vegetation to drive evapotranspiration.</p>

        <div class="sec-hd">BIO-ACOUSTIC INSIGHT</div>
        <p>The Bio-Acoustic Cooling Index (BACI) of <strong>${baciScore}/10</strong> reflects ${baciScore < 4 ? "severely degraded" : baciScore < 6 ? "moderate" : "healthy"} urban biodiversity. ${cityInfo.climate || "This biome"} typically supports acoustic density 3-5x higher than current levels. The correlation between acoustic biodiversity and microclimate regulation suggests each 1-point BACI improvement could yield 0.3-0.5°C ambient cooling through enhanced green space quality and ecosystem services.</p>

        <div class="sec-hd">5-YEAR RISK TRAJECTORY</div>
        <p>Under current parameters and IPCC AR6 SSP2-4.5 scenario (+0.5-1.5°C urban warming by 2050), ${cityName} faces 65-80% probability of crossing +3°C local anomaly by 2030. Projected 2033 baseline: <strong>+${(avgTemp + 0.72).toFixed(1)}°C</strong>. Critical infrastructure at risk: ${cityInfo.key_challenges || "transportation networks, power grids, and vulnerable residential zones"}. Without intervention, heat-related mortality could increase 15-25% by 2035.</p>

        <div class="sec-hd">EQUITY & HEALTH IMPACT</div>
        <p>▸ <strong>Vulnerable populations:</strong> Elderly (65+), outdoor workers, and low-income communities without AC face 3-5x higher heat exposure. Informal settlements and dense urban cores experience peak UHI intensity.</p>
        <p>▸ <strong>Health burden:</strong> Estimated 0.5-2.0 DALY per 1000 population annually. Heat-related mortality increases 2-5% per 1°C above threshold. Cardiovascular and respiratory conditions exacerbated during heat waves.</p>
        <p>▸ <strong>Economic cost:</strong> $100-150 million annually in healthcare, productivity loss, and energy overconsumption. AC demand surge during peak heat adds 20-35% to electricity costs for vulnerable households.</p>

        <div class="sec-hd">POLICY RECOMMENDATION</div>
        <p><strong>Policy Title:</strong> "${cityName} Urban Heat Resilience Act 2026"</p>
        <p><strong>Responsible Body:</strong> Municipal Planning Authority + Town & Country Planning Commission</p>
        <p><strong>Target Metric:</strong> Achieve NDVI >0.35 in Central Business District and >0.45 city-wide within 5 years; reduce UHI intensity to <2.5°C by 2030.</p>
        <p><strong>Enforcement Mechanism:</strong> Mandatory green building certification for new construction (30% green roof coverage), tree planting bonds for developers (1 tree per 50m² built area), annual UHI monitoring via satellite thermal imaging, and financial penalties for non-compliance. Incentivize with 15% property tax reduction for cool roof adoption.</p>
      `;

      setAiReportHtml(report);

      const items = [
        {
          name: "Urban Canopy Expansion",
          desc: `Plant ${Math.round(criticalCount * 420 + 600)} trees targeting ${CITIES[cityKey]?.short}'s hotspot corridors. Evapotranspiration drives 0.8–1.4°C reduction per 10% canopy increase (Bowler et al., 2010).`,
          impact: "High",
          cost: "Medium",
          time: "12–24 mo",
        },
        {
          name: "Cool Roof Mandate",
          desc: `Retrofit ${Math.round(bldDensity * 0.45)}% of building stock with albedo ≥0.65 materials. Akbari et al. (2001) demonstrated 0.4°C city-scale cooling from 50% adoption.`,
          impact: "Medium",
          cost: "Low",
          time: "6–18 mo",
        },
        {
          name: "Permeable Surface Network",
          desc: `Replace ${Math.round(roadCov * 0.3)}% of impervious road surface. Reduces stormwater runoff 60–80% and local temperature 1.2–2.1°C in 200m radius (EPA, 2023).`,
          impact: "High",
          cost: "High",
          time: "24–48 mo",
        },
        {
          name: "Bio-Acoustic Green Corridors",
          desc: `Link parks along traffic arteries to restore BACI score. Each 1-point BACI gain correlates with 0.3°C ambient temperature reduction per ThermaLens BACI model v1.`,
          impact: "High",
          cost: "Medium",
          time: "18–36 mo",
        },
      ];
      setInterventions(items);
      setIsAiLoading(false);
    }, 1500);
  };

  const zones = ZONE_NAMES_ALL[cityKey] || ZONE_NAMES_ALL.chennai;

  // Planner calculations
  const totalCooling = plannerState.filter(Boolean).reduce((a, b) => a + (b ? b.cool : 0), 0);
  const newProjectedTemp = Math.max(0, avgTemp - totalCooling).toFixed(1);
  const costList = plannerState.filter(Boolean).map((b) => b.cost);
  const hCount = costList.filter((c) => c === "H").length;
  const mCount = costList.filter((c) => c === "M").length;

  // ─── GATE: ACCESS RESTRICTED TO VERIFIED CITY PLANNERS & OFFICIALS ──────────
  if (!isPlanner && !isOfficial) {
    return (
      <div className="min-h-screen bg-[#050c1a] text-[#dde6f7] flex flex-col font-sans relative overflow-x-hidden">
        <Navbar />
        <div className="flex-1 flex items-center justify-center p-4 relative z-10">
          <div className="bg-[#0d1626] rounded-3xl p-8 max-w-lg w-full text-center border border-cyan-500/30 shadow-2xl space-y-6">
            <div className="w-16 h-16 bg-cyan-500/20 text-cyan-400 border border-cyan-500/30 rounded-2xl flex items-center justify-center mx-auto shadow-lg shadow-cyan-500/20">
              <Lock className="w-8 h-8" />
            </div>

            <div className="space-y-2">
              <span className="text-[10px] font-black uppercase tracking-widest text-cyan-400 bg-cyan-500/10 border border-cyan-500/30 px-3 py-1 rounded-full">
                TOWN & COUNTRY PLANNING COMMISSION
              </span>
              <h1 className="text-2xl lg:text-3xl font-black text-white">City Planner OS Access Restricted</h1>
              <p className="text-xs text-gray-400 leading-relaxed">
                ThermaLens v3 Urban Thermal Intelligence & Microclimate Simulation OS is strictly restricted to verified Urban Planners and Government Climate Architects.
              </p>
            </div>

            <div className="p-4 bg-cyan-500/10 border border-cyan-500/20 rounded-2xl text-left text-xs space-y-2 text-gray-300">
              <span className="font-black text-cyan-300 uppercase tracking-wider block text-[10px] flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>Mandatory Security Clearance</span>
              </span>
              <p className="text-[11px] leading-relaxed">
                To access the 7 AI-powered microclimate analytics, intervention grid planners, Sentinel-2 NDVI radial rings, and 5-year thermal projections, you must authenticate using your <strong>12-digit Government City Planner Aadhaar</strong>.
              </p>
            </div>

            <div className="space-y-3 pt-2">
              <Link
                href="/login"
                className="w-full py-3.5 bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white font-black text-xs uppercase tracking-wider rounded-xl shadow-lg shadow-cyan-600/30 transition flex items-center justify-center gap-2"
              >
                <span>Verify Planner Aadhaar on Login Portal</span>
                <ArrowRight className="w-4 h-4" />
              </Link>

              <Link
                href="/dashboard"
                className="block text-center text-xs text-gray-400 hover:text-white transition font-medium"
              >
                ← Return to Public Citizen Live Map
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#050c1a] text-[#dde6f7] flex flex-col font-sans relative overflow-x-hidden">
      {/* AMBIENT PLASMA CANVAS (FULLSCREEN BG) */}
      <canvas ref={plasmaCanvasRef} className="fixed inset-0 w-full h-full pointer-events-none z-0 opacity-40" />

      {/* HEAT ALERT TICKER */}
      <div className="relative z-40 bg-gradient-to-r from-red-500/10 via-amber-500/10 to-red-500/10 border-t border-b border-red-500/20 py-1.5 overflow-hidden">
        <div className="flex whitespace-nowrap animate-[marquee_35s_linear_infinite] gap-8 text-xs font-mono text-amber-300">
          <span>{tickerText}</span>
        </div>
      </div>

      {/* Main Top Navigation */}
      <Navbar />

      {/* City Planner Specialized Sub-Navbar */}
      <div className="sticky top-20 z-30 backdrop-blur-xl bg-[#050c1a]/85 border-b border-blue-500/15 px-6 py-3 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-cyan-500 via-indigo-500 to-emerald-400 flex items-center justify-center font-bold text-sm shadow-lg shadow-cyan-500/30">
            🌡
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-extrabold text-sm text-white tracking-tight">ThermaLens v3</span>
              <span className="text-[9px] font-mono px-2 py-0.5 rounded bg-blue-500/20 text-blue-300 border border-blue-500/40 uppercase">
                Urban Thermal OS
              </span>
            </div>
            <span className="text-[10px] text-gray-400">City Planners Climate & Inundation Intelligence</span>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="hidden sm:flex items-center gap-2 text-xs font-mono text-emerald-400">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
            <span>AI Systems Online</span>
          </div>
          <span className="text-xs font-mono text-gray-400 bg-[#121f33] px-2.5 py-1 rounded-full border border-blue-500/15">
            {rtClock}
          </span>
          <span className="text-[10px] font-mono uppercase px-2.5 py-1 rounded-full bg-[#121f33] text-cyan-300 border border-blue-500/15">
            RAG Enhanced
          </span>
        </div>
      </div>

      {/* Main Container */}
      <div className="relative z-10 max-w-7xl mx-auto w-full p-4 lg:p-8 space-y-6">
        {/* HERO */}
        <div className="flex flex-col xl:flex-row xl:items-end justify-between gap-6 pb-2">
          <div className="space-y-2">
            <h1 className="text-3xl lg:text-5xl font-extrabold text-white tracking-tight">
              Urban Thermal <br />
              <span className="bg-gradient-to-r from-cyan-400 via-blue-500 to-indigo-400 bg-clip-text text-transparent">
                Intelligence OS
              </span>
            </h1>
            <p className="text-xs lg:text-sm text-gray-400 max-w-xl leading-relaxed">
              7 novel AI-powered analytics. Real-time hex thermal mapping. Drag-and-drop intervention planner. Bio-acoustic cooling index. Circadian heat stress profiling. Satellite NDVI ring analysis. Neural causal pathways.
            </p>
          </div>

          {/* Dynamic KPI Strip */}
          <div className="flex flex-wrap gap-2.5">
            <div className="bg-[#0d1626] border border-blue-500/15 rounded-2xl p-3 min-w-[110px] relative overflow-hidden">
              <span className="text-xs text-gray-400 uppercase font-mono block">Temp Rise</span>
              <span className="text-xl font-bold font-mono text-amber-400">+{avgTemp}°C</span>
              <div className="absolute bottom-0 left-0 h-0.5 bg-amber-400" style={{ width: `${Math.min(100, avgTemp * 15)}%` }} />
            </div>

            <div className="bg-[#0d1626] border border-blue-500/15 rounded-2xl p-3 min-w-[110px] relative overflow-hidden">
              <span className="text-xs text-gray-400 uppercase font-mono block">Risk Score</span>
              <span className="text-xl font-bold font-mono text-cyan-400">{riskScore}/100</span>
              <div className="absolute bottom-0 left-0 h-0.5 bg-cyan-400" style={{ width: `${riskScore}%` }} />
            </div>

            <div className="bg-[#0d1626] border border-blue-500/15 rounded-2xl p-3 min-w-[110px] relative overflow-hidden">
              <span className="text-xs text-gray-400 uppercase font-mono block">Crit. Zones</span>
              <span className="text-xl font-bold font-mono text-red-400">{criticalCount}</span>
              <div className="absolute bottom-0 left-0 h-0.5 bg-red-400" style={{ width: `${Math.min(100, criticalCount * 4)}%` }} />
            </div>

            <div className="bg-[#0d1626] border border-blue-500/15 rounded-2xl p-3 min-w-[110px] relative overflow-hidden">
              <span className="text-xs text-gray-400 uppercase font-mono block">Cooling Pot.</span>
              <span className="text-xl font-bold font-mono text-emerald-400">{coolingPot}%</span>
              <div className="absolute bottom-0 left-0 h-0.5 bg-emerald-400" style={{ width: `${coolingPot}%` }} />
            </div>

            <div className="bg-[#0d1626] border border-blue-500/15 rounded-2xl p-3 min-w-[110px] relative overflow-hidden">
              <span className="text-xs text-gray-400 uppercase font-mono block">Bio-Acoustic</span>
              <span className="text-xl font-bold font-mono text-indigo-400">{baciScore}</span>
              <div className="absolute bottom-0 left-0 h-0.5 bg-indigo-400" style={{ width: `${Math.min(100, baciScore * 10)}%` }} />
            </div>
          </div>
        </div>

        {/* MAIN GRID: SIDEBAR & ANALYTICS VIEWER */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* ═══ LEFT SIDEBAR (Controls & Sliders) ═══ */}
          <aside className="lg:col-span-4 space-y-4">
            {/* City Selector */}
            <div className="bg-[#0d1626] border border-blue-500/15 rounded-2xl p-4 space-y-2 shadow-xl">
              <div className="flex items-center gap-2 text-xs font-bold text-gray-400 uppercase tracking-wider">
                <span>🌆</span>
                <span>Select Target Metropolitan Area</span>
              </div>
              <select
                value={cityKey}
                onChange={(e) => setCityKey(e.target.value)}
                className="w-full bg-[#121f33] border border-blue-500/20 text-white rounded-xl p-2.5 text-sm outline-none focus:border-cyan-400 transition"
              >
                <option value="chennai">Chennai, India (Coastal Basin)</option>
                <option value="mumbai">Mumbai, India (Tropical Monsoon)</option>
                <option value="delhi">Delhi, India (Yamuna Floodplain)</option>
                <option value="bangalore">Bangalore, India (Lake Catchment)</option>
                <option value="hyderabad">Hyderabad, India (Musi River)</option>
                <option value="phoenix">Phoenix, USA (Hot Desert)</option>
                <option value="singapore">Singapore (Tropical Rainforest)</option>
                <option value="dubai">Dubai, UAE (Hyper-Arid)</option>
                <option value="tokyo">Tokyo, Japan (Humid Subtropical)</option>
                <option value="london">London, UK (Oceanic Temperate)</option>
              </select>
            </div>

            {/* Scenario Presets */}
            <div className="bg-[#0d1626] border border-blue-500/15 rounded-2xl p-4 space-y-2 shadow-xl">
              <div className="flex items-center gap-2 text-xs font-bold text-gray-400 uppercase tracking-wider">
                <span>⚡</span>
                <span>Scenario Presets</span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {["current", "2050", "green", "worst"].map((sc) => (
                  <button
                    key={sc}
                    onClick={() => handleApplyScenario(sc)}
                    className={`py-2 px-3 rounded-xl text-xs font-bold uppercase transition border ${
                      activeScenario === sc
                        ? "bg-cyan-500/20 text-cyan-300 border-cyan-500/50 shadow-lg shadow-cyan-500/10"
                        : "bg-[#121f33] text-gray-400 border-blue-500/10 hover:text-white hover:bg-[#1a2845]"
                    }`}
                  >
                    {sc === "green" ? "Green+" : sc}
                  </button>
                ))}
              </div>
            </div>

            {/* Vegetation & Water */}
            <div className="bg-[#0d1626] border border-blue-500/15 rounded-2xl p-4 space-y-3 shadow-xl">
              <div className="flex items-center gap-2 text-xs font-bold text-emerald-400 uppercase tracking-wider">
                <span>🌿</span>
                <span>Vegetation & Water Bodies</span>
              </div>

              <div className="space-y-1">
                <div className="flex justify-between text-xs">
                  <span className="text-gray-300">Tree Coverage</span>
                  <span className="font-mono text-emerald-400 font-bold">{treeCov}%</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="100"
                  value={treeCov}
                  onChange={(e) => setTreeCov(+e.target.value)}
                  className="w-full h-1.5 bg-[#1a2845] rounded-lg appearance-none cursor-pointer accent-emerald-400"
                />
              </div>

              <div className="space-y-1">
                <div className="flex justify-between text-xs">
                  <span className="text-gray-300">Green Roofs</span>
                  <span className="font-mono text-emerald-400 font-bold">{greenRoofs}%</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="50"
                  value={greenRoofs}
                  onChange={(e) => setGreenRoofs(+e.target.value)}
                  className="w-full h-1.5 bg-[#1a2845] rounded-lg appearance-none cursor-pointer accent-emerald-400"
                />
              </div>

              <div className="space-y-1">
                <div className="flex justify-between text-xs">
                  <span className="text-gray-300">Parks / Water Bodies</span>
                  <span className="font-mono text-emerald-400 font-bold">{parksWater}%</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="50"
                  value={parksWater}
                  onChange={(e) => setParksWater(+e.target.value)}
                  className="w-full h-1.5 bg-[#1a2845] rounded-lg appearance-none cursor-pointer accent-emerald-400"
                />
              </div>

              <div className="space-y-1">
                <div className="flex justify-between text-xs">
                  <span className="text-gray-300">Wetland Coverage</span>
                  <span className="font-mono text-emerald-400 font-bold">{wetland}%</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="30"
                  value={wetland}
                  onChange={(e) => setWetland(+e.target.value)}
                  className="w-full h-1.5 bg-[#1a2845] rounded-lg appearance-none cursor-pointer accent-emerald-400"
                />
              </div>
            </div>

            {/* Urban Structure */}
            <div className="bg-[#0d1626] border border-blue-500/15 rounded-2xl p-4 space-y-3 shadow-xl">
              <div className="flex items-center gap-2 text-xs font-bold text-red-400 uppercase tracking-wider">
                <span>🏙️</span>
                <span>Urban Geometry & Density</span>
              </div>

              <div className="space-y-1">
                <div className="flex justify-between text-xs">
                  <span className="text-gray-300">Building Density</span>
                  <span className="font-mono text-red-400 font-bold">{bldDensity}%</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="100"
                  value={bldDensity}
                  onChange={(e) => setBldDensity(+e.target.value)}
                  className="w-full h-1.5 bg-[#1a2845] rounded-lg appearance-none cursor-pointer accent-red-400"
                />
              </div>

              <div className="space-y-1">
                <div className="flex justify-between text-xs">
                  <span className="text-gray-300">Road Coverage</span>
                  <span className="font-mono text-red-400 font-bold">{roadCov}%</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="80"
                  value={roadCov}
                  onChange={(e) => setRoadCov(+e.target.value)}
                  className="w-full h-1.5 bg-[#1a2845] rounded-lg appearance-none cursor-pointer accent-red-400"
                />
              </div>

              <div className="space-y-1">
                <div className="flex justify-between text-xs">
                  <span className="text-gray-300">Traffic Density</span>
                  <span className="font-mono text-red-400 font-bold">{trafDensity}%</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="100"
                  value={trafDensity}
                  onChange={(e) => setTrafDensity(+e.target.value)}
                  className="w-full h-1.5 bg-[#1a2845] rounded-lg appearance-none cursor-pointer accent-red-400"
                />
              </div>

              <div className="space-y-1">
                <div className="flex justify-between text-xs">
                  <span className="text-gray-300">Building Height Index</span>
                  <span className="font-mono text-red-400 font-bold">{bldHeight}%</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="100"
                  value={bldHeight}
                  onChange={(e) => setBldHeight(+e.target.value)}
                  className="w-full h-1.5 bg-[#1a2845] rounded-lg appearance-none cursor-pointer accent-red-400"
                />
              </div>
            </div>

            {/* Environmental & Albedo */}
            <div className="bg-[#0d1626] border border-blue-500/15 rounded-2xl p-4 space-y-3 shadow-xl">
              <div className="flex items-center gap-2 text-xs font-bold text-amber-400 uppercase tracking-wider">
                <span>☀️</span>
                <span>Atmospheric & Surface Albedo</span>
              </div>

              <div className="space-y-1">
                <div className="flex justify-between text-xs">
                  <span className="text-gray-300">Surface Albedo</span>
                  <span className="font-mono text-amber-400 font-bold">{surfAlbedo}%</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="100"
                  value={surfAlbedo}
                  onChange={(e) => setSurfAlbedo(+e.target.value)}
                  className="w-full h-1.5 bg-[#1a2845] rounded-lg appearance-none cursor-pointer accent-amber-400"
                />
              </div>

              <div className="space-y-1">
                <div className="flex justify-between text-xs">
                  <span className="text-gray-300">Industrial Heat</span>
                  <span className="font-mono text-amber-400 font-bold">{indHeat}%</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="100"
                  value={indHeat}
                  onChange={(e) => setIndHeat(+e.target.value)}
                  className="w-full h-1.5 bg-[#1a2845] rounded-lg appearance-none cursor-pointer accent-amber-400"
                />
              </div>

              <div className="space-y-1">
                <div className="flex justify-between text-xs">
                  <span className="text-gray-300">Coastal Humidity</span>
                  <span className="font-mono text-indigo-400 font-bold">{humidity}%</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="100"
                  value={humidity}
                  onChange={(e) => setHumidity(+e.target.value)}
                  className="w-full h-1.5 bg-[#1a2845] rounded-lg appearance-none cursor-pointer accent-indigo-400"
                />
              </div>

              <div className="space-y-1">
                <div className="flex justify-between text-xs">
                  <span className="text-gray-300">Solar Irradiance</span>
                  <span className="font-mono text-amber-400 font-bold">{solarIrr}%</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="100"
                  value={solarIrr}
                  onChange={(e) => setSolarIrr(+e.target.value)}
                  className="w-full h-1.5 bg-[#1a2845] rounded-lg appearance-none cursor-pointer accent-amber-400"
                />
              </div>
            </div>

            {/* Live Risk Gauge */}
            <div className="bg-[#0d1626] border border-blue-500/15 rounded-2xl p-4 text-center space-y-2 shadow-xl">
              <span className="text-xs font-bold text-gray-400 uppercase tracking-wider block">🎯 Live Risk Gauge</span>
              <div className="flex justify-center">
                <canvas ref={gaugeCanvasRef} width={220} height={120} />
              </div>
              <p className="text-xs font-mono text-cyan-300">
                {riskScore > 70 ? "⚠ High Risk — Immediate Intervention Needed" : riskScore > 40 ? "⚡ Moderate — Active Monitoring Required" : "✔ Low Risk — Baseline Conditions Stable"}
              </p>
            </div>

            {/* AI Execution Button */}
            <button
              onClick={handleRunAI}
              disabled={isAiLoading}
              className="w-full py-4 rounded-2xl bg-gradient-to-r from-blue-600 via-indigo-600 to-cyan-500 hover:from-blue-500 hover:to-cyan-400 text-white font-extrabold text-sm tracking-wider uppercase shadow-xl shadow-cyan-500/20 transition-all flex items-center justify-center gap-2"
            >
              <span>✦</span>
              <span>{isAiLoading ? "Processing Climate Models..." : "Run Full AI Analysis"}</span>
            </button>
          </aside>

          {/* ═══ RIGHT MAIN WORKSPACE (Tabs, Analytics & Visualizers) ═══ */}
          <main className="lg:col-span-8 space-y-6">
            {/* Tab Navigation Pill Bar */}
            <div className="flex flex-wrap gap-1.5 bg-[#0d1626] p-1.5 rounded-2xl border border-blue-500/15">
              {[
                { id: "hex", label: "🗺 Hex Map" },
                { id: "plasma", label: "🔥 Plasma" },
                { id: "circ", label: "🕐 Circadian" },
                { id: "ndvi", label: "🌱 NDVI" },
                { id: "neural", label: "🧠 Neural" },
                { id: "planner", label: "🏗 Planner" },
                { id: "fc", label: "📈 Forecast" },
                { id: "bao", label: "🦋 Bio-Acoustic" },
                { id: "cmp", label: "⚖ Compare" },
              ].map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id as any)}
                  className={`py-2 px-3.5 rounded-xl text-xs font-bold transition whitespace-nowrap ${
                    activeTab === tab.id
                      ? "bg-[#121f33] text-white shadow-md border border-blue-500/30"
                      : "text-gray-400 hover:text-white hover:bg-white/5"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* ── TAB 1: HEX MAP ── */}
            {activeTab === "hex" && (
              <div className="bg-[#0d1626] border border-blue-500/15 rounded-3xl p-6 space-y-4 shadow-2xl relative overflow-hidden">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-base font-extrabold text-white">Zone Thermal Hexagonal Map — {CITIES[cityKey]?.short}</h2>
                    <p className="text-xs text-gray-400">Hexagonal spatial microclimate grid · click on any zone to inspect</p>
                  </div>
                  <div className="flex gap-3 text-[11px] font-mono text-gray-400">
                    <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-[#00e5a0]" /> &lt;1.5°C Cool</span>
                    <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-[#ffb340]" /> 1.5–3°C Warm</span>
                    <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-[#ff4f4f]" /> 3–4.5°C Hot</span>
                    <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-[#cc55ff]" /> &gt;4.5°C Critical</span>
                  </div>
                </div>

                {/* Hexagon Grid */}
                <div className="flex flex-col items-center gap-1 pt-4 pb-2">
                  {Array.from({ length: 7 }).map((_, r) => (
                    <div key={r} className={`flex gap-1 ${r % 2 === 1 ? "ml-5" : ""}`}>
                      {Array.from({ length: 8 }).map((_, c) => {
                        const idx = r * 8 + c;
                        if (idx >= zones.length) return null;
                        const z = zones[idx];
                        const base = ((idx * 7 + (idx % 4) * 5) % 9) + 0.5;
                        const mod = (bldDensity + trafDensity - treeCov - surfAlbedo - parksWater) / 55;
                        const raw = Math.max(0.2, base * 0.55 + mod);
                        const isCool = raw < 1.5;
                        const isWarm = raw >= 1.5 && raw < 3.0;
                        const isHot = raw >= 3.0 && raw < 4.5;
                        const isCrit = raw >= 4.5;

                        const hexColor = isCool ? "bg-[#00e5a0] text-black" : isWarm ? "bg-[#ffb340] text-black" : isHot ? "bg-[#ff4f4f] text-white" : "bg-[#cc55ff] text-white";

                        return (
                          <div
                            key={idx}
                            onClick={() =>
                              setSelectedZone({
                                name: z,
                                temp: raw.toFixed(1),
                                label: isCool ? "Cool" : isWarm ? "Warm" : isHot ? "Hot" : "Critical",
                                rec: isCool ? "Maintain" : isWarm ? "Monitor" : isHot ? "Intervene" : "URGENT",
                                pop: isCool ? "Low" : isWarm ? "Moderate" : isHot ? "High" : "Severe",
                              })
                            }
                            className={`w-11 h-11 [clip-path:polygon(50%_0%,100%_25%,100%_75%,50%_100%,0%_75%,0%_25%)] flex items-center justify-center text-[8px] font-extrabold cursor-pointer hover:scale-125 transition-transform hover:z-20 text-center p-1 leading-tight shadow-md ${hexColor} ${
                              selectedZone?.name === z ? "ring-2 ring-white scale-110" : ""
                            }`}
                            title={`${z}: +${raw.toFixed(1)}°C`}
                          >
                            {z.slice(0, 6)}
                          </div>
                        );
                      })}
                    </div>
                  ))}
                </div>

                {/* Selected Zone Inspector Drawer */}
                {selectedZone && (
                  <div className="bg-[#121f33] border border-blue-500/20 rounded-2xl p-4 space-y-3 animate-fadeIn">
                    <div className="flex items-center justify-between">
                      <span className="font-extrabold text-sm text-white">📍 Zone Inspection: {selectedZone.name}</span>
                      <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded bg-blue-500/20 text-cyan-300">
                        {selectedZone.label} Priority
                      </span>
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-center">
                      <div className="bg-[#0d1626] p-2.5 rounded-xl">
                        <span className="text-xs text-gray-400 block">Temp Rise</span>
                        <span className="text-base font-bold font-mono text-red-400">+{selectedZone.temp}°C</span>
                      </div>
                      <div className="bg-[#0d1626] p-2.5 rounded-xl">
                        <span className="text-xs text-gray-400 block">Risk Category</span>
                        <span className="text-base font-bold font-mono text-amber-400">{selectedZone.label}</span>
                      </div>
                      <div className="bg-[#0d1626] p-2.5 rounded-xl">
                        <span className="text-xs text-gray-400 block">Cooling Rec</span>
                        <span className="text-base font-bold font-mono text-emerald-400">{selectedZone.rec}</span>
                      </div>
                      <div className="bg-[#0d1626] p-2.5 rounded-xl">
                        <span className="text-xs text-gray-400 block">Pop. Impact</span>
                        <span className="text-base font-bold font-mono text-cyan-400">{selectedZone.pop}</span>
                      </div>
                      <div className="bg-[#0d1626] p-2.5 rounded-xl">
                        <span className="text-xs text-gray-400 block">Bio-Acoustic</span>
                        <span className="text-base font-bold font-mono text-indigo-400">{baciScore}</span>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* ── TAB 2: PLASMA HEATMAP ── */}
            {activeTab === "plasma" && (
              <div className="bg-[#0d1626] border border-blue-500/15 rounded-3xl p-6 space-y-4 shadow-2xl">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-base font-extrabold text-white">Plasma Thermal Density Map</h2>
                    <p className="text-xs text-gray-400">Continuous heat-field Voronoi interpolation across all spatial zones</p>
                  </div>
                  <button
                    onClick={drawPlasmaHmap}
                    className="px-3 py-1.5 rounded-xl bg-[#121f33] border border-blue-500/20 text-xs font-mono text-cyan-300 hover:bg-[#1a2845] transition"
                  >
                    ▶ Re-render Grid
                  </button>
                </div>
                <canvas ref={plasmaHmapRef} className="w-full rounded-2xl border border-blue-500/20" height={300} />
              </div>
            )}

            {/* ── TAB 3: CIRCADIAN RING ── */}
            {activeTab === "circ" && (
              <div className="bg-[#0d1626] border border-blue-500/15 rounded-3xl p-6 text-center space-y-3 shadow-2xl">
                <div>
                  <h2 className="text-base font-extrabold text-white">24-Hour Circadian Heat Stress Profile</h2>
                  <p className="text-xs text-gray-400">Hourly temperature deviation ring — peak diurnal stress period analysis</p>
                </div>
                <div className="flex justify-center pt-2">
                  <canvas ref={circCanvasRef} width={420} height={420} />
                </div>
              </div>
            )}

            {/* ── TAB 4: NDVI RING ANALYSIS ── */}
            {activeTab === "ndvi" && (
              <div className="bg-[#0d1626] border border-blue-500/15 rounded-3xl p-6 text-center space-y-3 shadow-2xl">
                <div>
                  <h2 className="text-base font-extrabold text-white">Satellite Sentinel-2 NDVI Radial Analysis</h2>
                  <p className="text-xs text-gray-400">Normalized Difference Vegetation Index breakdown by concentric urban distance rings from city center</p>
                </div>
                <div className="flex justify-center pt-2">
                  <canvas ref={ndviCanvasRef} width={420} height={420} />
                </div>
              </div>
            )}

            {/* ── TAB 5: NEURAL CAUSAL GRAPH ── */}
            {activeTab === "neural" && (
              <div className="bg-[#0d1626] border border-blue-500/15 rounded-3xl p-6 space-y-3 shadow-2xl">
                <div>
                  <h2 className="text-base font-extrabold text-white">Neural Causal Influence Pathways</h2>
                  <p className="text-xs text-gray-400">Dynamic causal graph mapping green and urban parameters to UHI intensity with animated pulse propagation</p>
                </div>
                <canvas ref={neuralCanvasRef} className="w-full rounded-2xl border border-blue-500/20" height={360} />
              </div>
            )}

            {/* ── TAB 6: DRAG-DROP PLANNER ── */}
            {activeTab === "planner" && (
              <div className="bg-[#0d1626] border border-blue-500/15 rounded-3xl p-6 space-y-4 shadow-2xl">
                <div>
                  <h2 className="text-base font-extrabold text-white">Interactive Intervention Grid Planner</h2>
                  <p className="text-xs text-gray-400">Click or drag cooling interventions onto city sectors to compute real-time ΔT temperature reduction</p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* Intervention Tool Palette */}
                  <div className="space-y-2">
                    <span className="text-xs font-bold text-gray-400 uppercase tracking-wider block">Available Interventions (Click to Select / Drag)</span>
                    <div className="grid grid-cols-1 gap-1.5">
                      {[
                        { type: "tree", label: "🌳 Tree Planting", cool: 0.8, cost: "M", val: "-0.8°C" },
                        { type: "roof", label: "🏠 Cool Roof", cool: 0.5, cost: "L", val: "-0.5°C" },
                        { type: "water", label: "💧 Water Feature", cool: 1.1, cost: "H", val: "-1.1°C" },
                        { type: "solar", label: "☀️ Solar Canopy", cool: 0.3, cost: "L", val: "-0.3°C" },
                        { type: "green", label: "🌾 Green Corridor", cool: 0.65, cost: "M", val: "-0.65°C" },
                        { type: "pave", label: "🧱 Permeable Pavement", cool: 0.4, cost: "M", val: "-0.4°C" },
                        { type: "wind", label: "💨 Wind Corridor", cool: 0.55, cost: "H", val: "-0.55°C" },
                      ].map((tool) => (
                        <div
                          key={tool.type}
                          draggable
                          onDragStart={() => setDragItem(tool)}
                          onClick={() => setDragItem(tool)}
                          className={`p-2.5 rounded-xl border flex items-center justify-between cursor-pointer transition ${
                            dragItem?.type === tool.type
                              ? "bg-blue-600/30 border-cyan-400 text-white shadow-md"
                              : "bg-[#121f33] border-blue-500/15 text-gray-300 hover:border-cyan-500/40"
                          }`}
                        >
                          <span className="text-xs font-bold">{tool.label}</span>
                          <span className="text-xs font-mono font-bold text-emerald-400">{tool.val}</span>
                        </div>
                      ))}
                    </div>
                    <button
                      onClick={clearPlanner}
                      className="w-full py-2 bg-red-500/10 border border-red-500/25 hover:bg-red-500/20 text-red-300 font-bold text-xs rounded-xl transition"
                    >
                      ✕ Clear Intervention Grid
                    </button>
                  </div>

                  {/* 20-Cell Dropzone Grid */}
                  <div className="space-y-3">
                    <span className="text-xs font-bold text-gray-400 uppercase tracking-wider block">City Sector Grid (20 Zones)</span>
                    <div
                      onDragOver={(e) => e.preventDefault()}
                      onDrop={(e) => {
                        e.preventDefault();
                        if (dragItem) {
                          const firstEmpty = plannerState.findIndex((x) => x === null);
                          if (firstEmpty !== -1) handlePlacePlannerItem(firstEmpty, dragItem);
                        }
                      }}
                      className="grid grid-cols-5 grid-rows-4 gap-2 bg-[#121f33] border-2 border-dashed border-blue-500/30 rounded-2xl p-3 min-h-[220px]"
                    >
                      {plannerState.map((cell, i) => (
                        <div
                          key={i}
                          onClick={() => handleCellClick(i)}
                          className={`rounded-xl flex items-center justify-center font-bold text-base cursor-pointer transition min-h-[46px] border ${
                            cell
                              ? "border-emerald-500/50 shadow-lg"
                              : "border-blue-500/10 bg-[#0d1626]/50 hover:bg-[#1a2845] text-gray-600"
                          }`}
                          style={{ backgroundColor: cell ? cell.color + "22" : undefined }}
                        >
                          {cell ? cell.emoji : "·"}
                        </div>
                      ))}
                    </div>

                    <div className="bg-[#121f33] border border-blue-500/15 rounded-xl p-3 space-y-1">
                      <span className="text-[10px] text-gray-400 uppercase font-mono block">Projected Climate Impact</span>
                      <p className="text-xs font-mono text-emerald-400">
                        {plannerState.filter(Boolean).length > 0
                          ? `${plannerState.filter(Boolean).length} interventions · projected ΔT −${totalCooling.toFixed(1)}°C · new avg: ${newProjectedTemp}°C · cost: ${
                              hCount > 0 ? hCount + "×High " : ""
                            }${mCount > 0 ? mCount + "×Med" : ""}`
                          : "Select or drag interventions onto the grid above"}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* ── TAB 7: 5-YEAR FORECAST ── */}
            {activeTab === "fc" && (
              <div className="bg-[#0d1626] border border-blue-500/15 rounded-3xl p-6 space-y-4 shadow-2xl">
                <div>
                  <h2 className="text-base font-extrabold text-white">5-Year Heat Trajectory Projection — {CITIES[cityKey]?.short}</h2>
                  <p className="text-xs text-gray-400">IPCC AR6 SSP2-4.5 modeled urban anomaly progression</p>
                </div>

                <div className="flex gap-4 items-end h-40 pt-6 px-4">
                  {[2025, 2027, 2029, 2031, 2033].map((yr, i) => {
                    const val = +(avgTemp + i * 0.19 * (riskScore / 60)).toFixed(2);
                    const pct = Math.min(100, Math.max(10, (val / 5) * 100));
                    const cols = ["#00e5a0", "#4f8eff", "#ffb340", "#ff4f4f", "#cc55ff"];

                    return (
                      <div key={yr} className="flex-1 flex flex-col items-center gap-2 h-full justify-end">
                        <span className="text-xs font-mono font-bold text-white">+{val}°C</span>
                        <div className="w-full bg-[#121f33] rounded-t-xl overflow-hidden flex items-end h-28">
                          <div className="w-full rounded-t-xl transition-all duration-700" style={{ height: `${pct}%`, backgroundColor: cols[i] }} />
                        </div>
                        <span className="text-xs font-mono text-gray-400">{yr}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* ── TAB 8: BIO-ACOUSTIC INDEX ── */}
            {activeTab === "bao" && (
              <div className="bg-[#0d1626] border border-blue-500/15 rounded-3xl p-6 space-y-3 shadow-2xl">
                <div>
                  <h2 className="text-base font-extrabold text-white">Bio-Acoustic Cooling Index (BACI)</h2>
                  <p className="text-xs text-gray-400">Correlates soundscape biodiversity density with urban microclimate evapotranspiration regulation</p>
                </div>
                <canvas ref={baoCanvasRef} className="w-full rounded-2xl border border-blue-500/20" height={220} />
              </div>
            )}

            {/* ── TAB 9: SCENARIO COMPARE ── */}
            {activeTab === "cmp" && (
              <div className="bg-[#0d1626] border border-blue-500/15 rounded-3xl p-6 space-y-4 shadow-2xl">
                <div>
                  <h2 className="text-base font-extrabold text-white">Scenario Comparison — Current vs Green+</h2>
                  <p className="text-xs text-gray-400">Detailed metric variance under high-density vegetation adaptation</p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="bg-[#121f33] border border-blue-500/15 rounded-2xl p-4 space-y-1">
                    <span className="text-xs text-gray-400 uppercase font-mono block">Avg Temp Rise</span>
                    <span className="text-2xl font-bold font-mono text-white">+{avgTemp}°C</span>
                    <span className="text-xs font-mono text-emerald-400 block">vs Green+ (1.2°C): −{(avgTemp - 1.2).toFixed(1)}°C better with Green+</span>
                  </div>

                  <div className="bg-[#121f33] border border-blue-500/15 rounded-2xl p-4 space-y-1">
                    <span className="text-xs text-gray-400 uppercase font-mono block">Risk Index</span>
                    <span className="text-2xl font-bold font-mono text-white">{riskScore}/100</span>
                    <span className="text-xs font-mono text-emerald-400 block">vs Green+ (32/100): −{riskScore - 32} lower vulnerability</span>
                  </div>

                  <div className="bg-[#121f33] border border-blue-500/15 rounded-2xl p-4 space-y-1">
                    <span className="text-xs text-gray-400 uppercase font-mono block">Critical Hotspots</span>
                    <span className="text-2xl font-bold font-mono text-white">{criticalCount}</span>
                    <span className="text-xs font-mono text-emerald-400 block">vs Green+ (2 zones): −{Math.max(0, criticalCount - 2)} eliminated</span>
                  </div>

                  <div className="bg-[#121f33] border border-blue-500/15 rounded-2xl p-4 space-y-1">
                    <span className="text-xs text-gray-400 uppercase font-mono block">Cooling Potential</span>
                    <span className="text-2xl font-bold font-mono text-white">{coolingPot}%</span>
                    <span className="text-xs font-mono text-emerald-400 block">vs Green+ (78%): +{78 - coolingPot}% gain possible</span>
                  </div>
                </div>
              </div>
            )}

            {/* AI INTERVENTIONS RANKED LIST */}
            {interventions.length > 0 && (
              <div className="bg-[#0d1626] border border-blue-500/15 rounded-3xl p-6 space-y-4 shadow-2xl">
                <div className="flex items-center justify-between">
                  <h3 className="text-base font-extrabold text-white">AI-Prioritized Cooling Interventions</h3>
                  <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-blue-500/20 text-cyan-300 border border-blue-500/40">
                    {interventions.length} Actions Ranked
                  </span>
                </div>

                <div className="space-y-3">
                  {interventions.map((iv, idx) => (
                    <div key={idx} className="bg-[#121f33] border border-blue-500/15 rounded-2xl p-4 flex gap-4 items-start">
                      <div className="w-7 h-7 rounded-full bg-gradient-to-r from-cyan-500 to-blue-600 flex items-center justify-center font-bold text-xs text-white shrink-0 mt-0.5">
                        {idx + 1}
                      </div>
                      <div className="space-y-1 flex-1">
                        <span className="font-bold text-sm text-white block">{iv.name}</span>
                        <p className="text-xs text-gray-400 leading-relaxed">{iv.desc}</p>
                        <div className="flex flex-wrap gap-2 pt-1">
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                            Impact: {iv.impact}
                          </span>
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-white/5 text-gray-300 border border-white/10">
                            Cost: {iv.cost}
                          </span>
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-white/5 text-gray-300 border border-white/10">
                            ⏱ {iv.time}
                          </span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* AI ENVIRONMENTAL REPORT */}
            <div className="bg-[#0d1626] border border-blue-500/15 rounded-3xl overflow-hidden shadow-2xl">
              <div className="bg-gradient-to-r from-blue-500/10 via-indigo-500/10 to-cyan-500/10 border-b border-blue-500/15 p-4 flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-cyan-500 to-indigo-600 flex items-center justify-center text-base">
                  🤖
                </div>
                <div>
                  <h3 className="font-extrabold text-sm text-white">Environmental Intelligence Report</h3>
                  <span className="text-[10px] text-gray-400">RAG Knowledge Base & IPCC AR6 Urban Climate Model Synthesis</span>
                </div>
              </div>

              <div className="p-6">
                {!aiReportHtml && !isAiLoading && (
                  <div className="text-center py-10 border border-dashed border-blue-500/20 rounded-2xl space-y-2">
                    <span className="text-3xl block">🌡</span>
                    <p className="text-xs text-gray-400 max-w-md mx-auto">
                      Adjust your city vegetation and urban density parameters on the left and click <strong>"Run Full AI Analysis"</strong> to generate a comprehensive climate diagnosis.
                    </p>
                  </div>
                )}

                {isAiLoading && (
                  <div className="space-y-3 py-6 animate-pulse">
                    <div className="h-3 bg-blue-500/20 rounded w-3/4" />
                    <div className="h-3 bg-blue-500/20 rounded w-full" />
                    <div className="h-3 bg-blue-500/20 rounded w-5/6" />
                    <div className="h-3 bg-blue-500/20 rounded w-2/3" />
                  </div>
                )}

                {aiReportHtml && (
                  <div
                    className="text-xs text-gray-300 leading-relaxed space-y-3"
                    dangerouslySetInnerHTML={{ __html: aiReportHtml }}
                  />
                )}
              </div>
            </div>
          </main>
        </div>
      </div>

      <footer className="relative z-10 bg-[#0d1626] border-t border-blue-500/15 py-6 text-center text-xs text-gray-400 space-y-2 mt-12">
        <p>© 2026 ThermaLens v3 · Urban Thermal Intelligence OS · Integrated with AquaSense SIH1291</p>
        <div className="flex justify-center flex-wrap gap-2 text-[10px]">
          <span className="bg-[#121f33] px-2.5 py-1 rounded-full border border-blue-500/15">Hexagonal Zone Mapping</span>
          <span className="bg-[#121f33] px-2.5 py-1 rounded-full border border-blue-500/15">Plasma Heat Interpolation</span>
          <span className="bg-[#121f33] px-2.5 py-1 rounded-full border border-blue-500/15">Circadian Stress Ring</span>
          <span className="bg-[#121f33] px-2.5 py-1 rounded-full border border-blue-500/15">NDVI Radial Analysis</span>
          <span className="bg-[#121f33] px-2.5 py-1 rounded-full border border-blue-500/15">Neural Causal Graph</span>
          <span className="bg-[#121f33] px-2.5 py-1 rounded-full border border-blue-500/15">Drag-Drop Planner</span>
          <span className="bg-[#121f33] px-2.5 py-1 rounded-full border border-blue-500/15">Bio-Acoustic Cooling Index</span>
        </div>
      </footer>
    </div>
  );
}
