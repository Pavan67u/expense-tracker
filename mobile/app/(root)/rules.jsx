import { useUser } from "@clerk/clerk-expo";
import { useRouter } from "expo-router";
import { useEffect, useState, useCallback } from "react";
import { View, Text, TextInput, TouchableOpacity, ScrollView, ActivityIndicator, Alert } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { getColors } from "@/constants/colors";
import { useTheme } from "@/context/ThemeContext";
import { createCreateStyles } from "@/assets/styles/create.styles";
import { API_URL, authenticatedFetch } from "@/constants/api";

export default function RulesManager() {
  const { user } = useUser();
  const router = useRouter();
  const { isDarkMode } = useTheme();
  const COLORS = getColors(isDarkMode);
  const styles = createCreateStyles(COLORS);
  const [rules, setRules] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // New rule form
  const [name, setName] = useState("");
  const [titleRegex, setTitleRegex] = useState("");
  const [minAmount, setMinAmount] = useState("");
  const [maxAmount, setMaxAmount] = useState("");
  const [category, setCategory] = useState("");
  const [addTags, setAddTags] = useState("");

  const fetchRules = useCallback(async () => {
    if (!user?.id) return;
    try {
      setLoading(true);
      const res = await authenticatedFetch(`${API_URL}/rules/${user.id}`);
      if (!res.ok) throw new Error("Failed to load rules");
      const data = await res.json();
      setRules(data || []);
    } catch (e) {
      console.error("Error loading rules:", e);
      Alert.alert("Error", "Could not load rules.");
    } finally {
      setLoading(false);
    }
  }, [user?.id]);

  useEffect(() => {
    fetchRules();
  }, [fetchRules]);

  const createRule = async () => {
    if (!user?.id) return;
    if (!name.trim()) {
      Alert.alert("Error", "Enter a rule name.");
      return;
    }
    try {
      setSaving(true);
      const condition_json = {
        title_regex: titleRegex.trim() || undefined,
        min_amount: minAmount ? parseFloat(minAmount) : undefined,
        max_amount: maxAmount ? parseFloat(maxAmount) : undefined,
        category: category.trim() || undefined,
      };
      const action_json = {
        add_tags: addTags.trim() ? addTags.split(',').map(t => t.trim()).filter(Boolean) : [],
        // split optional: can be added later via edit
      };
      const res = await authenticatedFetch(`${API_URL}/rules`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: name.trim(), condition_json, action_json, enabled: true }),
      });
      if (!res.ok) throw new Error('Failed to create rule');
      setName(""); setTitleRegex(""); setMinAmount(""); setMaxAmount(""); setCategory(""); setAddTags("");
      await fetchRules();
      Alert.alert('Success', 'Rule created');
    } catch (e) {
      console.error('Create rule error:', e);
      Alert.alert('Error', 'Could not create rule');
    } finally {
      setSaving(false);
    }
  };

  const toggleEnabled = async (rule) => {
    try {
      const res = await authenticatedFetch(`${API_URL}/rules/${rule.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ enabled: !rule.enabled }),
      });
      if (!res.ok) throw new Error('Failed to update rule');
      await fetchRules();
    } catch (e) {
      console.error('Toggle rule error:', e);
      Alert.alert('Error', 'Could not update rule');
    }
  };

  const deleteRule = async (rule) => {
    try {
      const res = await authenticatedFetch(`${API_URL}/rules/${rule.id}`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
      });
      if (!res.ok) throw new Error('Failed to delete rule');
      await fetchRules();
    } catch (e) {
      console.error('Delete rule error:', e);
      Alert.alert('Error', 'Could not delete rule');
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={24} color={COLORS.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Rules</Text>
        <View style={styles.saveButtonContainer} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false}>
        <View style={styles.sectionCard}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Create Rule</Text>
            <Text style={styles.sectionSub}>Match by title, amount, category</Text>
          </View>

          <View style={styles.inputContainer}>
            <Text style={styles.inputLabel}>Name</Text>
            <TextInput style={styles.input} value={name} onChangeText={setName} placeholder="Rule name" placeholderTextColor={COLORS.textLight} />
          </View>
          <View style={styles.inputContainer}>
            <Text style={styles.inputLabel}>Title Regex</Text>
            <TextInput style={styles.input} value={titleRegex} onChangeText={setTitleRegex} placeholder="e.g., (uber|ola)" placeholderTextColor={COLORS.textLight} />
          </View>
          <View style={styles.inputContainer}>
            <Text style={styles.inputLabel}>Min Amount</Text>
            <TextInput style={styles.input} value={minAmount} onChangeText={setMinAmount} keyboardType="decimal-pad" placeholder="e.g., 100" placeholderTextColor={COLORS.textLight} />
          </View>
          <View style={styles.inputContainer}>
            <Text style={styles.inputLabel}>Max Amount</Text>
            <TextInput style={styles.input} value={maxAmount} onChangeText={setMaxAmount} keyboardType="decimal-pad" placeholder="e.g., 2000" placeholderTextColor={COLORS.textLight} />
          </View>
          <View style={styles.inputContainer}>
            <Text style={styles.inputLabel}>Category</Text>
            <TextInput style={styles.input} value={category} onChangeText={setCategory} placeholder="Optional"
              placeholderTextColor={COLORS.textLight} />
          </View>
          <View style={styles.inputContainer}>
            <Text style={styles.inputLabel}>Add Tags (comma separated)</Text>
            <TextInput style={styles.input} value={addTags} onChangeText={setAddTags} placeholder="e.g., commute, ride"
              placeholderTextColor={COLORS.textLight} />
          </View>
          <TouchableOpacity style={styles.saveButtonContainer} onPress={createRule} disabled={saving}>
            {saving ? (
              <ActivityIndicator size="small" color={COLORS.primary} />
            ) : (
              <>
                <Ionicons name="add-circle" size={20} color={COLORS.primary} />
                <Text style={styles.saveButton}>Add Rule</Text>
              </>
            )}
          </TouchableOpacity>
        </View>

        <View style={styles.sectionCard}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>My Rules</Text>
            <Text style={styles.sectionSub}>Enable, disable or delete</Text>
          </View>
          {loading ? (
            <ActivityIndicator size="large" color={COLORS.primary} />
          ) : (
            rules.map((r) => (
              <View key={r.id} style={{ padding: 12, borderRadius: 12, backgroundColor: COLORS.card, marginBottom: 10, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                <View style={{ flex: 1 }}>
                  <Text style={{ color: COLORS.text, fontWeight: '600' }}>{r.name}</Text>
                  <Text style={{ color: COLORS.textSecondary, marginTop: 4 }}>{r.enabled ? 'Enabled' : 'Disabled'}</Text>
                </View>
                <View style={{ flexDirection: 'row', gap: 12 }}>
                  <TouchableOpacity onPress={() => toggleEnabled(r)} style={{ paddingHorizontal: 12, paddingVertical: 8, borderRadius: 8, backgroundColor: r.enabled ? COLORS.income : COLORS.expense }}>
                    <Text style={{ color: COLORS.white }}>{r.enabled ? 'Disable' : 'Enable'}</Text>
                  </TouchableOpacity>
                  <TouchableOpacity onPress={() => deleteRule(r)} style={{ paddingHorizontal: 12, paddingVertical: 8, borderRadius: 8, backgroundColor: COLORS.expense }}>
                    <Text style={{ color: COLORS.white }}>Delete</Text>
                  </TouchableOpacity>
                </View>
              </View>
            ))
          )}
        </View>
      </ScrollView>
    </View>
  );
}
