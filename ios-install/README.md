# Instalación OTA iOS (itms-services)

Esta carpeta permite publicar una página web para instalar `Relé Control` en iPhone desde Safari, usando el esquema `itms-services://` y un `manifest.plist`.

## Uso

1. **Genera un IPA firmado** de la app iOS (`com.antigem.relaycontrol`).
   - Ad Hoc: incluye el UDID del iPhone en el perfil de aprovisionamiento.
   - Enterprise: distribución interna de organización.
2. **Aloja el IPA en HTTPS**. Recomendado: GitHub Releases.
3. **Edita `manifest.plist`**:
   - `software-package > url`: URL HTTPS directa al `.ipa`
   - `bundle-identifier`: `com.antigem.relaycontrol`
   - `bundle-version`: versión del build
   - `title`: nombre visible en la instalación
4. **Edita `index.html`** si la URL pública del manifest cambia.
5. **Publica con GitHub Pages** (Settings > Pages, rama `main`, carpeta `/root`).
6. Abre desde Safari en iPhone:

   `https://gabrielrodriguezgonzalez.github.io/RelayControl-PWA/ios-install/`

## Importante

- El enlace `itms-services` solo funciona en iOS/Safari.
- El IPA debe estar firmado correctamente; si no, iOS mostrará error de instalación.
- GitHub Pages sirve bien el manifest, pero los IPA grandes conviene alojarlos fuera del repo o como Release asset.
- Esto no es TestFlight ni un perfil `.mobileconfig`.
