import { View, ActivityIndicator } from "react-native";
import { getColors } from "@/constants/colors";
import { useTheme } from "@/context/ThemeContext";

const PageLoader = () => {
  const { isDarkMode } = useTheme();
  const COLORS = getColors(isDarkMode);

  return (
    <View style={{
      flex: 1,
      justifyContent: "center",
      alignItems: "center",
      backgroundColor: COLORS.background,
    }}>
      <ActivityIndicator size="large" color={COLORS.primary} />
    </View>
  );
};

export default PageLoader;