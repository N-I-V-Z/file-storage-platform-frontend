import { ApiClient, apiClient } from "@/src/lib/http/api-client";
import {
  issuedWebhookSchema,
  webhookDeliveriesSchema,
  webhookEndpointSchema,
  type CreateWebhookValues,
} from "../schemas/webhooks.schemas";

function path(projectId: string) {
  return `/projects/${encodeURIComponent(projectId)}/webhooks`;
}

export function getWebhook(projectId: string, client: ApiClient = apiClient) {
  return client.request(path(projectId), webhookEndpointSchema.nullable());
}

export function listWebhookDeliveries(
  projectId: string,
  client: ApiClient = apiClient,
) {
  return client.request(
    `${path(projectId)}/deliveries`,
    webhookDeliveriesSchema,
  );
}

export function configureWebhook(
  projectId: string,
  values: CreateWebhookValues,
  client: ApiClient = apiClient,
) {
  return client.request(path(projectId), issuedWebhookSchema, {
    method: "POST",
    body: JSON.stringify(values),
  });
}

export function revokeWebhook(
  projectId: string,
  client: ApiClient = apiClient,
) {
  return client.requestNoContent(path(projectId), { method: "DELETE" });
}
