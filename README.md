# EcoReporte Cuenca

Aplicación Expo/React Native para registrar reportes ambientales y consultar únicamente los reportes asociados al usuario autenticado.

## Foto y ubicación en reportes

- Al crear un reporte puedes tomar una foto o elegir una imagen de la galería. La app copia la imagen al almacenamiento persistente del dispositivo, así la miniatura sigue disponible después de cerrar Expo Go.
- El botón de ubicación solicita permiso en ese momento, guarda las coordenadas y sugiere el barrio cuando el dispositivo puede resolverlo. Foto y GPS son opcionales; el reporte se puede guardar si se deniega cualquiera de los permisos.
- Después de guardar se intenta mostrar una notificación local. Si se deniega el permiso de notificaciones, el reporte igualmente queda guardado.
- Los reportes conservan los campos de la versión anterior; SQLite los migra al esquema v3 al abrir la app.

## Inicio

```bash
npm install
npx expo start
```

Prueba cámara, galería, GPS y notificaciones en un teléfono con Expo Go. El navegador no tiene cámara nativa ni notificaciones locales, y la sugerencia de barrio requiere geocodificación del dispositivo.

## Configuración de Supabase

Completa `.env` con `EXPO_PUBLIC_SUPABASE_URL` y la clave publicable (`EXPO_PUBLIC_SUPABASE_KEY` o `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY`), disponibles en **Project Settings → API Keys**. El cliente singleton está en `src/services/supabase.ts`. `.env.example` es solo una plantilla; nunca copies una clave `sb_secret_...` o `service_role` a la app. Reinicia Expo después de cambiar variables `EXPO_PUBLIC_*`.

Ejecuta `supabase/esquema.sql` en **Supabase → SQL Editor**. El esquema permite a la app leer reportes comunitarios e insertar nuevos con el rol `anon`; RLS bloquea las demás operaciones desde la app. Los reportes publicados son públicos e incluyen título, categoría, barrio y ubicación.

## Flujo de autenticación

```mermaid
flowchart TD
    A[Abrir EcoReporte] --> B{¿Hay token en SecureStore?}
    B -->|Sí| C{¿El token sigue vigente?}
    B -->|No| D[Pantalla de inicio de sesión]

    C -->|Sí| E[Pestañas protegidas]
    C -->|No| F[Sesión vencida]
    F --> D

    D --> G{¿Quiere registrarse?}
    G -->|Sí| H[Formulario de registro]
    G -->|No| I[Formulario de inicio de sesión]

    H --> J[Validar nombre, correo y contraseñas]
    J -->|Dato inválido| K[Error de validación]
    K --> H
    J -->|Válido| L{¿Correo repetido?}
    L -->|Sí| M[Error: correo existente]
    M --> H
    L -->|No| N[Generar sal aleatoria]
    N --> O[Crear hash SHA-256 con sal y estiramiento]
    O --> P[Crear usuario]
    P --> Q[Generar token aleatorio]
    Q --> R[Guardar token en SecureStore]
    R --> S[Crear sesión en SQLite]
    S --> E

    I --> T[Validar correo y contraseña]
    T -->|Dato inválido| U[Error de inicio de sesión]
    U --> I
    T -->|Válido| V[Buscar usuario]
    V -->|No existe| W[Mensaje genérico]
    W --> X[Registrar intento fallido]
    X --> Y{¿Llegó al bloqueo?}
    Y -->|Sí| Z[Bloquear cuenta por 15 minutos]
    Y -->|No| I
    Z --> I
    V -->|Existe| AA[Comparar hash con sal]
    AA -->|No coincide| W
    AA -->|Coincide| AB[Reiniciar intentos]
    AB --> AC[Generar nuevo token]
    AC --> AD[Guardar token en SecureStore]
    AD --> AE[Crear sesión vigente]
    AE --> E

    E --> AF{¿Cerrar sesión?}
    AF -->|Sí| AG[Borrar token de SecureStore]
    AG --> AH[Borrar token de la tabla sesiones]
    AH --> D
    AF -->|No| E

    E --> AI[Consulta filtrada por usuario_id]

    classDef seguridad fill:#dff4ff,stroke:#208AEF,color:#16324F
    classDef error fill:#ffe4e4,stroke:#c62828,color:#7f0000
    class N,O,R,S,AG,AH,AB,AI seguridad
    class F,K,M,U,W,Z error
```

**Leyenda:** azul = control de seguridad; rojo = camino de error.
