// react custom hook file

import { useCallback, useState, useRef } from "react";
import { Alert } from "react-native";
import { API_URL, authenticatedFetch } from "../constants/api";

const DEMO_TRANSACTIONS = [
  {
    id: "demo-1",
    title: "Salary",
    category: "Income",
    amount: 50000,
    type: "income",
    notes: "Monthly salary",
    transaction_date: "2026-02-01T00:00:00.000Z",
  },
  {
    id: "demo-2",
    title: "Groceries",
    category: "Food & Drinks",
    amount: 1800,
    type: "expense",
    notes: "Weekly shopping",
    transaction_date: "2026-02-05T00:00:00.000Z",
  },
  {
    id: "demo-3",
    title: "Internet Bill",
    category: "Bills",
    amount: 999,
    type: "expense",
    notes: "Home broadband",
    transaction_date: "2026-02-08T00:00:00.000Z",
  },
];

export const useTransactions = (userId) => {
  const getSummaryFromTransactions = (txns) => {
    const income = txns
      .filter((txn) => txn.type === "income")
      .reduce((sum, txn) => sum + Number(txn.amount || 0), 0);
    const expenses = txns
      .filter((txn) => txn.type !== "income")
      .reduce((sum, txn) => sum + Number(txn.amount || 0), 0);

    return {
      balance: income - expenses,
      income,
      expenses,
    };
  };

  const useOfflineMode = process.env.EXPO_PUBLIC_OFFLINE_MODE === "true";
  const [transactions, setTransactions] = useState([]);
  const [summary, setSummary] = useState({
    balance: 0,
    income: 0,
    expenses: 0,
  });
  const [isLoading, setIsLoading] = useState(true);

  // useCallback is used for performance reasons, it will memoize the function
  const fetchTransactions = useCallback(async () => {
    if (useOfflineMode) {
      setTransactions(DEMO_TRANSACTIONS);
      return;
    }

    try {
      const response = await authenticatedFetch(`${API_URL}/transactions/${userId}`);
      if (!response.ok) {
        throw new Error(`Failed to fetch transactions (${response.status})`);
      }
      const data = await response.json();
      setTransactions(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error("Error fetching transactions:", error);
      setTransactions(DEMO_TRANSACTIONS);
    }
  }, [userId, useOfflineMode]);

  const fetchSummary = useCallback(async () => {
    if (useOfflineMode) {
      setSummary(getSummaryFromTransactions(DEMO_TRANSACTIONS));
      return;
    }

    try {
      const response = await authenticatedFetch(`${API_URL}/transactions/summary/${userId}`);
      if (!response.ok) {
        throw new Error(`Failed to fetch summary (${response.status})`);
      }
      const data = await response.json();
      setSummary({
        balance: Number(data?.balance || 0),
        income: Number(data?.income || 0),
        expenses: Number(data?.expenses || 0),
      });
    } catch (error) {
      console.error("Error fetching summary:", error);
      setSummary(getSummaryFromTransactions(DEMO_TRANSACTIONS));
    }
  }, [userId, useOfflineMode]);

  const isFirstLoad = useRef(true);

  const loadData = useCallback(async () => {
    if (!userId) return;

    if (isFirstLoad.current) {
      setIsLoading(true);
    }

    try {
      // can be run in parallel
      await Promise.all([fetchTransactions(), fetchSummary()]);
    } catch (error) {
      console.error("Error loading data:", error);
    } finally {
      setIsLoading(false);
      isFirstLoad.current = false;
    }
  }, [fetchTransactions, fetchSummary, userId]);

  const deleteTransaction = async (id) => {
    if (useOfflineMode || String(id).startsWith("demo-")) {
      setTransactions((prev) => {
        const next = prev.filter((txn) => txn.id !== id);
        setSummary(getSummaryFromTransactions(next));
        return next;
      });
      Alert.alert("Success", "Transaction deleted in offline demo mode.");
      return;
    }

    try {
      const response = await authenticatedFetch(`${API_URL}/transactions/${id}`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
      });
      if (!response.ok) throw new Error("Failed to delete transaction");

      // Refresh data after deletion
      loadData();
      Alert.alert("Success", "Transaction deleted successfully");
    } catch (error) {
      console.error("Error deleting transaction:", error);
      Alert.alert("Error", error.message);
    }
  };

  return { transactions, summary, isLoading, loadData, deleteTransaction };
};
