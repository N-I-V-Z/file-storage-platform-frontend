import type { MetadataRoute } from "next";
import { readEnvironment } from "@/src/lib/env";
import { docsTopics } from "@/src/features/docs/reference";

export default function sitemap(): MetadataRoute.Sitemap {
  const appUrl = readEnvironment(process.env).appUrl;

  return ["/", "/docs", ...docsTopics.map(({ slug }) => `/docs/${slug}`)].map(
    (path) => ({
      url: new URL(path, appUrl).toString(),
    }),
  );
}
