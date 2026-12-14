import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useSession } from '@/auth/SessionProvider';
import { Colores } from '@/constants/colores';
import {
  PERFIL_VACIO,
  guardarPerfil,
  obtenerPerfil,
  validarPerfil,
  type Perfil,
} from '@/storage/perfil';

export default function PerfilScreen() {
  const { usuario, cerrarSesionActual } = useSession();
  const [cerrandoSesion, setCerrandoSesion] = useState(false);
  const [perfil, setPerfil] = useState<Perfil>(PERFIL_VACIO);
  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [mensaje, setMensaje] = useState('');
  const [esError, setEsError] = useState(false);

  useEffect(() => {
    let activo = true;

    async function cargarPerfil() {
      if (!usuario) return;
      try {
        const guardado = await obtenerPerfil(usuario.id);
        if (activo) {
          setPerfil({
            ...guardado,
            nombre: guardado.nombre || usuario.nombre,
            correo: guardado.correo || usuario.correo,
          });
        }
      } catch (error) {
        console.error('No se pudo cargar el perfil.', error);
        if (activo) {
          setEsError(true);
          setMensaje('No se pudo cargar el perfil.');
        }
      } finally {
        if (activo) setCargando(false);
      }
    }

    void cargarPerfil();
    return () => {
      activo = false;
    };
  }, [usuario]);

  async function guardar() {
    if (!usuario) return;
    const error = validarPerfil(perfil);
    if (error) {
      setEsError(true);
      setMensaje(error);
      return;
    }

    setGuardando(true);
    setMensaje('');
    try {
      await guardarPerfil(perfil, usuario.id);
      setEsError(false);
      setMensaje('Perfil guardado.');
    } catch (error) {
      console.error('No se pudo guardar el perfil.', error);
      setEsError(true);
      setMensaje('No se pudo guardar el perfil. Intenta de nuevo.');
    } finally {
      setGuardando(false);
    }
  }

  async function cerrarSesion() {
    if (cerrandoSesion) return;
    setCerrandoSesion(true);
    try {
      await cerrarSesionActual();
    } catch (error) {
      console.error('No se pudo cerrar la sesión.', error);
      setEsError(true);
      setMensaje('No se pudo cerrar la sesión.');
    } finally {
      setCerrandoSesion(false);
    }
  }

  if (cargando) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.cargando}>
          <ActivityIndicator size="large" color={Colores.primario} />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.contenido}>
        <Text style={styles.titulo}>Mi perfil</Text>
        <Text style={styles.descripcion}>
          Cuenta: {usuario?.correo ?? perfil.correo}
        </Text>

        <Text style={styles.etiqueta}>Nombre *</Text>
        <TextInput
          accessibilityLabel="Nombre"
          autoCapitalize="words"
          placeholder="Tu nombre"
          placeholderTextColor={Colores.textoSuave}
          value={perfil.nombre}
          onChangeText={(nombre) => setPerfil((actual) => ({ ...actual, nombre }))}
          style={styles.input}
          maxLength={100}
        />

        <Text style={styles.etiqueta}>Barrio</Text>
        <TextInput
          accessibilityLabel="Barrio"
          autoCapitalize="words"
          placeholder="Tu barrio"
          placeholderTextColor={Colores.textoSuave}
          value={perfil.barrio}
          onChangeText={(barrio) => setPerfil((actual) => ({ ...actual, barrio }))}
          style={styles.input}
          maxLength={80}
        />

        <Text style={styles.etiqueta}>Correo electrónico</Text>
        <TextInput
          accessibilityLabel="Correo electrónico"
          autoCapitalize="none"
          keyboardType="email-address"
          placeholder="tu@correo.com"
          placeholderTextColor={Colores.textoSuave}
          value={perfil.correo}
          onChangeText={(correo) => setPerfil((actual) => ({ ...actual, correo }))}
          style={styles.input}
          maxLength={254}
        />

        {mensaje ? (
          <Text style={esError ? styles.error : styles.exito} accessibilityRole="alert">
            {mensaje}
          </Text>
        ) : null}
        <Pressable
          accessibilityRole="button"
          disabled={guardando}
          onPress={() => void guardar()}
          style={({ pressed }) => [
            styles.boton,
            pressed && styles.botonPresionado,
            guardando && styles.botonDeshabilitado,
          ]}
        >
          {guardando ? (
            <ActivityIndicator color={Colores.tarjeta} />
          ) : (
            <Text style={styles.textoBoton}>Guardar perfil</Text>
          )}
        </Pressable>

        <Pressable
          accessibilityRole="button"
          disabled={cerrandoSesion}
          onPress={() => void cerrarSesion()}
          style={[styles.botonCierre, cerrandoSesion && styles.botonDeshabilitado]}
        >
          <Text style={styles.textoBotonCierre}>
            {cerrandoSesion ? 'Cerrando sesión...' : 'Cerrar sesión'}
          </Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { backgroundColor: Colores.fondo, flex: 1 },
  cargando: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  contenido: { flex: 1, gap: 12, padding: 20 },
  titulo: { color: Colores.texto, fontSize: 26, fontWeight: '700' },
  descripcion: { color: Colores.textoSuave, fontSize: 15, marginBottom: 8 },
  etiqueta: { color: Colores.texto, fontSize: 14, fontWeight: '600', marginTop: 4 },
  input: {
    backgroundColor: Colores.tarjeta,
    borderColor: Colores.borde,
    borderRadius: 10,
    borderWidth: 1,
    color: Colores.texto,
    fontSize: 16,
    minHeight: 48,
    paddingHorizontal: 12,
  },
  error: { color: Colores.error, fontSize: 14 },
  exito: { color: Colores.exito, fontSize: 14 },
  boton: {
    alignItems: 'center',
    backgroundColor: Colores.primario,
    borderRadius: 10,
    justifyContent: 'center',
    minHeight: 50,
    marginTop: 8,
  },
  botonPresionado: { opacity: 0.8 },
  botonDeshabilitado: { opacity: 0.65 },
  textoBoton: { color: Colores.tarjeta, fontSize: 16, fontWeight: '700' },
  botonCierre: {
    alignItems: 'center',
    borderColor: Colores.error,
    borderRadius: 10,
    borderWidth: 1,
    justifyContent: 'center',
    minHeight: 50,
  },
  textoBotonCierre: { color: Colores.error, fontSize: 16, fontWeight: '700' },
});
