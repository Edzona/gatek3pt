import express from "express";
import mongoose from "mongoose";
import cors from "cors";
import dotenv from "dotenv";

import authRoutes from "./routes/auth.js";
import mapsRoutes from "./routes/maps.js";
import profileRoutes from "./routes/profile.js";
import reviewRoutes from "./routes/reviews.js";
import rankingRoutes from "./routes/rankings.js";
import userRoutes from "./routes/users.js";
import friendRoutes from "./routes/friends.js";
import feedRoutes from "./routes/feed.js";
import businessAuthRoutes from "./routes/businessAuth.js";
import businessRoutes from "./routes/business.js";
import productRoutes from "./routes/products.js";
import businessPostRoutes from "./routes/businessPosts.js";

import verifyToken from "./middleware/verifyToken.js";
// import storeRoutes from "./routes/store.js";

dotenv.config();

const app = express();

app.use(cors());
app.use(express.json());

// Dev status page at root
app.get("/", (req, res) => {
  res.send(`<!DOCTYPE html>
<html>
<head>
  <title>gatek3pt Backend Status</title>
  <style>
    body { font-family: system-ui, sans-serif; max-width: 900px; margin: 40px auto; padding: 20px; background: #0f0f23; color: #e0e0e0; }
    h1 { color: #6366f1; border-bottom: 2px solid #6366f1; padding-bottom: 10px; }
    .endpoint { display: flex; align-items: center; gap: 12px; padding: 12px; margin: 8px 0; background: #1a1a2e; border-radius: 8px; }
    .status { width: 12px; height: 12px; border-radius: 50%; }
    .checking { background: #fbbf24; animation: pulse 1s infinite; }
    .ok { background: #22c55e; }
    .error { background: #ef4444; }
    .method { font-family: monospace; color: #a78bfa; font-weight: bold; min-width: 60px; }
    .path { font-family: monospace; color: #e0e0e0; }
    .info { margin-left: auto; font-size: 0.9em; color: #888; }
    @keyframes pulse { 0%, 100% { opacity: 1; } 50% { opacity: 0.5; } }
    .summary { margin-top: 20px; padding: 15px; background: #1a1a2e; border-radius: 8px; }
    button { background: #6366f1; color: white; border: none; padding: 10px 20px; border-radius: 6px; cursor: pointer; font-size: 1em; }
    button:hover { background: #4f46e5; }
    .timestamp { color: #666; font-size: 0.85em; margin-top: 20px; }
  </style>
</head>
<body>
  <h1>gatek3pt Backend Status</h1>
  <p>Port 4000 - API Endpoint Health Check</p>
  <button onclick="checkAll()">Run Check</button>
  <div id="endpoints"></div>
  <div class="summary" id="summary"></div>
  <div class="timestamp" id="timestamp"></div>
  
  <script>
    const endpoints = [
      { method: 'GET', path: '/api/health', name: 'Health Check' },
      { method: 'POST', path: '/api/auth/register', name: 'Auth Register', body: { email: 'test@test.com', password: 'test123', name: 'Test' } },
      { method: 'POST', path: '/api/auth/login', name: 'Auth Login', body: { email: 'test@test.com', password: 'test123' } },
      { method: 'GET', path: '/api/maps/nearby?lat=35.6762&lng=139.6503', name: 'Maps Nearby' },
      { method: 'GET', path: '/api/maps/search?q=tokyo', name: 'Maps Search' },
      { method: 'GET', path: '/api/users', name: 'Users List' },
      { method: 'GET', path: '/api/rankings', name: 'Rankings Leaderboard' },
      { method: 'GET', path: '/api/feed', name: 'Feed' },
      { method: 'GET', path: '/api/friends', name: 'Friends', auth: true },
      { method: 'GET', path: '/api/reviews', name: 'Reviews (Admin)', auth: true },
    ];
    
    function createEndpointEl(ep) {
      const div = document.createElement('div');
      div.className = 'endpoint';
      div.id = 'ep-' + ep.path.replace(/[^a-z0-9]/gi, '');
      div.innerHTML = \`
        <div class="status checking"></div>
        <span class="method">\${ep.method}</span>
        <span class="path">\${ep.path}</span>
        <span style="color:#888;margin-left:10px;">\${ep.name}</span>
        <span class="info" id="info-\${ep.path.replace(/[^a-z0-9]/gi, '')}">checking...</span>
      \`;
      return div;
    }
    
    function renderEndpoints() {
      const container = document.getElementById('endpoints');
      container.innerHTML = '';
      endpoints.forEach(ep => container.appendChild(createEndpointEl(ep)));
    }
    
    async function checkEndpoint(ep) {
      const id = 'ep-' + ep.path.replace(/[^a-z0-9]/gi, '');
      const infoId = 'info-' + ep.path.replace(/[^a-z0-9]/gi, '');
      const el = document.getElementById(id);
      const statusDot = el.querySelector('.status');
      const info = document.getElementById(infoId);
      
      const start = Date.now();
      try {
        const opts = { method: ep.method };
        if (ep.body) {
          opts.headers = { 'Content-Type': 'application/json' };
          opts.body = JSON.stringify(ep.body);
        }
        const res = await fetch(ep.path, opts);
        const elapsed = Date.now() - start;
        
        statusDot.className = 'status ' + (res.status < 500 ? 'ok' : 'error');
        info.textContent = res.status + ' ' + res.statusText + ' (' + elapsed + 'ms)';
        return res.status < 500;
      } catch (err) {
        statusDot.className = 'status error';
        info.textContent = 'Failed: ' + err.message;
        return false;
      }
    }
    
    async function checkAll() {
      renderEndpoints();
      let passed = 0, failed = 0;
      
      for (const ep of endpoints) {
        const ok = await checkEndpoint(ep);
        if (ok) passed++; else failed++;
        await new Promise(r => setTimeout(r, 100));
      }
      
      document.getElementById('summary').innerHTML = \`
        <strong>Results:</strong> \${passed} OK, \${failed} issues<br>
        <small>Auth endpoints may show 400/401 without valid tokens - this is expected</small>
      \`;
      document.getElementById('timestamp').textContent = 'Last check: ' + new Date().toLocaleString();
    }
    
    renderEndpoints();
    checkAll();
  </script>
</body>
</html>`);
});

// Health check endpoint
app.get("/api/health", (req, res) => {
  res.json({
    status: "ok",
    service: "gatek3pt-backend",
    port: 4000,
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
  });
});

app.use("/api/reviews", reviewRoutes);
app.use("/api/rankings", rankingRoutes);
app.use("/uploads", express.static("uploads"));
app.use("/api/users", userRoutes);
app.use("/api/friends", friendRoutes);
app.use("/api/feed", feedRoutes);
app.use("/api/business", businessAuthRoutes);
app.use("/api/business", businessRoutes);
app.use("/api/products", productRoutes);
app.use("/api/business-posts", businessPostRoutes);

// ✅ Add profile route HERE, not in verifyToken.js
app.get("/api/profile", verifyToken, (req, res) => {
  res.json({ message: `Welcome user ${req.user.id}` });
});

app.use("/api/auth", authRoutes);
app.use("/api/maps", mapsRoutes);
app.use("/api/profile", profileRoutes);

mongoose
  .connect(process.env.MONGO_URI)
  .then(() => console.log("✅ MongoDB connected"))
  .catch((err) => console.error(err));

app.listen(4000, () => console.log("🚀 Server running on port 4000"));
