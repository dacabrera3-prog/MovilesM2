import { SQLiteProvider } from 'expo-sqlite';
import { Stack } from 'expo-router';
import { ActivityIndicator, View } from 'react-native';

import { migrarBaseDeDatos } from '@/db/database';
import { SessionProvider, useSession } from '@/auth/SessionProvider';

export default function RootLayout() {
  return (
    <SQLiteProvider databaseName="ecoreporte.db" onInit={migrarBaseDeDatos}>
      <SessionProvider>
        <NavigationRoot />
      </SessionProvider>
    </SQLiteProvider>
  );
}

function NavigationRoot() {
  const { usuario, cargando } = useSession();

  if (cargando) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator size="large" />
      </View>
    );
  }

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Protected guard={!usuario}>
        <Stack.Screen name="login" />
        <Stack.Screen name="register" />
      </Stack.Protected>

      <Stack.Protected guard={Boolean(usuario)}>
        <Stack.Screen name="(app)" />
      </Stack.Protected>
    </Stack>
  );
}