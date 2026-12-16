import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldPlaySound: false,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

export async function notificarReporteGuardado(
  titulo: string,
  pendientes: number
): Promise<boolean> {
  if (Platform.OS !== 'android' && Platform.OS !== 'ios') return false;

  const permisos = await Notifications.getPermissionsAsync();
  const respuesta =
    permisos.status === 'granted'
      ? permisos
      : await Notifications.requestPermissionsAsync();
  if (respuesta.status !== 'granted') return false;

  await Notifications.scheduleNotificationAsync({
    content: {
      title: 'Reporte guardado',
      body: `${titulo}. Tienes ${pendientes} reporte${pendientes === 1 ? '' : 's'} pendiente${pendientes === 1 ? '' : 's'}.`,
    },
    trigger: null,
  });
  return true;
}
