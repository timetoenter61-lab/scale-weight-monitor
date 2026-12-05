const { Redis } = require("@upstash/redis");

if (!process.env.UPSTASH_REDIS_REST_URL || !process.env.UPSTASH_REDIS_REST_TOKEN) {
  console.error("❌ Missing environment variables!");
  console.error("   UPSTASH_REDIS_REST_URL:", process.env.UPSTASH_REDIS_REST_URL ? "set" : "MISSING");
  console.error("   UPSTASH_REDIS_REST_TOKEN:", process.env.UPSTASH_REDIS_REST_TOKEN ? "set" : "MISSING");
}

const redis = new Redis({
  url: process.env.UPSTASH_REDIS_REST_URL,
  token: process.env.UPSTASH_REDIS_REST_TOKEN,
});

module.exports = async function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin", "*");

  try {
    const history = await redis.get("history");
    res.status(200).json(history ? JSON.parse(history) : []);
  } catch (error) {
    console.error("Error:", error);
    res.status(500).json({ error: "Failed to fetch history" });
  }
};
