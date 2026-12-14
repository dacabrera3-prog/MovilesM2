import { useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Link, type Href } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useSession } from '@/auth/SessionProvider';
import { registrarUsuario, type DatosRegistro } from '@/db/auth';
import { Colores } from '@/constants/colores';

const DATOS_VACIOS: DatosRegistro = {
  nombre: '',
  correo: '',
  password: '',
  confirmarPassword: '',
};

export default function RegisterScreen() {
  const db = useSQLiteContext();
  const { establecerSesion } = useSession();
  const [datos, setDatos] = useState(DATOS_VACIOS);
  const [mensaje, setMensaje] = useState('');
  const [cargando, setCargando] = useState(false);

  async function registrar() {
    if (cargando) return;
    setCargando(true);
    setMensaje('');
    try {
      const resultado = await registrarUsuario(db, datos);
      if (!resultado.ok) {
        setMensaje(resultado.mensaje);
        return;
      }
      await establecerSesion(resultado);
    } catch (error) {
      console.error('No se pudo registrar el usuario.', error);
      setMensaje('No se pudo crear la cuenta. Intenta de nuevo.');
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
        <ScrollView contentContainerStyle={styles.contenido}>
          <View style={styles.tarjeta}>
            <Text style={styles.titulo}>Crear cuenta</Text>
            <Text style={styles.descripcion}>Tus reportes quedarán asociados a tu usuario.</Text>

            {[
              ['nombre', 'Nombre', 'Tu nombre', 'words'],
              ['correo', 'Correo electrónico', 'tu@correo.com', 'none'],
              ['password', 'Contraseña', 'Mínimo 8 caracteres', 'none'],
              ['confirmarPassword', 'Confirmar contraseña', 'Repite tu contraseña', 'none'],
            ].map(([campo, etiqueta, placeholder, capitalizacion]) => (
              <View key={campo} style={styles.campo}>
                <Text style={styles.etiqueta}>{etiqueta}</Text>
                <TextInput
                  accessibilityLabel={etiqueta}
                  autoCapitalize={capitalizacion as 'none' | 'words'}
                  autoCorrect={false}
                  keyboardType={campo === 'correo' ? 'email-address' : 'default'}
                  secureTextEntry={campo === 'password' || campo === 'confirmarPassword'}
                  placeholder={placeholder}
                  placeholderTextColor={Colores.textoSuave}
                  value={datos[campo as keyof DatosRegistro]}
                  onChangeText={(valor) =>
                    setDatos((actual) => ({ ...actual, [campo]: valor }))
                  }
                  style={styles.input}
                />
              </View>
            ))}

            {mensaje ? (
              <Text style={styles.error} accessibilityRole="alert">
                {mensaje}
              </Text>
            ) : null}

            <Pressable
              accessibilityRole="button"
              disabled={cargando}
              onPress={() => void registrar()}
              style={[styles.boton, cargando && styles.botonDeshabilitado]}
            >
              {cargando ? (
                <ActivityIndicator color={Colores.tarjeta} />
              ) : (
                <Text style={styles.textoBoton}>Registrarme</Text>
              )}
            </Pressable>

            <Link href={"/login" as Href} asChild>
              <Pressable accessibilityRole="link" style={styles.enlace}>
                <Text style={styles.textoEnlace}>Ya tengo una cuenta</Text>
              </Pressable>
            </Link>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { backgroundColor: Colores.fondo, flex: 1 },
  contenedor: { flex: 1 },
  contenido: { flexGrow: 1, justifyContent: 'center', padding: 20 },
  tarjeta: {
    backgroundColor: Colores.tarjeta,
    borderColor: Colores.borde,
    borderRadius: 16,
    borderWidth: 1,
    gap: 10,
    padding: 18,
  },
  titulo: { color: Colores.texto, fontSize: 28, fontWeight: '700' },
  descripcion: { color: Colores.textoSuave, fontSize: 15, marginBottom: 4 },
  campo: { gap: 6 },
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
