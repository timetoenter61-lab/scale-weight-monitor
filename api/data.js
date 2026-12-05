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
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") {
    res.status(200).end();
    return;
  }

  if (req.method === "POST" || req.method === "GET") {
    try {
      // Extract weight from query params or POST body
      let weight, unit;

      if (req.method === "POST") {
        const { net, weight: w, value, gross, unit: u } = req.body;
        weight = net || w || value || gross;
        unit = u || "kg";
      } else {
        weight = req.query.net || req.query.weight || req.query.value || req.query.gross;
        unit = req.query.unit || "kg";
      }

      if (!weight) {
        return res.status(400).json({ error: "No weight parameter provided" });
      }

      const data = {
        weight: String(weight),
        unit: String(unit),
        timestamp: new Date().toISOString(),
        received_at: Date.now(),
      };

      // Store latest reading
      await redis.set("latest", JSON.stringify(data));

      // Store in history (keep last 100)
      let history = [];
      try {
        const h = await redis.get("history");
        history = h ? JSON.parse(h) : [];
      } catch (e) {
        history = [];
      }

      history.push(data);
      if (history.length > 100) history.shift();
      await redis.set("history", JSON.stringify(history));

      console.log("✅ Scale data received:", data);
      res.status(200).json({ success: true, received: data });
    } catch (error) {
      console.error("Error:", error);
      res.status(500).json({ error: "Failed to process data", details: error.message });
    }
  } else {
    res.status(405).json({ error: "Method not allowed" });
  }
};
