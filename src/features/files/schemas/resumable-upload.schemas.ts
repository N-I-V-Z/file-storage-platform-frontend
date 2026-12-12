import { z } from "zod";
import { fileContentTypeSchema } from "./files.schemas";

export const sessionSchema = z.strictObject({
  id: z.uuid(),
  fileId: z.uuid(),
  state: z.enum(["uploading", "processing", "ready", "failed", "cancelled"]),
  originalName: z.string().min(1).optional(),
  contentType: fileContentTypeSchema.optional(),
  sizeBytes: z.number().int().positive(),
  offsetBytes: z.number().int().nonnegative(),
  partSizeBytes: z.number().int().positive(),
  expiresAt: z.iso.datetime(),
  parts: z.array(
    z.strictObject({
      number: z.number().int().nonnegative(),
      sizeBytes: z.number().int().positive(),
      sha256: z.string().regex(/^[0-9a-f]{64}$/),
    }),
  ),
  failureCode: z.string().optional(),
  file: z
    .strictObject({
      id: z.uuid(),
      projectId: z.uuid(),
      folderId: z.uuid().nullable(),
      originalName: z.string(),
      contentType: fileContentTypeSchema,
      sizeBytes: z.number().int().positive(),
      sha256: z.string().regex(/^[0-9a-f]{64}$/),
      status: z.literal("ready"),
      createdAt: z.iso.datetime(),
    })
    .optional(),
});

export type UploadSession = z.infer<typeof sessionSchema>;
