import { useQuery } from "@tanstack/react-query";
import { getWebhook, listWebhookDeliveries } from "../api/webhooks.api";
import { webhookKeys } from "../api/webhooks.keys";

export function useWebhook(userId: string, projectId: string) {
  return useQuery({
    queryKey: webhookKeys.endpoint(userId, projectId),
    queryFn: () => getWebhook(projectId),
  });
}

export function useWebhookDeliveries(userId: string, projectId: string) {
  return useQuery({
    queryKey: webhookKeys.deliveries(userId, projectId),
    queryFn: () => listWebhookDeliveries(projectId),
  });
}
