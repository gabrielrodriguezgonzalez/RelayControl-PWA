# RelayControl iOS (Capacitor)

Este directorio es un **wrapper iOS** para la PWA de `../`. La PWA usa Web Bluetooth, que **no funciona en Safari/Chrome iOS** por WebKit. En la app iOS, el puente `ios-app/web/ble-capacitor-bridge.js` expone `navigator.bluetooth` sobre `@capacitor-community/bluetooth-le`, que usa CoreBluetooth.

## Limitación importante

**No puedo generar un `.ipa` firmado ni subirlo a TestFlight desde este entorno**: es Linux/Android sin Xcode, sin certificados Apple, sin App Store Connect API key. La compilación iOS y el upload a TestFlight requieren macOS + Xcode + cuenta Apple Developer.

Lo que sí incluye este repo:
- proyecto Capacitor listo para `npx cap add ios` / `npx cap sync ios`;
- copia de la web PWA en `ios-app/web`;
- puente BLE Web Bluetooth → Capacitor BLE;
- workflow de GitHub Actions para compilar en un runner macOS y subir a TestFlight (necesita secretos).

## Requisitos

- macOS con Xcode 15+.
- Node 20+.
- Cuenta Apple Developer (99 USD/año para TestFlight/App Store).
- Un App ID `com.antigem.relaycontrol` (o cambia `appId` en `capacitor.config.ts` y el bundle id en Xcode).

## Preparar localmente (macOS)

```bash
cd ios-app
npm install
npm run sync:web
npx cap add ios        # solo la primera vez; crea ios-app/ios
npx cap sync ios
npx cap open ios
```

En Xcode:
1. Selecciona el target App, firma con tu Team.
2. Revisa `Info.plist`: agrega `NSBluetoothAlwaysUsageDescription` y, para iOS 13+, `NSBluetoothPeripheralUsageDescription` si Xcode lo pide.
3. Ejecuta en un iPhone real (BLE no funciona bien en simulador).

## Generar IPA local

En Xcode: Product → Archive → Distribute App → TestFlight/Internal/Ad Hoc según corresponda. Para CI se usa `xcodebuild -exportArchive`.

## Subir a TestFlight por GitHub Actions

El workflow `.github/workflows/ios-testflight.yml` compila en `macos-latest` y sube con `xcrun altool` o `api-private-key`. Configura estos secretos en GitHub:

- `IOS_CERTIFICATE_P12_BASE64`: certificado Apple Distribution (.p12) en base64.
- `IOS_CERTIFICATE_PASSWORD`: contraseña del .p12.
- `IOS_PROVISIONING_PROFILE_BASE64`: perfil de aprovisionamiento App Store/TestFlight (.mobileprovision) en base64.
- `IOS_TEAM_ID`: Team ID de Apple Developer.
- `APP_STORE_CONNECT_KEY_ID`: ID de la clave API App Store Connect.
- `APP_STORE_CONNECT_ISSUER_ID`: Issuer ID.
- `APP_STORE_CONNECT_API_KEY_BASE64`: archivo `.p8` de la clave API en base64.

Luego ejecuta el workflow manualmente (`workflow_dispatch`) o haz push a una etiqueta. El IPA generado se adjunta como artifact del workflow; el paso de upload lo envía a TestFlight.

## Notas BLE

- El puente implementa lo mínimo que usa la PWA: `requestDevice`, `getDevices`, `getAvailability`, `gatt.connect/disconnect`, `getPrimaryService/getPrimaryServices`, `getCharacteristic/getCharacteristics`, `writeValue*`, `device.gatt.connected`, y evento `gattserverdisconnected`.
- Web Serial/SPP **no** está disponible en iOS; usa BLE.
- Permisos: la app debe incluir `NSBluetoothAlwaysUsageDescription` en Info.plist. Capacitor BLE lo gestiona, pero revisa el texto antes de publicar.
