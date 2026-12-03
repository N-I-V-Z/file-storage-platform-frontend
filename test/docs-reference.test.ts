import { describe, expect, it } from "vitest";
import { curlExample, docsTopics } from "../src/features/docs/reference";

describe("public API reference", () => {
  it("has unique topics and request instructions for every documented endpoint", () => {
    expect(new Set(docsTopics.map(({ slug }) => slug)).size).toBe(
      docsTopics.length,
    );
    const endpoints = docsTopics.flatMap((topic) => topic.endpoints);
    expect(endpoints.length).toBeGreaterThan(30);
    for (const endpoint of endpoints) {
      expect(endpoint.auth).toBeTruthy();
      expect(endpoint.input).toBeTruthy();
      expect(endpoint.result).toBeTruthy();
      expect(endpoint.errors).toBeTruthy();
      expect(curlExample(endpoint, "https://api.example.com/api/v1")).toContain(
        "https://api.example.com/api/v1",
      );
    }
  });

  it("shows API key authentication on the external upload example", () => {
    const upload = docsTopics
      .flatMap((topic) => topic.endpoints)
      .find(
        (endpoint) =>
          endpoint.method === "POST" && endpoint.path.endsWith("/files"),
      );
    expect(upload).toBeDefined();
    const example = curlExample(upload!, "https://api.example.com/api/v1");
    expect(example).toContain("Authorization: ApiKey <api-key>");
    expect(example).toContain("file=@./example.pdf");
  });
});
