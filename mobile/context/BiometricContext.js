import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import { AppState } from 'react-native';
import * as LocalAuthentication from 'expo-local-authentication';
import AsyncStorage from '@react-native-async-storage/async-storage';

const BiometricContext = createContext();

const BIOMETRIC_ENABLED_KEY = '@biometric_enabled';

export function BiometricProvider({ children }) {
    const [isBiometricEnabled, setIsBiometricEnabledState] = useState(false);
    const [isLocked, setIsLockedState] = useState(false);
    const [isSupported, setIsSupported] = useState(false);

    // Refs for stable access in listeners without re-subscribing
    const isEnabledRef = useRef(false);
    const isLockedRef = useRef(false);
    const appState = useRef(AppState.currentState);
    const isAuthenticating = useRef(false);
    const lastAuthTime = useRef(0);

    // Helper setters to keep state and refs in sync
    const setIsLocked = (value) => {
        isLockedRef.current = value;
        setIsLockedState(value);
    };

    const setIsBiometricEnabled = (value) => {
        isEnabledRef.current = value;
        setIsBiometricEnabledState(value);
    };

    useEffect(() => {
        checkSupport();
        loadSettings();

        const subscription = AppState.addEventListener('change', nextAppState => {
            const now = Date.now();
            // 2-second cooldown to ignore state changes triggered by the auth prompt itself
            const inCooldown = now - lastAuthTime.current < 2000;

            // Only trigger if:
            // 1. Coming from background/inactive to active
            // 2. Not in cooldown period
            // 3. Biometrics are enabled
            // 4. Not already locked
            // 5. Not currently running an auth attempt
            if (
                appState.current.match(/inactive|background/) &&
                nextAppState === 'active' &&
                !inCooldown &&
                isEnabledRef.current &&
                !isLockedRef.current &&
                !isAuthenticating.current
            ) {
                console.log('Auto-locking app from background');
                setIsLocked(true);
                authenticate();
            }
            appState.current = nextAppState;
        });

        return () => {
            subscription.remove();
        };
    }, []);

    const checkSupport = async () => {
        const compatible = await LocalAuthentication.hasHardwareAsync();
        const enrolled = await LocalAuthentication.isEnrolledAsync();
        setIsSupported(compatible && enrolled);
    };

    const loadSettings = async () => {
        try {
            const stored = await AsyncStorage.getItem(BIOMETRIC_ENABLED_KEY);
            const enabled = stored === 'true';
            // Use internal setters to sync refs
            setIsBiometricEnabled(enabled);
            if (enabled) {
                setIsLocked(true);
            }
        } catch (error) {
            console.error('Failed to load biometric settings', error);
        }
    };

    const authenticate = async () => {
        if (isAuthenticating.current) return false;

        try {
            isAuthenticating.current = true;

            // If hardware not supported but feature enabled (e.g., simulator or hardware change),
            // we might want to bypass or fallback. For now, we'll bypass to avoid lockout.
            if (!isSupported && isEnabledRef.current) {
                isAuthenticating.current = false;
                lastAuthTime.current = Date.now();
                return true;
            }

            const result = await LocalAuthentication.authenticateAsync({
                promptMessage: 'Unlock Expense Tracker',
                fallbackLabel: 'Use Passcode',
            });

            isAuthenticating.current = false;
            lastAuthTime.current = Date.now();

            if (result.success) {
                setIsLocked(false);
                return true;
            }
            return false;
        } catch (error) {
            console.error('Authentication error', error);
            isAuthenticating.current = false;
            lastAuthTime.current = Date.now();
            return false;
        }
    };

    const toggleBiometric = async () => {
        if (!isBiometricEnabled) {
            // Enabling: Must authenticate first to confirm
            const success = await authenticate();
            if (success) {
                setIsBiometricEnabled(true);
                await AsyncStorage.setItem(BIOMETRIC_ENABLED_KEY, 'true');
                return true;
            }
            return false;
        } else {
            // Disabling
            const success = await authenticate();
            if (success) {
                setIsBiometricEnabled(false);
                setIsLocked(false);
                await AsyncStorage.setItem(BIOMETRIC_ENABLED_KEY, 'false');
                return true;
            }
            return false;
        }
    };

    const unlock = async () => {
        await authenticate();
    };

    return (
        <BiometricContext.Provider
            value={{
                isBiometricEnabled,
                isLocked,
                isSupported,
                toggleBiometric,
                unlock,
            }}
        >
            {children}
        </BiometricContext.Provider>
    );
}

export function useBiometrics() {
    const context = useContext(BiometricContext);
    if (!context) {
        throw new Error('useBiometrics must be used within BiometricProvider');
    }
    return context;
}
