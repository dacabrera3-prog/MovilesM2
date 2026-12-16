import { Directory, File, Paths } from 'expo-file-system';
import * as ImagePicker from 'expo-image-picker';
import { Platform } from 'react-native';

export type ResultadoFoto = { uri: string } | { error: string } | null;

const OPCIONES_FOTO: ImagePicker.ImagePickerOptions = {
  mediaTypes: ['images'],
  allowsEditing: true,
  aspect: [4, 3],
  quality: 0.6,
};

export async function tomarFoto(): Promise<ResultadoFoto> {
  const permiso = await ImagePicker.requestCameraPermissionsAsync();
  if (!permiso.granted) {
    return { error: 'Sin permiso de cámara. Puedes activarlo en Ajustes.' };
  }

  const resultado = await ImagePicker.launchCameraAsync(OPCIONES_FOTO);
  if (resultado.canceled) return null;

  const foto = resultado.assets[0];
  return foto ? { uri: foto.uri } : null;
}

export async function elegirDeGaleria(): Promise<ResultadoFoto> {
  const permiso = await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (!permiso.granted) {
    return { error: 'Sin permiso para acceder a las fotos. Puedes activarlo en Ajustes.' };
  }

  const resultado = await ImagePicker.launchImageLibraryAsync(OPCIONES_FOTO);
  if (resultado.canceled) return null;

  const foto = resultado.assets[0];
  return foto ? { uri: foto.uri } : null;
}

export async function guardarFotoPermanente(uri: string): Promise<string> {
  if (Platform.OS === 'web') return uri;

  const carpeta = new Directory(Paths.document, 'reportes');
  carpeta.create({ idempotent: true, intermediates: true });

  const extension = uri.split('?')[0].match(/\.[a-zA-Z0-9]+$/)?.[0] ?? '.jpg';
  const destino = new File(carpeta, `${Date.now()}-${Math.floor(Math.random() * 1_000_000)}${extension}`);
  await new File(uri).copy(destino);
  return destino.uri;
}

export function borrarFotoPermanente(uri: string): void {
  if (Platform.OS === 'web' || !uri.startsWith('file://')) return;

  const foto = new File(uri);
  if (foto.exists) foto.delete();
}
