export interface ApiTelemetry<T> {
  data: T;
  status: number;
  elapsedMs: number;
  method: string;
  url: string;
}

export interface AppError {
  kind: "network" | "http" | "parse" | string;
  message: string;
  status?: number | null;
  url?: string | null;
}

export interface CollectionSummary {
  collectionName: string;
  objectCount?: number | null;
}

export interface ApiObject {
  id: string;
  name?: string | null;
  data?: Record<string, unknown> | null;
  createdAt?: string | null;
  updatedAt?: string | null;
}

export interface ObjectPayload {
  name?: string;
  data?: Record<string, unknown> | null;
}

export interface DeleteResponse {
  message?: string | null;
}
