# Control de Gastos — MVP (React + Firebase)

App para que los trabajadores de una empresa registren sus pagos/gastos
(taxi, encomiendas, alimentación, hospedaje, transporte interprovincial,
gastos varios) y la empresa lleve control de cuánto les debe devolver.

⚠️ **Este es un MVP muy básico, hecho a propósito sin seguridad real**:
no usa Firebase Authentication, sino que los "usuarios" son documentos en
Firestore con `email`/`password` en texto plano. Tú (el dueño del proyecto)
creas/editas/borras usuarios directamente desde la consola de Firebase.
No uses este esquema tal cual en un entorno con datos sensibles reales sin
antes agregar autenticación y reglas de seguridad serias.

## 1. Crear el proyecto de Firebase

1. Ve a https://console.firebase.google.com/ y crea un proyecto nuevo.
2. Dentro del proyecto, ve a **Build > Firestore Database** y créala
   (modo "producción" está bien, las reglas se configuran abajo).
3. Ve a **Configuración del proyecto > Tus apps** y crea una app **Web**.
   Copia el objeto `firebaseConfig` que te da.

## 2. Configurar el proyecto local

```bash
npm install
cp .env.example .env
```

Rellena `.env` con los valores de `firebaseConfig` y define un `VITE_EMPRESA_ID`
(cualquier texto simple, ej. `empresa_demo`). Este valor debe coincidir con
el campo `empresaId` que le pongas a cada usuario en Firestore.

```bash
npm run dev
```

## 3. Estructura de datos en Firestore

### Colección `usuarios`
Un documento por trabajador (tú los creas manualmente desde la consola de
Firebase, en Firestore Database > Iniciar colección "usuarios" > Agregar
documento, ID automático):

| Campo       | Tipo    | Ejemplo                          |
|-------------|---------|-----------------------------------|
| email       | string  | `nombreinexistente@gmail.com` (en minúsculas) |
| password    | string  | `contraseñadenombreinexistente123` |
| nombre      | string  | `Juan Pérez`                      |
| rol         | string  | `admin` o `user`                  |
| empresaId   | string  | `empresa_demo` (igual a tu `.env`)|
| capital     | number  | `0` (adelanto que la empresa le dio) |
| pendiente   | number  | `0` (lo que la empresa le debe)   |

Crea al menos **un usuario con `rol: "admin"`** para poder ver los gráficos
de la empresa completa, cerrar meses, editar capital, etc.

### Colección `pagos`
Se crea sola desde la app cuando un usuario registra un gasto. No necesitas
crearla a mano. Campos: `empresaId`, `usuarioId`, `fecha` (`YYYY-MM-DD`),
`periodo` (`YYYY-MM`), `tipo`, `monto`, `factura`, `notas`, `creadoEn`.

### Colección `periodos`
También se crea sola cuando el admin cierra/reabre un mes (botón
"Finalizar revisión de pagos" / "Reabrir mes"). Id: `<empresaId>_<YYYY-MM>`.

## 4. Reglas de Firestore sugeridas (MVP, sin Auth real)

Como no se usa Firebase Authentication, las reglas no pueden validar
"quién" hace la petición (eso requeriría Auth). Para un MVP interno esto
es aceptable, pero ten en cuenta que **cualquiera con la URL del proyecto
podría leer/escribir los datos si sabe la config**. Reglas mínimas de
ejemplo (ajusta a tu criterio de riesgo):

```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /usuarios/{id} {
      allow read: if true;
      allow write: if false; // los usuarios solo se administran desde la consola de Firebase
    }
    match /pagos/{id} {
      allow read, write: if true;
    }
    match /periodos/{id} {
      allow read, write: if true;
    }
  }
}
```

Cuando quieras subir esto a producción real, lo ideal es migrar a Firebase
Authentication (con roles vía Custom Claims o un campo `rol` validado
contra el usuario autenticado) y reglas que realmente restrinjan por
`request.auth`.

## 5. Funcionalidad incluida

- **Login** simple por correo/contraseña contra la colección `usuarios`.
- **Calendario** con intensidad de color según cuánto se gastó cada día.
- **Lista de pagos** filtrable por día / mes / año.
- **Registro de pagos**: fecha (default hoy), tipo, monto, factura
  (opcional) y notas.
- **Cierre automático de mes**: solo el mes en curso es editable; los
  meses anteriores se bloquean solos. El admin puede reabrir un mes viejo
  o cerrar anticipadamente el mes actual ("Finalizar revisión de pagos").
- **Tabla de usuarios** con estado: Pagado / Por pagar (monto) / Con
  capital (monto). Cada pago que un usuario registra descuenta primero de
  su capital (adelanto); lo que sobra pasa a "pendiente" (lo que la
  empresa le debe). Solo el admin edita el capital o marca como pagado.
- **Gráficos**: cada usuario ve solo sus propios gastos (por tipo). Solo
  el admin ve el consolidado de gasto de toda la empresa por mes, por
  tipo y por usuario.

## 6. Build de producción

```bash
npm run build
```
Sube la carpeta `dist/` a Firebase Hosting, Vercel, Netlify, etc.
