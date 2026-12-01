# Relé Control — PWA

Versión web progresiva del controlador del chip **ALS_009 / ELK-BLEDOM** (3 canales RGB usados como relés). Misma lógica y protocolo que la app nativa, con el diseño profesional oscuro (cian/dorado).

## Archivos

| Archivo | Qué hace |
|---|---|
| `index.html` | Estructura de la app: panel, voz, horarios, ajustes, editores |
| `styles.css` | Diseño profesional oscuro, tarjetas con glow, menú inferior |
| `app.js` | Toda la lógica: Bluetooth, protocolo, botones, voz, horarios, guardado |
| `manifest.webmanifest` | Instalable como app (nombre, iconos, pantalla independiente) |
| `sw.js` | Service worker: funciona sin internet después del primer acceso |
| `icon.svg`, `icon-192.png`, `icon-512.png` | Iconos de la app |
| `serve.sh` | Servidor local para probar en el móvil |

## Requisitos y permisos (importante)

Web Bluetooth **necesita un contexto seguro** (HTTPS o `localhost`) y un navegador compatible. No funciona abriendo `file://` ni por `http://` desde una IP de la red local.

| Entorno | Soporte | Qué hacer |
|---|---|---|
| Chrome / Edge / Opera / Samsung Internet en Android | ✅ | Activa **Bluetooth** y **Ubicación**. En Android 12+ concede **Dispositivos cercanos** al navegador si el sistema lo pide; en Android 11 o menor, **Ubicación**. Revisa candado del sitio → Permisos. |
| Chrome / Edge en Windows, macOS, ChromeOS | ✅ | Activa Bluetooth y acepta el aviso del navegador. |
| Chrome en Linux | ⚠️ | Puede requerir `chrome://flags/#enable-experimental-web-platform-features`. |
| Safari y Chrome en iPhone/iPad | ❌ | WebKit no implementa Web Bluetooth. Usa **Bluefy** o **WebBLE**, o un Android. |
| Firefox | ❌ | No implementa Web Bluetooth. Usa Chrome/Edge. |
| Brave | ⚠️ | Puede bloquearlo por privacidad; permite Bluetooth para el sitio o usa Chrome. |
| Navegador integrado / WebView (Instagram, Facebook, apps…) | ❌ | Abre la URL en Chrome/Edge/Samsung Internet. |

La app incluye un **diagnóstico de compatibilidad** dentro de **Conectar → Diagnóstico** que comprueba HTTPS, API, adaptador, Web Serial y navegador, y explica qué falta en cada caso.

Si el selector aparece vacío: pulsa **Ver todos (permiso)** (algunos clones no se llaman `ELK-BLEDOM` o no anuncian nombre), comprueba que el chip no esté conectado a la app nativa u otro móvil (un BLE solo se anuncia a un central a la vez) y reinicia el Bluetooth del teléfono. Para descartar el navegador, abre `chrome://bluetooth-internals` → **Devices** → **Start scan**: si el chip tampoco aparece ahí, el problema es del sistema, la antena o el propio chip.

> **El chip conectado en los Ajustes de Bluetooth de Android no aparece en Web Bluetooth.** Pulsa «Olvidar»/«Desemparejar» en Android, cierra la app nativa y busca de nuevo. Web Bluetooth necesita que el chip esté anunciándose, no conectado al sistema.

> `navigator.bluetooth.getAvailability()` puede devolver `false` en Android/Windows aunque el Bluetooth funcione (falso negativo). La PWA ya **no bloquea** la búsqueda por ese dato: pulsa **Buscar chip** o **Ver todos (permiso)** y Chrome pedirá el dispositivo. El permiso real de Bluetooth **es el selector de dispositivos**, no un diálogo separado.

> Esta PWA es **BLE** por defecto. Los navegadores no permiten escanear Wi-Fi ni abrir sockets TCP; un módulo Wi-Fi requeriría una API HTTP/WebSocket propia. En **Chrome/Edge de escritorio** también existe el modo **SPP por Web Serial** para módulos Bluetooth clásicos HC-05/HC-06; Android Chrome no expone Web Serial.

## Protocolos portados de la app nativa

La lógica de conexión y las tramas son las mismas de la APK:

| Protocolo | Servicio / característica BLE | Trama RGB | Encendido / apagado |
|---|---|---|---|
| **Lotus Lantern / ELK** | `FFF0` / `FFF3` | `7E 07 05 03 RR GG BB 10 EF` | `7E 04 04 01 00 01 FF 00 EF` / `7E 04 04 00 00 00 FF 00 EF` |
| **HappyLighting / Triones** | `FFD5` / `FFD9` | `56 RR GG BB 00 F0 AA` | `CC 23 33` / `CC 24 33` |
| **RAW** | UUIDs personalizados | comandos por botón | comandos por botón |

- **Conexión BLE**: detecta automáticamente el servicio y la característica de escritura, pide MTU 63, espera ~1 s tras conectar (como la APK) y sincroniza los 3 canales al enlazar.
- **Conexión SPP**: en escritorio Chromium, abre el puerto serie del módulo clásico con Web Serial y usa la misma capa de tramas.
- **Auto-conexión**: al abrir, reconecta el último dispositivo que el navegador ya tenga permitido (sin volver a mostrar el selector). Si no hay permiso previo, el navegador exige un toque y muestra su selector.
- **Tipo de escritura BLE**: automático, sin respuesta o con respuesta, para clones que solo aceptan una forma.
- **Comandos RAW**: formato automático, texto o hexadecimal, y fin de línea sin salto / CR / LF / CRLF.
- **Pruebas rápidas** en Ajustes: canal 1/2/3, encender chip y apagar chip; muestran la última trama enviada y un registro de eventos.

## Interfaz

- Sin menú superior: el encabezado solo muestra el estado. **Conectar** y **Editar** están en el panel, y **Panel / Voz / Horarios / Ajustes** en la barra inferior.
- Los iconos de la barra inferior son SVG en línea (no dependen de una fuente externa ni de internet).

## Cómo usarla en el móvil

Web Bluetooth **necesita un contexto seguro** (HTTPS o `localhost`). No funciona abriendo `file://`.

### Opción A: servir en el propio móvil (recomendado)
```sh
cd /storage/emulated/0/Download/AntiGem/RelayControl-PWA
bash serve.sh 8080
```
Luego abre **Chrome** en `http://localhost:8080` y pulsa **Conectar**.
Para instalarla: menú de Chrome → **Añadir a pantalla de inicio**.

### Opción B: subir a cualquier hosting estático
Copia toda la carpeta a GitHub Pages, Netlify, Cloudflare Pages, etc. (HTTPS gratis) y abre la URL desde el móvil.

## Funciones

- **Conexión BLE robusta**: busca por varios nombres conocidos (`ELK-BLEDOM`, `MELK`, `Triones`, `HappyLighting`, `BLEDOM`…) y por servicio, tiene **Ver todos** para clones sin nombre, reconecta el último dispositivo recordado y detecta automáticamente el servicio/característica de escritura.
- **Diagnóstico de permisos** por navegador y entorno (HTTPS, Web Bluetooth, Web Serial, adaptador, iOS/Firefox/WebView…).
- **3 salidas R/G/B** con `FF = ON`, `00 = OFF`.
- **Protocolos**: Lotus/ELK, Triones y comandos RAW personalizados, con las mismas tramas y UUIDs que la APK.
- **Botones editables**: nombre, alias de voz, icono (22), color, forma, canal, modo retener/pulso, duración de pulso y apagado automático.
- **Voz**: «encender luz del cuarto 1», «apagar ventilador», «apagar todo», etc. Escucha continua opcional (reinicio automático tras cada resultado).
- **Horarios**: se comprueban cada 10 s mientras la PWA esté abierta; el chip no tiene reloj.
- **Persistencia**: botones, horarios y ajustes en `localStorage`.
- **Modo demo** para probar sin chip.
- **Registro de eventos** y última trama en Ajustes.

## iOS / TestFlight

Web Bluetooth no funciona en Safari/Chrome iOS por WebKit. Para iOS, el repo incluye un wrapper Capacitor en [`ios-app/`](ios-app/README.md) con un puente `navigator.bluetooth` → `@capacitor-community/bluetooth-le` (CoreBluetooth).

- **No hay IPA precompilado en el repo** desde este entorno (Linux/Android, sin Xcode ni certificados Apple).
- Para generar IPA/subir a TestFlight necesitas macOS + Xcode + cuenta Apple Developer, o ejecutar el workflow `.github/workflows/ios-testflight.yml` con secretos de firma/App Store Connect.
- Ver instrucciones completas en [`ios-app/README.md`](ios-app/README.md).

## Limitaciones de una PWA (importante)

| Función nativa | En PWA |
|---|---|
| Servicio en primer plano con notificación permanente | ❌ No existe en la web |
| Encendido automático tras reinicio del móvil | ❌ No existe en la web |
| Escucha de micrófono en segundo plano | ⚠️ Solo mientras la pestaña esté activa |
| Reconectar por dirección MAC al abrir | ⚠️ Web Bluetooth no da la MAC; se usa el ID/nombre permitido y requiere un toque la primera vez |
| Escaneo silencioso y auto-conexión al primer ELK-BLEDOM | ⚠️ El navegador muestra su selector la primera vez; después se reconecta el último dispositivo permitido |
| Bluetooth clásico SPP (HC-05/HC-06) | ⚠️ Solo Chrome/Edge de escritorio con Web Serial; no en Android |
| iOS / Safari / Chrome iOS | ❌ Web Bluetooth no existe en WebKit. Usa Bluefy/WebBLE, o la app iOS Capacitor/TestFlight de `ios-app/` |

Para **background persistente y auto-arranque**, la app nativa sigue siendo la opción correcta.
