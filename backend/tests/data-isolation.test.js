import assert from "node:assert/strict";
import { after, beforeEach, describe, it } from "node:test";
import express from "express";

import pool from "../db.js";
import transactionRoutes from "../routes/transactions.js";
import budgetRoutes from "../routes/budgets.js";
import debtRoutes from "../routes/debts.js";
import savingsRoutes from "../routes/savings.js";
import billRoutes from "../routes/bills.js";
import preferencesRoutes from "../routes/preferences.js";
import rulesRoutes from "../routes/rules.js";

const originalPoolQuery = pool.query;

function buildApp() {
  const app = express();
  app.use(express.json());

  // Test-only auth injector; route-level helpers enforce ownership.
  app.use((req, _res, next) => {
    const userId = req.headers["x-auth-user"];
    if (userId) {
      req.auth = { userId: String(userId) };
    }
    next();
  });

  app.use("/api/transactions", transactionRoutes);
  app.use("/api/budgets", budgetRoutes);
  app.use("/api/debts", debtRoutes);
  app.use("/api/savings", savingsRoutes);
  app.use("/api/bills", billRoutes);
  app.use("/api/preferences", preferencesRoutes);
  app.use("/api/rules", rulesRoutes);

  return app;
}

async function send(app, method, path, { authUser, body } = {}) {
  const server = app.listen(0);

  try {
    const address = server.address();
    const url = `http://127.0.0.1:${address.port}${path}`;
    const headers = {};

    if (authUser) {
      headers["x-auth-user"] = authUser;
    }

    if (body !== undefined) {
      headers["content-type"] = "application/json";
    }

    const response = await fetch(url, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });

    const text = await response.text();
    let parsed = null;

    if (text) {
      try {
        parsed = JSON.parse(text);
      } catch {
        parsed = text;
      }
    }

    return { status: response.status, body: parsed };
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
}

describe("Data Isolation Enforcement", () => {
  let queryCalls = [];

  beforeEach(() => {
    queryCalls = [];
    pool.query = async (sql, params = []) => {
      const queryText = String(sql);
      queryCalls.push({ queryText, params });

      if (queryText.includes("SELECT * FROM rules")) {
        return {
          rowCount: 1,
          rows: [
            {
              id: 1,
              user_id: params[0],
              enabled: true,
              condition_json: {},
              action_json: {},
            },
          ],
        };
      }

      if (queryText.includes("SELECT * FROM user_preferences")) {
        return {
          rowCount: 1,
          rows: [{ user_id: params[0], theme: "dark", currency: "INR" }],
        };
      }

      if (queryText.trim().toUpperCase().startsWith("DELETE")) {
        return { rowCount: 1, rows: [] };
      }

      return {
        rowCount: 1,
        rows: [{ id: 1, user_id: params[0] ?? "user-a" }],
      };
    };
  });

  after(() => {
    pool.query = originalPoolQuery;
  });

  it("returns 401 for write requests when auth is missing", async () => {
    pool.query = async () => {
      throw new Error("Database should not be called for unauthorized request");
    };

    const app = buildApp();
    const res = await send(app, "POST", "/api/transactions", {
      body: { title: "Lunch", amount: 20, category: "Food", type: "expense" },
    });

    assert.equal(res.status, 401);
  });

  it("returns 403 when client user_id mismatches authenticated user", async () => {
    const app = buildApp();

    const res = await send(app, "POST", "/api/budgets", {
      authUser: "user-a",
      body: { user_id: "user-b", category: "Food", amount: 1000, period: "monthly" },
    });

    assert.equal(res.status, 403);
    assert.equal(queryCalls.length, 0);
  });

  it("creates transaction without user_id using authenticated user", async () => {
    const app = buildApp();

    const res = await send(app, "POST", "/api/transactions", {
      authUser: "user-a",
      body: {
        title: "Lunch",
        amount: 20,
        category: "Food",
        type: "expense",
      },
    });

    assert.equal(res.status, 200);
    assert.equal(queryCalls.length, 1);
    assert.equal(queryCalls[0].params[0], "user-a");
  });

  it("updates budget without user_id using authenticated user filter", async () => {
    const app = buildApp();

    const res = await send(app, "PUT", "/api/budgets/7", {
      authUser: "user-a",
      body: { amount: 1500, period: "monthly" },
    });

    assert.equal(res.status, 200);
    assert.equal(queryCalls.length, 1);
    assert.equal(queryCalls[0].params[3], "user-a");
  });

  it("settles debt with authenticated user ownership filter", async () => {
    const app = buildApp();

    const res = await send(app, "PATCH", "/api/debts/5/settle", {
      authUser: "user-a",
      body: {},
    });

    assert.equal(res.status, 200);
    assert.equal(queryCalls.length, 1);
    assert.equal(queryCalls[0].params[1], "user-a");
  });

  it("adds to savings goal without user_id using authenticated user", async () => {
    const app = buildApp();

    const res = await send(app, "PATCH", "/api/savings/3/add", {
      authUser: "user-a",
      body: { amount: 75 },
    });

    assert.equal(res.status, 200);
    assert.equal(queryCalls.length, 1);
    assert.equal(queryCalls[0].params[2], "user-a");
  });

  it("marks bill as paid with authenticated user filter", async () => {
    const app = buildApp();

    const res = await send(app, "PATCH", "/api/bills/9/pay", {
      authUser: "user-a",
      body: {},
    });

    assert.equal(res.status, 200);
    assert.equal(queryCalls.length, 1);
    assert.equal(queryCalls[0].params[1], "user-a");
  });

  it("applies rules without user_id body using authenticated user", async () => {
    const app = buildApp();

    const res = await send(app, "POST", "/api/rules/apply", {
      authUser: "user-a",
      body: { title: "Uber", amount: 300, category: "Transportation", notes: "Airport" },
    });

    assert.equal(res.status, 200);
    assert.deepEqual(res.body, { tags: [], splits: [] });
    assert.equal(queryCalls.length, 1);
    assert.equal(queryCalls[0].params[0], "user-a");
  });

  it("returns 403 for cross-user preferences read", async () => {
    pool.query = async () => {
      throw new Error("Database should not be called for forbidden read");
    };

    const app = buildApp();
    const res = await send(app, "GET", "/api/preferences/user-b", {
      authUser: "user-a",
    });

    assert.equal(res.status, 403);
  });
});
