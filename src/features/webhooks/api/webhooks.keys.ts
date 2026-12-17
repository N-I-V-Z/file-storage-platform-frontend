export const webhookKeys = {
  endpoint: (userId: string, projectId: string) =>
    ["webhook", userId, projectId] as const,
  deliveries: (userId: string, projectId: string) =>
    ["webhook-deliveries", userId, projectId] as const,
};
