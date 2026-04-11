import { Modal, View, Text, TouchableOpacity, Animated, Dimensions } from 'react-native';
import { useEffect, useRef } from 'react';
import { Ionicons } from '@expo/vector-icons';
import { getColors } from '@/constants/colors';
import { useTheme } from '@/context/ThemeContext';
import { UserAvatar } from './UserAvatar';

const { height: SCREEN_HEIGHT } = Dimensions.get('window');

export function ProfileModal({ visible, onClose, user, children }) {
    const slideAnim = useRef(new Animated.Value(SCREEN_HEIGHT)).current;
    const { isDarkMode } = useTheme();
    const COLORS = getColors(isDarkMode);

    useEffect(() => {
        if (visible) {
            Animated.spring(slideAnim, {
                toValue: 0,
                useNativeDriver: true,
                tension: 65,
                friction: 11,
            }).start();
        } else {
            Animated.timing(slideAnim, {
                toValue: SCREEN_HEIGHT,
                duration: 250,
                useNativeDriver: true,
            }).start();
        }
    }, [visible, slideAnim]);

    console.log('ProfileModal visible:', visible);

    return (
        <Modal
            visible={visible}
            transparent
            animationType="fade"
            onRequestClose={onClose}
        >
            <View style={{ flex: 1, backgroundColor: 'rgba(0, 0, 0, 0.5)', justifyContent: 'flex-end' }}>
                <TouchableOpacity
                    style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }}
                    activeOpacity={1}
                    onPress={onClose}
                />
                <Animated.View
                    style={[
                        {
                            backgroundColor: COLORS.background,
                            borderTopLeftRadius: 24,
                            borderTopRightRadius: 24,
                            height: SCREEN_HEIGHT * 0.9,
                            shadowColor: '#000',
                            shadowOffset: { width: 0, height: -2 },
                            shadowOpacity: 0.1,
                            shadowRadius: 8,
                            elevation: 5,
                        },
                        { transform: [{ translateY: slideAnim }] }
                    ]}
                >
                    {/* Header */}
                    <View style={{
                        paddingTop: 8,
                        paddingBottom: 16,
                        borderBottomWidth: 1,
                        borderBottomColor: COLORS.border,
                    }}>
                        <View style={{
                            width: 40,
                            height: 4,
                            backgroundColor: COLORS.border,
                            borderRadius: 2,
                            alignSelf: 'center',
                            marginBottom: 16,
                        }} />
                        <View style={{
                            flexDirection: 'row',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            paddingHorizontal: 20,
                        }}>
                            <View style={{
                                flexDirection: 'row',
                                alignItems: 'center',
                                gap: 12,
                                flex: 1,
                            }}>
                                <UserAvatar user={user} size={60} />
                                <View style={{ flex: 1 }}>
                                    <Text style={{
                                        fontSize: 18,
                                        fontWeight: '700',
                                        color: COLORS.text,
                                        marginBottom: 2,
                                    }}>
                                        {user?.firstName || user?.emailAddresses?.[0]?.emailAddress?.split('@')[0] || 'User'}
                                    </Text>
                                    <Text style={{
                                        fontSize: 13,
                                        color: COLORS.textLight,
                                    }}>
                                        {user?.emailAddresses?.[0]?.emailAddress || ''}
                                    </Text>
                                </View>
                            </View>
                            <TouchableOpacity onPress={onClose} style={{ padding: 4 }}>
                                <Ionicons name="close" size={24} color={COLORS.text} />
                            </TouchableOpacity>
                        </View>
                    </View>

                    {/* Content */}
                    <View style={{ flex: 1 }}>
                        {children}
                    </View>
                </Animated.View>
            </View>
        </Modal>
    );
}
