import { describe, it, expect, afterEach } from "vitest";
import { getDatabaseUrl, getSql, getPool } from "../neon";

describe("Neon PostgreSQL Module", () => {
  const originalUrl = process.env.DATABASE_URL;

  afterEach(() => {
    if (originalUrl === undefined) {
      delete process.env.DATABASE_URL;
    } else {
      process.env.DATABASE_URL = originalUrl;
    }
  });

  it("returns null when DATABASE_URL is not configured", () => {
    delete process.env.DATABASE_URL;
    expect(getDatabaseUrl()).toBeNull();
    expect(getSql()).toBeNull();
    expect(getPool()).toBeNull();
  });

  it("initializes Neon sql and pool clients when DATABASE_URL is set", () => {
    process.env.DATABASE_URL = "postgresql://user:pass@ep-example.us-east-2.aws.neon.tech/neondb?sslmode=require";
    expect(getDatabaseUrl()).toContain("neon.tech");
    expect(getSql()).not.toBeNull();
    expect(getPool()).not.toBeNull();
  });
});
