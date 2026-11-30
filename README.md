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

La app incluye un **diagnóstico de compatibilidad** dentro de **Bluetooth / Conectar** que comprueba HTTPS, API, adaptador y navegador, y explica qué falta en cada caso.

Si el selector aparece vacío: pulsa **Ver todos (permiso)** (algunos clones no se llaman `ELK-BLEDOM` o no anuncian nombre), comprueba que el chip no esté conectado a la app nativa u otro móvil (un BLE solo se anuncia a un central a la vez) y reinicia el Bluetooth del teléfono. Para descartar el navegador, abre `chrome://bluetooth-internals` → **Devices** → **Start scan**: si el chip tampoco aparece ahí, el problema es del sistema, la antena o el propio chip.

> **El chip conectado en los Ajustes de Bluetooth de Android no aparece en Web Bluetooth.** Pulsa «Olvidar»/«Desemparejar» en Android, cierra la app nativa y busca de nuevo. Web Bluetooth necesita que el chip esté anunciándose, no conectado al sistema.

> `navigator.bluetooth.getAvailability()` puede devolver `false` en Android/Windows aunque el Bluetooth funcione (falso negativo). La PWA ya **no bloquea** la búsqueda por ese dato: pulsa **Buscar chip** o **Ver todos (permiso)** y Chrome pedirá el dispositivo. El permiso real de Bluetooth **es el selector de dispositivos**, no un diálogo separado.

> Esta PWA es **BLE**. Los navegadores no permiten escanear Wi-Fi ni abrir sockets TCP; un módulo Wi-Fi requeriría una API HTTP/WebSocket propia.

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

- **Conexión BLE robusta**: busca por varios nombres conocidos y por servicio, tiene **Ver todos** para clones sin nombre, reconecta el último dispositivo recordado y detecta automáticamente el servicio/característica de escritura.
- **Diagnóstico de permisos** por navegador y entorno (HTTPS, Web Bluetooth, adaptador, iOS/Firefox/WebView…).
- **3 salidas R/G/B** con `FF = ON`, `00 = OFF`.
- Tramas:
  - Color: `7E 07 05 03 RR GG BB 10 EF`
  - Encendido: `7E 04 04 01 00 01 FF 00 EF`
  - Apagado: `7E 04 04 00 00 00 FF 00 EF`
  - Triones: `56 RR GG BB 00 F0 AA` / `CC 23 33` / `CC 24 33`
- **Protocolos**: Lotus/ELK, Triones y comandos RAW personalizados.
- **Botones editables**: nombre, alias de voz, icono (22), color, forma, canal, modo retener/pulso, duración de pulso y apagado automático.
- **Voz**: «encender luz del cuarto 1», «apagar ventilador», «apagar todo», etc. Escucha continua opcional (reinicio automático tras cada resultado).
- **Horarios**: se comprueban cada 10 s mientras la PWA esté abierta; el chip no tiene reloj.
- **Persistencia**: botones, horarios y ajustes en `localStorage`.
- **Modo demo** para probar sin chip.

## Limitaciones de una PWA (importante)

| Función nativa | En PWA |
|---|---|
| Servicio en primer plano con notificación permanente | ❌ No existe en la web |
| Encendido automático tras reinicio del móvil | ❌ No existe en la web |
| Escucha de micrófono en segundo plano | ⚠️ Solo mientras la pestaña esté activa |
| Reconectar por dirección MAC al abrir | ⚠️ Web Bluetooth no da la MAC; se usa el nombre y requiere un toque para elegir el dispositivo |
| Escaneo silencioso y auto-conexión al primer ELK-BLEDOM | ⚠️ El navegador siempre muestra su selector; se filtra por `ELK-BLEDOM` para que aparezca primero |
| iOS / Safari | ❌ Web Bluetooth no está disponible (usa Chrome/Edge en Android) |

Para **background persistente y auto-arranque**, la app nativa sigue siendo la opción correcta.
