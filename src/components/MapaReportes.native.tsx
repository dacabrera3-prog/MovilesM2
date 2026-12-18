import { StyleSheet, Text, View } from 'react-native';
import MapView, { Marker } from 'react-native-maps';

import { Colores } from '@/constants/colores';
import type { Reporte } from '@/db/reportes';
import type { MapaReportesProps } from './MapaReportes';

export const REGION_CUENCA = {
  latitude: -2.9001,
  longitude: -79.0059,
  latitudeDelta: 0.06,
  longitudeDelta: 0.06,
};

type ReporteConUbicacion = Reporte & { latitud: number; longitud: number };

function tieneUbicacion(reporte: Reporte): reporte is ReporteConUbicacion {
  return reporte.latitud != null && reporte.longitud != null;
}

export function MapaReportes({
  reportes,
  comunidad,
}: MapaReportesProps) {
  const reportesConUbicacion = reportes.filter(tieneUbicacion);

  return (
    <View style={styles.contenedor}>
      <MapView
        style={StyleSheet.absoluteFill}
        initialRegion={REGION_CUENCA}
        showsUserLocation
      >
        {reportesConUbicacion.map((reporte) => (
          <Marker
            key={`mio-${reporte.id}`}
            coordinate={{ latitude: reporte.latitud, longitude: reporte.longitud }}
            pinColor={reporte.resuelto ? 'green' : 'red'}
            title={reporte.titulo}
            description={`${reporte.barrio} · tuyo${
              reporte.remoto_id != null ? ' · ☁️ publicado' : ''
            }`}
          />
        ))}
        {comunidad.map((reporte) => (
          <Marker
            key={`nube-${reporte.id}`}
            coordinate={{ latitude: reporte.latitud, longitude: reporte.longitud }}
            pinColor="blue"
            title={reporte.titulo}
            description={`${reporte.barrio} · comunidad`}
          />
        ))}
      </MapView>

      <View style={styles.leyenda}>
        <Text style={styles.textoLeyenda}>🔴 Pendiente   🟢 Resuelto   🔵 Comunidad</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  contenedor: { flex: 1 },
  leyenda: {
    position: 'absolute',
    bottom: 16,
    alignSelf: 'center',
    backgroundColor: Colores.primario,
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  textoLeyenda: { color: '#FFFFFF', fontWeight: '600', fontSize: 13 },
});
