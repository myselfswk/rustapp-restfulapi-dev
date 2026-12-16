import { invoke } from "@tauri-apps/api/core";
import type {
  ApiObject,
  ApiTelemetry,
  CollectionSummary,
  DeleteResponse,
  ObjectPayload,
} from "./types";

export const api = {
  listCollections: (simulateStatus?: number | null) =>
    invoke<ApiTelemetry<CollectionSummary[]>>("list_collections", {
      simulateStatus: simulateStatus ?? null,
    }),

  listObjects: (collection?: string | null, simulateStatus?: number | null) =>
    invoke<ApiTelemetry<ApiObject[]>>("list_objects", {
      collection: collection ?? null,
      simulateStatus: simulateStatus ?? null,
    }),

  getObject: (
    id: string,
    collection?: string | null,
    simulateStatus?: number | null
  ) =>
    invoke<ApiTelemetry<ApiObject>>("get_object", {
      collection: collection ?? null,
      id,
      simulateStatus: simulateStatus ?? null,
    }),

  createObject: (
    payload: ObjectPayload,
    collection?: string | null,
    simulateStatus?: number | null
  ) =>
    invoke<ApiTelemetry<ApiObject>>("create_object", {
      collection: collection ?? null,
      payload,
      simulateStatus: simulateStatus ?? null,
    }),

  updateObject: (
    id: string,
    payload: ObjectPayload,
    collection?: string | null,
    simulateStatus?: number | null
  ) =>
    invoke<ApiTelemetry<ApiObject>>("update_object", {
      collection: collection ?? null,
      id,
      payload,
      simulateStatus: simulateStatus ?? null,
    }),

  patchObject: (
    id: string,
    payload: ObjectPayload,
    collection?: string | null,
    simulateStatus?: number | null
  ) =>
    invoke<ApiTelemetry<ApiObject>>("patch_object", {
      collection: collection ?? null,
      id,
      payload,
      simulateStatus: simulateStatus ?? null,
    }),

  deleteObject: (
    id: string,
    collection?: string | null,
    simulateStatus?: number | null
  ) =>
    invoke<ApiTelemetry<DeleteResponse>>("delete_object", {
      collection: collection ?? null,
      id,
      simulateStatus: simulateStatus ?? null,
    }),

  getApiKeyMasked: () => invoke<string>("get_api_key_masked"),

  setApiKey: (apiKey: string) => invoke<string>("set_api_key", { apiKey }),
};
