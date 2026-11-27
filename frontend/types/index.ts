export type Severity = "low" | "medium" | "high" | "critical";
export type IssueStatus = "pending" | "validated" | "in_progress" | "resolved" | "rejected";
export type IssueCategory = "flooding" | "waterlogging" | "water_quality" | "drainage" | "contamination";
export type TrustTier = "bronze" | "silver" | "gold" | "platinum";

export interface GeoPoint {
  lat: number;
  lng: number;
}

export interface WaterReport {
  id: string;
  title: string;
  description: string;
  category: IssueCategory;
  severity: Severity;
  status: IssueStatus;
  location: GeoPoint;
  address: string;
  ward: string;
  district: string;
  state: string;
  imageUrl: string;
  thumbnailUrl?: string;
  reporterId: string;
  reporterTrust: number;
  reporterTier: TrustTier;
  aiConfidence: number;         // 0-1 from CV model
  aiSeverityScore: number;      // 0-1 from CV model
  exifMatch: boolean;           // GPS matches reported location
  isFloodRisk: boolean;         // from predictive engine
  floodProbability?: number;    // 0-1
  upvotes: number;
  createdAt: string;
  updatedAt: string;
  resolvedAt?: string;
}

export interface PredictionZone {
  id: string;
  center: GeoPoint;
  radiusMeters: number;
  probability: number;          // 0-1
  elevationDelta: number;       // meters lower than surroundings
  triggeredBy: string[];        // report IDs that triggered this
  weatherFactor: number;        // precipitation mm/hr contribution
  expiresAt: string;
}

export interface RoadClosure {
  id: string;
  polyline: GeoPoint[];
  reason: "flooded" | "emergency_block";
  severity: Severity;
  reportIds: string[];
  createdAt: string;
}

export interface AdminStats {
  totalReports: number;
  pendingReports: number;
  resolvedReports: number;
  activeFloodZones: number;
  avgResolutionHours: number;
  reportsByCategory: Record<IssueCategory, number>;
  reportsBySeverity: Record<Severity, number>;
  reportsByWard: { ward: string; count: number }[];
}

export interface TrustEvent {
  id: string;
  userId: string;
  delta: number;
  reason: string;
  createdAt: string;
}

export interface User {
  id: string;
  name: string;
  email: string;
  avatar?: string;
  trustScore: number;
  trustTier: TrustTier;
  reportCount: number;
  validatedReports: number;
  joinedAt: string;
}
