import { useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Link, type Href } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useSession } from '@/auth/SessionProvider';
import { iniciarSesion } from '@/db/auth';
import { Colores } from '@/constants/colores';

export default function LoginScreen() {
  const db = useSQLiteContext();
  const { establecerSesion } = useSession();
  const [correo, setCorreo] = useState('');
  const [password, setPassword] = useState('');
  const [mensaje, setMensaje] = useState('');
  const [cargando, setCargando] = useState(false);

  async function iniciar() {
    if (cargando) return;
    setCargando(true);
    setMensaje('');
    try {
      const resultado = await iniciarSesion(db, correo, password);
      if (!resultado.ok) {
        setMensaje(resultado.mensaje);
        return;
      }
      await establecerSesion(resultado);
    } catch (error) {
      console.error('No se pudo iniciar sesión.', error);
      setMensaje('No se pudo iniciar sesión. Intenta de nuevo.');
    } finally {
      setCargando(false);
    }
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView
        style={styles.contenedor}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={styles.tarjeta}>
          <Text style={styles.titulo}>Iniciar sesión</Text>
          <Text style={styles.descripcion}>Accede a tus reportes de EcoReporte.</Text>

          <Text style={styles.etiqueta}>Correo electrónico</Text>
          <TextInput
            accessibilityLabel="Correo electrónico"
            autoCapitalize="none"
            autoCorrect={false}
            keyboardType="email-address"
            placeholder="tu@correo.com"
            placeholderTextColor={Colores.textoSuave}
            value={correo}
            onChangeText={setCorreo}
            style={styles.input}
          />

          <Text style={styles.etiqueta}>Contraseña</Text>
          <TextInput
            accessibilityLabel="Contraseña"
            secureTextEntry
            placeholder="Tu contraseña"
            placeholderTextColor={Colores.textoSuave}
            value={password}
            onChangeText={setPassword}
            style={styles.input}
            onSubmitEditing={() => void iniciar()}
          />

          {mensaje ? (
            <Text style={styles.error} accessibilityRole="alert">
              {mensaje}
            </Text>
          ) : null}

          <Pressable
            accessibilityRole="button"
            disabled={cargando}
            onPress={() => void iniciar()}
            style={[styles.boton, cargando && styles.botonDeshabilitado]}
          >
            {cargando ? (
              <ActivityIndicator color={Colores.tarjeta} />
            ) : (
              <Text style={styles.textoBoton}>Entrar</Text>
            )}
          </Pressable>

          <Link href={"/register" as Href} asChild>
            <Pressable accessibilityRole="link" style={styles.enlace}>
              <Text style={styles.textoEnlace}>Crear una cuenta</Text>
            </Pressable>
          </Link>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { backgroundColor: Colores.fondo, flex: 1 },
  contenedor: { flex: 1, justifyContent: 'center', padding: 20 },
  tarjeta: {
    backgroundColor: Colores.tarjeta,
    borderColor: Colores.borde,
    borderRadius: 16,
    borderWidth: 1,
    gap: 12,
    padding: 18,
  },
  titulo: { color: Colores.texto, fontSize: 28, fontWeight: '700' },
  descripcion: { color: Colores.textoSuave, fontSize: 15, marginBottom: 4 },
  etiqueta: { color: Colores.texto, fontSize: 14, fontWeight: '600' },
  input: {
    borderColor: Colores.borde,
    borderRadius: 10,
    borderWidth: 1,
    color: Colores.texto,
    fontSize: 16,
    minHeight: 48,
    paddingHorizontal: 12,
  },
  error: { color: Colores.error, fontSize: 14 },
  boton: {
    alignItems: 'center',
    backgroundColor: Colores.primario,
    borderRadius: 10,
    justifyContent: 'center',
    minHeight: 50,
  },
  botonDeshabilitado: { opacity: 0.65 },
  textoBoton: { color: Colores.tarjeta, fontSize: 16, fontWeight: '700' },
  enlace: { alignItems: 'center', minHeight: 40, justifyContent: 'center' },
  textoEnlace: { color: Colores.primario, fontWeight: '700' },
});
