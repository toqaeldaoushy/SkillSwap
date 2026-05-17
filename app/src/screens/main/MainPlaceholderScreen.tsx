import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { GamifiedButton } from '../../components/GamifiedButton';
import { useAuthStore } from '../../store/authStore';
import { colors, spacing, typography } from '../../theme';

export const MainPlaceholderScreen: React.FC = () => {
  const clearAuth = useAuthStore((s) => s.clearAuth);

  return (
    <SafeAreaView style={styles.root}>
      <View style={styles.center}>
        <Text style={styles.title}>You're in!</Text>
        <Text style={styles.body}>Main tabs coming soon.</Text>
        <View style={{ height: spacing.lg }} />
        <GamifiedButton
          label="Log out"
          variant="secondary"
          onPress={() => clearAuth()}
        />
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: spacing.lg },
  title: { ...typography.hero, marginBottom: spacing.sm },
  body: { ...typography.bodyMuted },
});
