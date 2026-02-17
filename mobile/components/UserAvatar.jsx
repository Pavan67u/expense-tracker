import { View, Text, TouchableOpacity, Image, StyleSheet } from 'react-native';
import { COLORS } from '@/constants/colors';

export function UserAvatar({ user, onPress, size = 40 }) {
    const getInitials = () => {
        if (user?.firstName && user?.lastName) {
            return `${user.firstName[0]}${user.lastName[0]}`.toUpperCase();
        }
        if (user?.firstName) {
            return user.firstName.substring(0, 2).toUpperCase();
        }
        if (user?.emailAddresses?.[0]?.emailAddress) {
            const email = user.emailAddresses[0].emailAddress;
            return email.substring(0, 2).toUpperCase();
        }
        return 'U';
    };

    const getAvatarColor = () => {
        // Generate a consistent color based on user email or id
        const str = user?.emailAddresses?.[0]?.emailAddress || user?.id || 'default';
        let hash = 0;
        for (let i = 0; i < str.length; i++) {
            hash = str.charCodeAt(i) + ((hash << 5) - hash);
        }
        const colors = [
            '#FF6B6B', '#4ECDC4', '#45B7D1', '#FFA07A',
            '#98D8C8', '#F7DC6F', '#BB8FCE', '#85C1E2'
        ];
        return colors[Math.abs(hash) % colors.length];
    };

    const avatarUrl = user?.imageUrl || user?.profileImageUrl;

    return (
        <TouchableOpacity
            onPress={onPress}
            style={[styles.container, { width: size, height: size }]}
            activeOpacity={0.7}
        >
            {avatarUrl ? (
                <Image
                    source={{ uri: avatarUrl }}
                    style={[styles.image, { width: size, height: size, borderRadius: size / 2 }]}
                />
            ) : (
                <View style={[
                    styles.initialsContainer,
                    {
                        width: size,
                        height: size,
                        borderRadius: size / 2,
                        backgroundColor: getAvatarColor()
                    }
                ]}>
                    <Text style={[styles.initials, { fontSize: size * 0.4 }]}>
                        {getInitials()}
                    </Text>
                </View>
            )}
        </TouchableOpacity>
    );
}

const styles = StyleSheet.create({
    container: {
        justifyContent: 'center',
        alignItems: 'center',
    },
    image: {
        resizeMode: 'cover',
    },
    initialsContainer: {
        justifyContent: 'center',
        alignItems: 'center',
    },
    initials: {
        color: COLORS.white,
        fontWeight: '700',
    },
});
