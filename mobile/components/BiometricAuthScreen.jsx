import { View, Text, TouchableOpacity, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useBiometrics } from "@/context/BiometricContext";
import { getColors } from "@/constants/colors";
import { useTheme } from "@/context/ThemeContext";

export default function BiometricAuthScreen() {
    const { unlock } = useBiometrics();
    const { isDarkMode } = useTheme();
    const COLORS = getColors(isDarkMode);

    return (
        <View style={[styles.container, { backgroundColor: COLORS.background }]}>
            <View style={styles.iconContainer}>
                <Ionicons name="finger-print" size={80} color={COLORS.primary} />
            </View>
            <Text style={[styles.title, { color: COLORS.text }]}>App Locked</Text>
            <Text style={[styles.subtitle, { color: COLORS.textSecondary }]}>
                Please authenticate to continue
            </Text>

            <TouchableOpacity
                style={[styles.button, { backgroundColor: COLORS.primary }]}
                onPress={unlock}
            >
                <Text style={styles.buttonText}>Unlock</Text>
            </TouchableOpacity>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        ...StyleSheet.absoluteFillObject, // Covers the whole screen
        justifyContent: "center",
        alignItems: "center",
        zIndex: 9999, // Ensure it's on top
        padding: 20,
    },
    iconContainer: {
        marginBottom: 24,
        padding: 20,
        borderRadius: 40,
        backgroundColor: 'rgba(39, 75, 241, 0.1)',
    },
    title: {
        fontSize: 24,
        fontWeight: "bold",
        marginBottom: 12,
    },
    subtitle: {
        fontSize: 16,
        marginBottom: 32,
        textAlign: "center",
    },
    button: {
        paddingVertical: 14,
        paddingHorizontal: 32,
        borderRadius: 12,
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
        elevation: 3,
    },
    buttonText: {
        color: "#FFFFFF",
        fontSize: 16,
        fontWeight: "600",
    },
});
