#!/usr/bin/env node

// This checks if Redis credentials are properly configured
const Redis = require("@upstash/redis").Redis;

console.log("🔍 Checking Redis Configuration\n");

const url = process.env.UPSTASH_REDIS_REST_URL;
const token = process.env.UPSTASH_REDIS_REST_TOKEN;

console.log("Environment Variables:");
console.log("  UPSTASH_REDIS_REST_URL:", url ? "✓ Set" : "✗ Missing");
console.log("  UPSTASH_REDIS_REST_TOKEN:", token ? "✓ Set (length: " + token.length + ")" : "✗ Missing");

if (!url || !token) {
  console.log("\n❌ Credentials not configured!");
  console.log("Add these to Vercel Settings > Environment Variables:");
  console.log("  - UPSTASH_REDIS_REST_URL");
  console.log("  - UPSTASH_REDIS_REST_TOKEN");
  process.exit(1);
}

console.log("\n✅ Credentials appear to be configured");
console.log("Testing Redis connection...\n");

const redis = new Redis({
  url: url,
  token: token,
});

(async () => {
  try {
    console.log("⏳ Attempting connection to Upstash Redis...");
    
    // Simple ping
    const result = await redis.ping();
    console.log("✅ Connection successful!");
    console.log("   Response:", result);
    
    // Try to get latest
    const latest = await redis.get("latest");
    console.log("\n✅ Retrieved latest data:");
    console.log("   Value:", latest || "(empty - no data yet)");
    
  } catch (error) {
    console.log("❌ Connection failed!");
    console.log("   Error:", error.message);
    if (error.message.includes("parse")) {
      console.log("\n   This suggests the credentials may not be valid.");
    }
  }
})();
