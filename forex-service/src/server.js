// import app from "./app.js";
// import "./jobs/scheduler.job.js"; // start cron job
// import "./services/autoUpdate.service.js";

// const PORT = process.env.PORT || 4002;
// app.listen(PORT, () => console.log(`Rate Service running on port ${PORT}`));

// import dotenv from "dotenv";
// dotenv.config({ path: "../.env.forex" });

import http from 'http';
import { Server } from 'socket.io';

import sequelize from "./config/config.js"; // notice the file name change
import app from "./app.js";

const PORT = process.env.PORT || 8083;

import { autoRateUpdateScheduler } from "./services/autoupdate.service.js";

// 🕒 Run the auto scheduler every 1 minute
setInterval(async () => {
  try {
    await autoRateUpdateScheduler();
  } catch (err) {
    console.error("Scheduler error:", err.message);
  }
}, 60 * 1000);

// --- Socket.IO Step Start ---
let io; // we will assign it after DB sync


// Sync DB and start server
// sequelize.sync({ alter: true })
//   .then(() => {
//     app.listen(PORT, () => {
//       console.log(`Forex Service running on port ${PORT}`);
//     });
//   })
//   .catch(err => {
//     console.error("Failed to connect to DB:", err);
//   });

sequelize.sync({ alter: true })
  .then(() => {
    // Create an HTTP server and attach Socket.IO
    const server = http.createServer(app);
    io = new Server(server, { cors: { origin: '*' } });

    // Listen for WebSocket clients
    io.on('connection', (socket) => {
      console.log('WebSocket client connected:', socket.id);
    });

    server.listen(PORT, () => {
      console.log(`Forex Service running on port ${PORT}`);
    });
  })
  .catch(err => {
    console.error('Failed to connect to DB:', err);
  });

// Export io for later use in your controllers/services
export { io };
