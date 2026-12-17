import { z } from "zod";

export const webhookEventSchema = z.enum(["file.ready", "upload.failed"]);
export const createWebhookSchema = z.strictObject({
  url: z.url().startsWith("https://", "Webhook cần URL HTTPS."),
  events: z.array(webhookEventSchema).min(1, "Chọn ít nhất một sự kiện."),
});
export const webhookEndpointSchema = z.strictObject({
  id: z.uuid(),
  projectId: z.uuid(),
  url: z.string(),
  events: z.array(webhookEventSchema),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
});
export const issuedWebhookSchema = webhookEndpointSchema.extend({
  secret: z.string().startsWith("whsec_"),
});
export const webhookDeliverySchema = z.strictObject({
  id: z.uuid(),
  type: webhookEventSchema,
  fileId: z.uuid(),
  uploadSessionId: z.uuid().nullable(),
  occurredAt: z.iso.datetime(),
  status: z.enum(["PENDING", "LEASED", "DELIVERED", "DEAD", "CANCELLED"]),
  attempts: z.number().int(),
  lastHttpStatus: z.number().int().nullable(),
  deliveredAt: z.iso.datetime().nullable(),
});
export const webhookDeliveriesSchema = z.array(webhookDeliverySchema);
export type CreateWebhookValues = z.infer<typeof createWebhookSchema>;
export type IssuedWebhook = z.infer<typeof issuedWebhookSchema>;
