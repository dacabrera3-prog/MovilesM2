import * as Linking from 'expo-linking';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Colores } from '@/constants/colores';
import type { Reporte } from '@/db/reportes';
import type { MapaReportesProps } from './MapaReportes';

type Punto = {
  clave: string;
  titulo: string;
  latitud: number;
  longitud: number;
  icono: string;
  origen: string;
};

type ReporteConUbicacion = Reporte & { latitud: number; longitud: number };

function tieneUbicacion(reporte: Reporte): reporte is ReporteConUbicacion {
  return reporte.latitud != null && reporte.longitud != null;
}

export function MapaReportes({ reportes, comunidad }: MapaReportesProps) {
  const [errorEnlace, setErrorEnlace] = useState('');
  const puntos: Punto[] = [
    ...reportes.filter(tieneUbicacion).map((reporte) => ({
      clave: `mio-${reporte.id}`,
      titulo: reporte.titulo,
      latitud: reporte.latitud,
      longitud: reporte.longitud,
      icono: reporte.resuelto ? '🟢' : '🔴',
      origen: reporte.remoto_id != null ? 'Tuyo · ☁️ publicado' : 'Tuyo',
    })),
    ...comunidad.map((reporte) => ({
      clave: `nube-${reporte.id}`,
      titulo: reporte.titulo,
      latitud: reporte.latitud,
      longitud: reporte.longitud,
      icono: '🔵',
      origen: `Comunidad · ${reporte.barrio}`,
    })),
  ];

  async function abrir(punto: Punto) {
    const url = `https://www.openstreetmap.org/?mlat=${punto.latitud}&mlon=${punto.longitud}#map=17/${punto.latitud}/${punto.longitud}`;
    setErrorEnlace('');
    try {
      await Linking.openURL(url);
    } catch (error) {
      console.error('No se pudo abrir el punto en OpenStreetMap.', error);
      setErrorEnlace('No se pudo abrir el mapa. Intenta de nuevo.');
    }
  }

  return (
    <ScrollView
      style={styles.contenedor}
      contentContainerStyle={styles.lista}
      keyboardShouldPersistTaps="handled"
    >
      <View style={styles.aviso}>
        <Text style={styles.textoAviso}>
          🗺️ En el navegador puedes abrir cada punto en OpenStreetMap.
        </Text>
      </View>
      {errorEnlace ? <Text style={styles.error}>{errorEnlace}</Text> : null}
      {puntos.map((punto) => (
        <Pressable
          key={punto.clave}
          accessibilityRole="link"
          accessibilityLabel={`Ver ${punto.titulo} en el mapa`}
          onPress={() => void abrir(punto)}
          style={({ pressed }) => [styles.fila, pressed && styles.filaPresionada]}
        >
          <Text style={styles.icono}>{punto.icono}</Text>
          <View style={styles.detalles}>
            <Text style={styles.titulo}>{punto.titulo}</Text>
            <Text style={styles.detalle}>
              {punto.origen} · 📍 {punto.latitud.toFixed(5)}, {punto.longitud.toFixed(5)}
            </Text>
          </View>
          <Text style={styles.enlace}>Abrir ↗</Text>
        </Pressable>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  contenedor: { flex: 1, backgroundColor: Colores.fondo },
  lista: { padding: 16, gap: 10 },
  aviso: { backgroundColor: '#E0F7FB', borderRadius: 10, padding: 12 },
  textoAviso: { color: Colores.texto, fontSize: 13 },
  error: { color: Colores.error, fontSize: 14 },
  fila: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: Colores.tarjeta,
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: Colores.borde,
  },
  filaPresionada: { opacity: 0.75 },
  icono: { fontSize: 20 },
  detalles: { flex: 1 },
  titulo: { fontWeight: '600', color: Colores.texto },
  detalle: { fontSize: 12, color: Colores.textoSuave },
  enlace: { color: Colores.primario, fontWeight: '700' },
});
