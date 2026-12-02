# Control de Gastos por empresa (React + Firebase)

App para que los **administradores de una empresa** lleven el control de los
gastos que hacen sus **trabajadores** por cuenta de la empresa: qué se gastó,
con qué comprobante (factura con RUC, boleta, ticket, sin comprobante), la foto
del comprobante, y cuánto dinero hay que reembolsarle o cuánto debe devolver
cada trabajador.

> ⚠️ **Despliegue desactivado.** Los workflows de Firebase Hosting de
> `.github/workflows/` ya no se ejecutan al hacer push a `master` ni en los PR:
> solo se pueden lanzar a mano desde la pestaña *Actions* de GitHub. El único
> workflow automático es `ci.yml`, que corre las pruebas y compila (no despliega).

## 1. Cómo funciona

### Empresas y roles
- Cada **empresa** tiene uno o varios **administradores** y usuarios comunes
  (**trabajadores**). Los datos de una empresa no se mezclan con los de otra.
- Los administradores crean usuarios, les asignan rol, los desactivan, y
  configuran los datos de la empresa (nombre, RUC, carpeta de comprobantes).
  No se puede dejar a una empresa sin un administrador activo.
- Un usuario desactivado ya no puede ingresar, pero su historial se conserva.

### Registro mensual de gastos
- Todos (trabajadores y admins) registran sus gastos del **mes en curso**.
- Los meses pasados se **bloquean solos**. Un admin puede **desbloquear
  temporalmente** un mes (para todos o solo para un trabajador) durante 2 horas
  a 1 semana; al vencer el plazo se vuelve a bloquear sin hacer nada.
- Un admin también puede cerrar el mes en curso antes de tiempo
  ("Finalizar revisión") y volver a abrirlo.

### Cada gasto registra
| Dato | Detalle |
|------|---------|
| Fecha | No se aceptan fechas futuras ni de meses bloqueados |
| Tipo de gasto | Transporte, combustible, alimentación, hospedaje, encomiendas, materiales, etc. |
| Monto | En soles |
| Comprobante | **Factura** (RUC obligatorio), **boleta**, **ticket**, **recibo por honorarios** o **sin comprobante** (motivo obligatorio) |
| RUC del emisor | Se valida el dígito verificador de SUNAT |
| Serie y número, razón social | Ej. `F001-000123` |
| Foto / archivo | Se toma con la cámara del celular y se sube (ver §3), o se pega un enlace de Drive |
| Notas | Obligatorias para "gastos varios" |

### Revisión (admins)
Cada gasto nace **por revisar**. En la pestaña **Revisión** el admin ve los
gastos del mes de todos los trabajadores, con filtros, y puede:
- **Aprobar** (individual o en bloque los que tienen comprobante).
- **Observar** con un comentario ("la foto no se lee"): el trabajador lo ve y,
  al corregir el gasto, vuelve a quedar por revisar. (Si el mes ya está
  bloqueado, desbloquéalo para ese trabajador.)
- **Rechazar** con motivo: no se reconoce ni se reembolsa.
- **Exportar CSV para el contador** (abre directo en Excel en español) con
  fecha, trabajador, tipo de comprobante, RUC, razón social, serie, monto,
  estado y el **enlace a cada comprobante**.

### Dinero entre empresa y trabajador (liquidaciones)
Los admins registran en la pestaña **Personal** tres tipos de movimiento:

| Movimiento | Cuándo |
|------------|--------|
| **Adelanto** | La empresa le da dinero antes de los gastos (fondo por rendir) |
| **Reembolso** | La empresa le paga lo que el trabajador puso de su bolsillo (no alcanzó el adelanto, o no hubo adelanto pero sí acuerdo previo) |
| **Devolución** | El trabajador devuelve lo que le sobró del adelanto |

```
saldo = adelantos + reembolsos − devoluciones − gastos aprobados
saldo > 0  → el trabajador tiene dinero de la empresa: debe rendirlo o devolverlo
saldo < 0  → la empresa debe reembolsarle
saldo = 0  → al día
```

Solo cuentan los gastos **aprobados** (los que están por revisar se muestran
aparte). Cada trabajador ve su estado de cuenta en **Mi saldo**; el admin ve el
de todos, los totales por reembolsar/devolver, y al registrar un reembolso o
devolución se le sugiere el monto exacto del saldo.

## 2. Puesta en marcha

### Crear el proyecto de Firebase
1. En https://console.firebase.google.com/ crea un proyecto.
2. **Build > Firestore Database**: créala.
3. (Opcional, para subir fotos) **Build > Storage**: créalo. Ver §3.
4. **Configuración del proyecto > Tus apps**: crea una app **Web** y copia `firebaseConfig`.

### Configurar el proyecto local
```bash
npm install
cp .env.example .env     # y completa los valores de firebaseConfig
npm run dev
```

### Reglas de seguridad
Publica `firestore.rules` y `storage.rules` (Firebase Console → Firestore/Storage
→ Reglas, o con `firebase deploy --only firestore:rules,storage`). Lee la sección
**Seguridad** más abajo.

### Crear una empresa y su primer administrador
```bash
npm run crear-empresa -- "Mi Empresa S.A.C." 20123456789 admin@miempresa.com "Nombre Admin" contraseña123
```
(Usa `-` en lugar del RUC para omitirlo.) Desde ahí, el admin entra a la app y
crea al resto de usuarios en la pestaña **Empresa**.

## 3. Fotos de comprobantes: Storage o Drive

Hay dos formas, y pueden convivir:

1. **Subida directa a Firebase Storage (recomendado).** El trabajador toma la
   foto desde el formulario; la app la comprime (~200–500 KB) y la guarda en
   `comprobantes/<empresa>/<YYYY-MM>/<trabajador>/<fecha>_<tipo>_<ruc>_<serie>_<monto>.jpg`,
   así el contador puede ubicar cualquier comprobante por mes y trabajador. La
   app guarda el enlace en el gasto.
   *Nota:* Firebase exige el plan **Blaze** (pago por uso, con capa gratuita de
   almacenamiento) para usar Cloud Storage en proyectos nuevos.
2. **Carpeta compartida (Google Drive, OneDrive…).** El admin pega la carpeta
   en **Empresa → Carpeta compartida de comprobantes**; el trabajador sube ahí
   la foto y pega el enlace en el gasto. Para usar solo esta opción pon
   `VITE_SUBIDA_COMPROBANTES=off` en `.env`.

## 4. Estructura de datos (Firestore)

| Colección | Documento | Campos principales |
|-----------|-----------|--------------------|
| `empresas` | id automático | `nombre`, `ruc`, `driveUrl` |
| `usuarios` | id automático | `empresaId`, `nombre`, `email`, `password`, `rol` (`admin`/`user`), `activo` |
| `pagos` (gastos) | id automático | `empresaId`, `usuarioId`, `fecha`, `periodo`, `tipo`, `monto`, `notas`, `tipoComprobante`, `rucEmisor`, `razonSocialEmisor`, `serieNumero`, `comprobanteUrl`, `comprobantePath`, `motivoSinComprobante`, `estadoRevision`, `comentarioRevision`, `revisadoPor`, `revisadoEn` |
| `movimientos` | id automático | `empresaId`, `usuarioId`, `tipo` (`adelanto`/`reembolso`/`devolucion`), `monto`, `fecha`, `periodo`, `nota`, `comprobanteUrl`, `registradoPor` |
| `periodos` | `<empresaId>_<YYYY-MM>` | `cerrado`, `desbloqueoGeneral {hasta, por}`, `desbloqueosUsuario {<usuarioId>: {hasta, por}}` |

### Datos de la versión anterior
- Los gastos antiguos siguen apareciendo: se muestran como comprobante
  "sin clasificar" y **por revisar** (el texto del campo `factura` se muestra
  como serie/número). Apruébalos en Revisión para que cuenten en el saldo.
- Los campos `capital` y `pendiente` de los usuarios **ya no se usan**: si un
  trabajador tenía un adelanto vigente, regístralo como **Adelanto** en Personal.

## 5. Desarrollo local con emuladores (sin tocar producción)

Requiere Java 11+ (lo usa el emulador de Firestore).
```bash
npm run emuladores       # terminal 1: Firestore :8080 y Storage :9199 con las reglas del repo
npm run seed:emulador    # terminal 2: datos de ejemplo (2 empresas, admins y trabajadores)
npm run dev:emulador     # app usando .env.emulador
```
Usuarios de ejemplo: `admin@demo.com / admin123`, `luis@demo.com / luis123`,
`maria@demo.com / maria123`, `admin@otra.com / otra123`.

Pruebas unitarias (validación de RUC y cálculo de saldos): `npm test`.

## 6. Seguridad (léelo antes de usar con datos reales)

Este MVP **no usa Firebase Authentication**: el login compara correo y
contraseña contra la colección `usuarios`, y las contraseñas se guardan **en
texto plano**. Por eso las reglas no pueden saber quién hace cada petición: solo
validan la forma de los datos (montos positivos, que un gasto no cambie de
empresa ni de trabajador, que no se borren usuarios, tipos y tamaño de archivo
permitidos, etc.). Cualquiera con la configuración web del proyecto (que es
pública en el JavaScript del sitio) podría leer los datos de todas las empresas,
incluidos los comprobantes.

Siguiente paso recomendado: migrar a **Firebase Authentication** (correo y
contraseña), guardar `empresaId` y `rol` en `usuarios/<uid>` y reescribir las
reglas para exigir `request.auth` y que el usuario pertenezca a la empresa del
documento (y que solo los admins revisen, desbloqueen meses y registren
movimientos).

## 7. Build
```bash
npm run build   # genera dist/
```
