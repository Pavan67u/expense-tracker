// server.js
import express from "express";
import dotenv from "dotenv";
import cors from "cors";
import transactionRoutes from "./routes/transactions.js";
import budgetRoutes from "./routes/budgets.js";
import debtRoutes from "./routes/debts.js";
import savingsRoutes from "./routes/savings.js";
import billRoutes from "./routes/bills.js";
import preferencesRoutes from "./routes/preferences.js";
import rulesRoutes from "./routes/rules.js";

dotenv.config();

const app = express();

// Middleware
app.use(cors()); // Allow cross-origin requests
app.use(express.json()); // Parse incoming JSON

// API Routes
app.use("/api/transactions", transactionRoutes);
app.use("/api/budgets", budgetRoutes);
app.use("/api/debts", debtRoutes);
app.use("/api/savings", savingsRoutes);
app.use("/api/bills", billRoutes);
app.use("/api/preferences", preferencesRoutes);
app.use("/api/rules", rulesRoutes);

// Root route
app.get("/", (req, res) => {
  res.send("🚀 Expense Tracker API is running...");
});

// Health check
app.get("/health", (req, res) => {
  res.json({ status: "ok", timestamp: new Date().toISOString() });
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error("❌ Error:", err.message);
  res.status(500).json({ message: "Server Error" });
});

const PORT = process.env.PORT || 5000;
const HOST = '0.0.0.0'; // Listen on all network interfaces

const server = app.listen(PORT, HOST, () => {
  console.log(`✅ Server running on http://${HOST}:${PORT}`);
  console.log(`📱 For mobile testing, use: http://YOUR_LOCAL_IP:${PORT}`);
});

// Keep the server running
server.on('error', (err) => {
  console.error('❌ Server error:', err);
});

process.on('uncaughtException', (err) => {
  console.error('❌ Uncaught exception:', err);
  process.exit(1);
});

process.on('unhandledRejection', (err) => {
  console.error('❌ Unhandled rejection:', err);
  process.exit(1);
});
