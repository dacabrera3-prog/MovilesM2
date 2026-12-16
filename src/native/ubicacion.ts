import * as Location from 'expo-location';
import { Platform } from 'react-native';

export type UbicacionReporte = {
  latitud: number;
  longitud: number;
  barrio: string | null;
};

export type ResultadoUbicacion =
  | { ubicacion: UbicacionReporte; aviso?: string }
  | { error: string };

export async function obtenerUbicacion(): Promise<ResultadoUbicacion> {
  const permiso = await Location.requestForegroundPermissionsAsync();
  if (permiso.status !== 'granted') {
    return { error: 'Sin permiso de ubicación. El reporte se puede guardar sin GPS.' };
  }

  try {
    const posicion = await Location.getCurrentPositionAsync({
      accuracy: Location.Accuracy.Balanced,
    });
    const { latitude: latitud, longitude: longitud } = posicion.coords;

    if (Platform.OS === 'web') {
      return { ubicacion: { latitud, longitud, barrio: null } };
    }

    try {
      const direcciones = await Location.reverseGeocodeAsync({ latitude: latitud, longitude: longitud });
      const direccion = direcciones[0];
      const barrio = direccion?.district ?? direccion?.subregion ?? direccion?.city ?? null;
      return {
        ubicacion: { latitud, longitud, barrio },
        ...(!barrio ? { aviso: 'Se guardaron las coordenadas, pero no se encontró un barrio.' } : {}),
      };
    } catch (error) {
      console.error('No se pudo sugerir el barrio desde las coordenadas.', error);
      return {
        ubicacion: { latitud, longitud, barrio: null },
        aviso: 'Se guardaron las coordenadas, pero no se pudo sugerir el barrio.',
      };
    }
  } catch (error) {
    console.error('No se pudo obtener la ubicación del dispositivo.', error);
    return { error: 'No se pudo leer el GPS. Verifica que la ubicación esté activada.' };
  }
}
