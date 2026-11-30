/* Relé Control — PWA para ELK-BLEDOM (3 canales RGB como relés).
   Protocolo: 7E 07 05 03 RR GG BB 10 EF  (FF = ON, 00 = OFF) */
(() => {
  'use strict';

  const SERVICE_UUID = '0000fff0-0000-1000-8000-00805f9b34fb';
  const WRITE_UUID   = '0000fff3-0000-1000-8000-00805f9b34fb';
  const CH = 3;
  const KEY = 'relayControlPwa.v1';

  const $ = id => document.getElementById(id);
  const uid = () => (crypto.randomUUID ? crypto.randomUUID() : 'id-' + Date.now() + '-' + Math.random().toString(36).slice(2));
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const clamp = n => Math.max(0, Math.min(CH - 1, Number(n) || 0));

  /* ---------------- Iconos (SVG en línea, sin dependencias) ---------------- */
  const ICONS = {
    power:'<path d="M12 3v9"/><path d="M7.5 6.2a7.5 7.5 0 1 0 9 0"/>',
    light:'<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.4 10.9c.6.5.9 1.1 1 1.8h4.8c.1-.7.4-1.3 1-1.8A6 6 0 0 0 12 3z"/>',
    fan:'<circle cx="12" cy="12" r="2"/><path d="M12 10c-.5-4 1.5-6.5 3.5-5.5S16.5 9 12 10M14 13c4 .2 6 2.4 4.7 4.2S14.7 17.8 14 13M10 13c-3.8 1.2-6.3-.2-5.9-2.4S8.1 9.2 10 13"/>',
    ac:'<path d="M12 3v18M4.2 7.5l15.6 9M19.8 7.5l-15.6 9M9 5l3-2 3 2M9 19l3 2 3-2M4.5 10l-.5-3 2.5-1M19.5 10l.5-3-2.5-1"/>',
    heat:'<path d="M14 14V5a2 2 0 0 0-4 0v9a4 4 0 1 0 4 0z"/><path d="M12 9v6"/>',
    water:'<path d="M12 3s6 6.5 6 10a6 6 0 0 1-12 0c0-3.5 6-10 6-10z"/>',
    bolt:'<path d="M13 2L5 13h6l-1 9 8-11h-6z"/>',
    motor:'<circle cx="12" cy="12" r="3"/><path d="M12 2v3m0 14v3M4.9 4.9l2.1 2.1m10 10l2.1 2.1M2 12h3m14 0h3M4.9 19.1L7 17m10-10l2.1-2.1"/>',
    door:'<path d="M5 21V4a1 1 0 0 1 1-1h12a1 1 0 0 1 1 1v17M3 21h18M14 12h1"/>',
    lock:'<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3M12 15v2"/>',
    key:'<circle cx="8" cy="15" r="4"/><path d="M11 12l9-9m-4 4l3 3m-6-1l3 3"/>',
    doorbell:'<path d="M18 16H6l1.5-2V9a4.5 4.5 0 0 1 9 0v5L18 16zM10 19h4"/>',
    alarm:'<circle cx="12" cy="13" r="8"/><path d="M12 9v4l3 2M6 3l3 2M18 3l-3 2"/>',
    tv:'<rect x="3" y="5" width="18" height="13" rx="2"/><path d="M8 21h8M12 18v3"/>',
    speaker:'<path d="M5 9h3l4-4v14l-4-4H5z"/><path d="M16 9a4 4 0 0 1 0 6M18.5 6.5a7.5 7.5 0 0 1 0 11"/>',
    headphones:'<path d="M4 14v-2a8 8 0 0 1 16 0v2"/><rect x="3" y="13" width="4" height="7" rx="2"/><rect x="17" y="13" width="4" height="7" rx="2"/>',
    router:'<rect x="3" y="14" width="18" height="7" rx="2"/><path d="M7 14V9m10 5V9M6 6a9 9 0 0 1 12 0"/>',
    wifi:'<path d="M2 8a15 15 0 0 1 20 0M5 12a10 10 0 0 1 14 0M8.5 16a5 5 0 0 1 7 0"/><circle cx="12" cy="20" r="1" fill="currentColor" stroke="none"/>',
    computer:'<rect x="3" y="4" width="18" height="13" rx="2"/><path d="M8 21h8M12 17v4"/>',
    laptop:'<path d="M4 5h16v11H4zM2 19h20l-2-3H4z"/>',
    camera:'<rect x="2" y="6" width="20" height="14" rx="2"/><circle cx="12" cy="13" r="4"/><path d="M8 6l1.5-2h5L16 6"/>',
    printer:'<path d="M7 8V3h10v5M6 18H4a2 2 0 0 1-2-2v-5a3 3 0 0 1 3-3h14a3 3 0 0 1 3 3v5a2 2 0 0 1-2 2h-2"/><rect x="7" y="14" width="10" height="7"/>',
    home:'<path d="M3 11l9-8 9 8"/><path d="M5 10v11h14V10M9 21v-6h6v6"/>',
    mic:'<path d="M12 3a3 3 0 0 0-3 3v6a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3zM5 11a7 7 0 0 0 14 0M12 18v3M9 21h6"/>',
    schedule:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l4 2"/>',
    settings:'<circle cx="12" cy="12" r="3"/><path d="M12 2v3m0 14v3M4.9 4.9l2.1 2.1m10 10l2.1 2.1M2 12h3m14 0h3M4.9 19.1L7 17m10-10l2.1-2.1"/>',
    bluetooth:'<path d="M7 7l10 10-5 4V3l5 4L7 17"/>',
    edit:'<path d="M4 20h4l11-11-4-4L4 16zM14 6l4 4"/>',
    check:'<path d="M4 12l5 5L20 6"/>',
    add:'<path d="M12 5v14M5 12h14"/>',
    delete:'<path d="M4 7h16M9 7V4h6v3M6 7l1 14h10l1-14M10 11v6M14 11v6"/>'
  };
  const ICON_LABELS = [
    ['power','Encendido'],['light','Luz'],['fan','Ventilador'],['ac','Aire acond.'],
    ['heat','Calefacción'],['water','Bomba / agua'],['bolt','Energía'],['motor','Motor'],
    ['door','Puerta'],['lock','Cerradura'],['key','Llave'],['doorbell','Timbre'],
    ['alarm','Alarma'],['tv','TV'],['speaker','Altavoz'],['headphones','Audio'],
    ['router','Router'],['wifi','Wi-Fi'],['computer','Ordenador'],['laptop','Portátil'],
    ['camera','Cámara'],['printer','Impresora']
  ];
  const svg = (key, cls = '') => `<svg viewBox="0 0 24 24" class="${cls}">${ICONS[key] || ICONS.power}</svg>`;
  const colorOf = hex => /^#[0-9a-f]{6}$/i.test(hex || '') ? hex : '#CDA161';

  /* ---------------- Estado ---------------- */
  const defaults = () => ({
    buttons: [
      { id: uid(), name:'Luz del cuarto 1', voiceName:'luz del cuarto 1', icon:'light', colorHex:'#CDA161', shape:'ROUNDED', channel:0, mode:'LATCH', pulseMs:400, autoOffSeconds:0, onCommand:'1', offCommand:'0', isOn:false },
      { id: uid(), name:'Ventilador', voiceName:'ventilador', icon:'fan', colorHex:'#DEC4A3', shape:'ROUNDED', channel:1, mode:'LATCH', pulseMs:400, autoOffSeconds:0, onCommand:'1', offCommand:'0', isOn:false },
      { id: uid(), name:'Bomba de agua', voiceName:'bomba de agua', icon:'water', colorHex:'#B89A83', shape:'ROUNDED', channel:2, mode:'LATCH', pulseMs:400, autoOffSeconds:0, onCommand:'1', offCommand:'0', isOn:false }
    ],
    schedules: [],
    settings: { driver:'LOTUS_7E', serviceUuid:SERVICE_UUID, writeUuid:WRITE_UUID, demoMode:false, autoConnect:true, voiceAutoListen:false, lastId:'', lastName:'' },
    channels: [0,0,0]
  });

  let state;
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) || 'null');
    state = saved && saved.buttons ? saved : defaults();
  } catch (e) { state = defaults(); }
  state.channels = Array.isArray(state.channels) && state.channels.length === CH ? state.channels : [0,0,0];
  state.buttons.forEach(b => { b.isOn = false; });

  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {} };
  let lastEvent = 'Listo para empezar', lastFrame = '—';

  /* ---------------- Bluetooth ---------------- */
  let device = null, server = null, characteristic = null;
  let connecting = false, connected = false;
  let knownDevices = [];
  const demo = () => !!state.settings.demoMode;

  const KNOWN_SERVICES = [
    SERVICE_UUID,
    '0000ffe0-0000-1000-8000-00805f9b34fb',
    '0000ffe5-0000-1000-8000-00805f9b34fb',
    '0000ff00-0000-1000-8000-00805f9b34fb',
    '0000fff0-0000-1000-8000-00805f9b34fb'
  ];
  const NAME_PREFIXES = ['ELK-BLEDOM', 'ELK', 'LEDnet', 'Triones', 'HappyLighting', 'LEDBLE', 'BLEDOM'];
  const isUuid = v => /^(?:[0-9a-f]{4}|[0-9a-f]{8}|[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$/i.test(String(v || '').trim());
  const knownServices = () => [...new Set([state.settings.serviceUuid, ...KNOWN_SERVICES].filter(isUuid).map(v => String(v).toLowerCase()))];

  function browserInfo() {
    const ua = navigator.userAgent || '';
    const iOS = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    const android = /Android/i.test(ua);
    const iosAlt = /Bluefy|WebBLE/i.test(ua);
    const webview = /;\s*wv\)/i.test(ua) || /FBAN|FBAV|Instagram|Line\//i.test(ua) ||
      (android && /Version\/[\d.]+/i.test(ua) && /Chrome\//i.test(ua));
    const firefox = /Firefox|FxiOS/i.test(ua);
    const brave = !!navigator.brave;
    const samsung = /SamsungBrowser/i.test(ua);
    const opera = /OPR\/|Opera/i.test(ua);
    const edge = /Edg\//i.test(ua);
    const chrome = /Chrome\//i.test(ua) && !edge && !opera && !samsung && !brave;
    let name = 'Navegador no identificado';
    if (iosAlt) name = 'Navegador Web Bluetooth (iOS)';
    else if (webview) name = 'Navegador integrado / WebView';
    else if (firefox) name = 'Firefox';
    else if (brave) name = 'Brave';
    else if (samsung) name = 'Samsung Internet';
    else if (opera) name = 'Opera';
    else if (edge) name = 'Microsoft Edge';
    else if (chrome) name = 'Chrome / Chromium';
    else if (/Safari/i.test(ua)) name = 'Safari';
    return { ua, iOS, android, iosAlt, webview, firefox, brave, samsung, opera, edge, chrome, name };
  }

  function environmentInfo() {
    const browser = browserInfo();
    const secure = window.isSecureContext === true && location.protocol !== 'file:';
    const api = !!navigator.bluetooth;
    const framed = window.self !== window.top;
    return { ...browser, secure, api, framed };
  }

  function environmentHint(b, secure, api, adapter) {
    let hint;
    if (!secure) hint = 'Abre la app con <strong>https://</strong> o <strong>http://localhost</strong>. En HTTP normal y en <code>file://</code> el navegador desactiva Web Bluetooth. GitHub Pages, Netlify y Cloudflare Pages ya dan HTTPS.';
    else if (b.framed) hint = 'La app está dentro de un iframe. Algunos contenedores bloquean Bluetooth y el selector de dispositivos. Abre la URL directamente en Chrome/Edge.';
    else if (b.webview) hint = 'Estás dentro de un navegador integrado (WebView), que no expone Web Bluetooth. Abre la URL en <strong>Chrome, Edge o Samsung Internet</strong>.';
    else if (b.iOS && !b.iosAlt) hint = 'En iPhone/iPad, Safari y Chrome usan WebKit y no tienen Web Bluetooth. Usa <strong>Bluefy</strong> o <strong>WebBLE</strong>, o mejor un Android.';
    else if (b.firefox) hint = 'Firefox no implementa Web Bluetooth. Usa <strong>Chrome o Edge</strong> en Android/escritorio.';
    else if (!api) hint = 'Este navegador no expone <code>navigator.bluetooth</code>. Prueba con Chrome, Edge, Opera o Samsung Internet actualizados.';
    else if (adapter === false) hint = 'El navegador no confirma el adaptador, pero en Android/Windows esto suele ser un <strong>falso negativo</strong>. No te fíes de ese dato: pulsa «Buscar chip» o «Ver todos» para comprobarlo de verdad. Si aun así falla, activa Bluetooth, concede <strong>Dispositivos cercanos</strong> a Chrome y desempareja el chip de los ajustes de Android.';
    else if (b.android) hint = 'Activa Bluetooth y Ubicación. En Android 12 o superior concede <strong>Dispositivos cercanos</strong> a Chrome si el sistema lo pide; en Android 11 o menor, <strong>Ubicación</strong>. Revisa también el candado del sitio → Permisos.';
    else hint = 'En Linux, Chrome puede necesitar <code>chrome://flags/#enable-experimental-web-platform-features</code>. En Windows/macOS revisa que Bluetooth esté encendido y permite el acceso cuando el navegador lo pida.';
    return hint + '<br><br><strong>Muy importante:</strong> si el chip está <strong>emparejado o conectado en los Ajustes de Bluetooth de Android</strong>, o conectado a la app nativa, no aparecerá en Web Bluetooth. Pulsa «Olvidar»/«Desemparejar» en Android, cierra la app nativa y vuelve a intentarlo. Un BLE solo se anuncia a un dispositivo a la vez.';
  }

  function checkEnvironmentBanner() {
    const bar = $('appBanner');
    if (!bar) return;
    bar.hidden = true;
    bar.textContent = '';
    const env = environmentInfo();
    if (!env.secure) {
      bar.append(document.createTextNode('Web Bluetooth está bloqueado: necesitas HTTPS o localhost. '));
      const host = location.hostname;
      const isIp = /^[\d.]+$/.test(host) || host.indexOf(':') !== -1;
      if (location.protocol === 'http:' && !isIp && (location.port === '' || location.port === '80')) {
        const a = document.createElement('a');
        a.href = 'https://' + location.host + location.pathname + location.search;
        a.textContent = 'Abrir en HTTPS';
        bar.append(a);
      } else if (location.protocol === 'file:') {
        bar.append(document.createTextNode('No abras el archivo directamente; sirve la carpeta y usa http://localhost.'));
      } else {
        bar.append(document.createTextNode('Usa la URL HTTPS del hosting o ejecuta serve.sh y abre http://localhost:8080.'));
      }
    } else if (!env.api) {
      if (env.webview) bar.append(document.createTextNode('Estás en un navegador integrado (WebView), que no soporta Web Bluetooth. Abre la URL en Chrome, Edge o Samsung Internet.'));
      else if (env.iOS && !env.iosAlt) bar.append(document.createTextNode('En iPhone/iPad no existe Web Bluetooth (Safari y Chrome usan WebKit). Usa Bluefy o WebBLE, o un Android.'));
      else if (env.firefox) bar.append(document.createTextNode('Firefox no implementa Web Bluetooth. Abre la app en Chrome o Edge.'));
      else bar.append(document.createTextNode('Este navegador no soporta Web Bluetooth. Usa Chrome, Edge, Opera o Samsung Internet en Android, o Chrome/Edge en escritorio.'));
    } else {
      return;
    }
    bar.hidden = false;
  }

  async function updateEnvPanel() {
    const list = $('envList');
    if (!list) return;
    const b = browserInfo();
    const secure = window.isSecureContext === true && location.protocol !== 'file:';
    const api = !!navigator.bluetooth;
    const framed = window.self !== window.top;
    let adapter = null;
    let btPermission = '';
    let micPermission = '';
    if (api) {
      try { adapter = await navigator.bluetooth.getAvailability(); } catch (e) {}
      try {
        const p = await navigator.permissions.query({ name: 'bluetooth' });
        btPermission = p.state;
      } catch (e) {}
    }
    try {
      const p = await navigator.permissions.query({ name: 'microphone' });
      micPermission = p.state;
    } catch (e) {}

    const rows = [
      [secure ? 'ok' : 'err', secure ? 'Contexto seguro' : 'Contexto NO seguro',
        secure ? (location.protocol === 'https:' ? 'HTTPS activo' : 'localhost / 127.0.0.1') : 'Web Bluetooth exige HTTPS o localhost (no sirve abrir el archivo directamente).'],
      [api ? 'ok' : 'err', api ? 'Web Bluetooth disponible' : 'Web Bluetooth no disponible',
        api ? 'La API del navegador está activa. El permiso real se pide al pulsar «Buscar chip» o «Ver todos».' : 'Este navegador no soporta la API o la bloquea.'],
      [adapter === true ? 'ok' : 'warn',
        adapter === true ? 'Adaptador Bluetooth presente' : 'Adaptador: dato no fiable',
        adapter === true ? 'Comprueba que el Bluetooth del móvil esté encendido.' : 'Android y Windows pueden devolver un falso negativo aunque el Bluetooth funcione. Pulsa «Buscar chip» para comprobarlo de verdad.']
    ];
    if (btPermission) rows.push([btPermission === 'denied' ? 'err' : 'ok', 'Permiso Bluetooth del sitio: ' + btPermission,
      btPermission === 'denied' ? 'Restablécelo en el candado de la barra de direcciones → Permisos.' : 'Chrome pedirá elegir el dispositivo al buscar.']);
    if (micPermission) rows.push([micPermission === 'denied' ? 'warn' : 'ok', 'Micrófono (solo voz): ' + micPermission,
      micPermission === 'denied' ? 'La voz no funcionará hasta permitirlo; el Bluetooth no se ve afectado.' : 'Permiso de micrófono para los comandos de voz.']);
    if (framed) rows.push(['err', 'Abierta dentro de un iframe', 'Abre la URL directamente en Chrome/Edge; algunos contenedores bloquean Bluetooth.']);
    else if (b.webview) rows.push(['err', 'Navegador integrado detectado', 'Abre la URL en Chrome/Edge/Samsung Internet, no dentro de otra app.']);
    else if (b.iOS && !b.iosAlt) rows.push(['err', 'iOS sin Web Bluetooth', 'Safari/Chrome en iPhone usan WebKit. Usa Bluefy, WebBLE o un Android.']);
    else if (b.firefox) rows.push(['err', 'Firefox sin Web Bluetooth', 'Usa Chrome/Edge.']);
    else rows.push(['ok', b.name, 'Navegador identificado.']);

    list.innerHTML = rows.map(([state, label, detail]) => {
      const icon = state === 'ok' ? '✓' : state === 'warn' ? '!' : '×';
      return `<li class="${state}"><span class="env-ico">${icon}</span><span><strong>${label}</strong><small>${detail}</small></span></li>`;
    }).join('');

    const bad = rows.filter(r => r[0] === 'err').length;
    const warn = rows.filter(r => r[0] === 'warn').length;
    const summary = $('envSummary');
    summary.textContent = bad ? bad + (bad === 1 ? ' problema' : ' problemas') : warn ? 'Revisar' : 'Todo listo';
    summary.className = 'env-badge ' + (bad ? 'err' : warn ? 'warn' : 'ok');
    $('envHint').innerHTML = environmentHint(b, secure, api, adapter);
    refreshKnownDevices();
  }

  async function refreshKnownDevices() {
    if (!navigator.bluetooth || typeof navigator.bluetooth.getDevices !== 'function') return;
    try { knownDevices = await navigator.bluetooth.getDevices(); } catch (e) { knownDevices = []; }
  }

  async function writableCharacteristic(service, preferredUuid) {
    let ch = null;
    if (preferredUuid) {
      try { ch = await service.getCharacteristic(preferredUuid); } catch (e) {}
    }
    if (ch && (ch.properties.write || ch.properties.writeWithoutResponse)) return ch;
    let chars = [];
    try { chars = await service.getCharacteristics(); } catch (e) {}
    return chars.find(c => c.properties.writeWithoutResponse) || chars.find(c => c.properties.write) || null;
  }

  function findRememberedDevice() {
    const s = state.settings;
    return knownDevices.find(d => s.lastId && d.id === s.lastId) ||
      knownDevices.find(d => s.lastName && d.name === s.lastName) || null;
  }

  function connectionOptions(mode) {
    const optionalServices = knownServices();
    if (mode === 'all') return { acceptAllDevices: true, optionalServices };
    const filters = NAME_PREFIXES.map(namePrefix => ({ namePrefix }));
    optionalServices.forEach(services => filters.push({ services: [services] }));
    return { filters, optionalServices };
  }

  function setStatus(kind, text) {
    const dot = $('statusDot');
    dot.className = 'status-dot' + (kind === 'connected' || kind === 'demo' ? ' on' : kind === 'connecting' ? ' wait' : kind === 'error' ? ' err' : '');
    $('statusText').textContent = text;
    $('connectStatus').textContent = 'Estado: ' + text;
  }

  function powerFrame(on) {
    const d = state.settings.driver;
    if (d === 'LOTUS_7E') return hexBytes(on ? '7E0404010001FF00EF' : '7E0404000000FF00EF');
    if (d === 'TRIONES_56') return hexBytes(on ? 'CC2333' : 'CC2433');
    return null;
  }
  function rgbFrame(r, g, b) {
    const d = state.settings.driver;
    if (d === 'LOTUS_7E') return [0x7E,0x07,0x05,0x03, r & 255, g & 255, b & 255, 0x10, 0xEF];
    if (d === 'TRIONES_56') return [0x56, r & 255, g & 255, b & 255, 0x00, 0xF0, 0xAA];
    return null;
  }
  function hexBytes(s) {
    const out = [];
    for (let i = 0; i < s.length; i += 2) out.push(parseInt(s.slice(i, i + 2), 16));
    return out;
  }
  function parseCommand(text) {
    const s = String(text || '').trim();
    if (/^[0-9a-fA-F\s]+$/.test(s) && s.replace(/\s/g, '').length % 2 === 0) return hexBytes(s.replace(/\s/g, ''));
    return Array.from(new TextEncoder().encode(s));
  }

  async function writeFrame(bytes) {
    if (!bytes || !bytes.length) return false;
    lastFrame = bytes.map(b => b.toString(16).padStart(2, '0').toUpperCase()).join(' ');
    renderLog();
    if (demo()) return true;
    if (!characteristic) { toast('Sin conexión con el chip'); return false; }
    try {
      const data = new Uint8Array(bytes);
      if (typeof characteristic.writeValueWithoutResponse === 'function') await characteristic.writeValueWithoutResponse(data);
      else await characteristic.writeValue(data);
      return true;
    } catch (e) { toast('Error al escribir: ' + (e.message || e)); return false; }
  }

  async function startSession(dev) {
    device = dev;
    server = await device.gatt.connect();
    await wait(600);

    let service = null, ch = null, usedService = '', lastError = null;
    const services = [...new Set([state.settings.serviceUuid, ...KNOWN_SERVICES].filter(isUuid))];
    for (const uuid of services) {
      try {
        const svc = await server.getPrimaryService(uuid);
        const found = await writableCharacteristic(svc, state.settings.writeUuid);
        if (found) { service = svc; ch = found; usedService = uuid; break; }
      } catch (e) { lastError = lastError || e; }
    }
    if (!ch) {
      try {
        const all = await server.getPrimaryServices();
        for (const svc of all) {
          const found = await writableCharacteristic(svc, '');
          if (found) { service = svc; ch = found; usedService = svc.uuid; break; }
        }
      } catch (e) { lastError = lastError || e; }
    }
    if (!ch) {
      throw lastError || new Error('No se encontró una característica de escritura. Revisa los UUID en Ajustes.');
    }

    characteristic = ch;
    const s = state.settings;
    const changed = usedService && String(usedService).toLowerCase() !== String(s.serviceUuid).toLowerCase();
    if (changed) {
      s.serviceUuid = usedService;
      if (ch.uuid) s.writeUuid = ch.uuid;
    }
    try { if (server.requestMtu) await server.requestMtu(63); } catch (e) {}
    s.lastId = device.id; s.lastName = device.name || s.lastName; save();

    connected = true; connecting = false;
    device.addEventListener('gattserverdisconnected', () => {
      connected = false; connecting = false; characteristic = null;
      setStatus('disconnected', 'Desconectado');
      stopVoice(true);
      render();
    });
    setStatus('connected', 'Conectado a ' + (device.name || 'chip'));
    lastEvent = 'Conectado a ' + (device.name || device.id);
    const p = powerFrame(true); if (p) await writeFrame(p);
    await wait(200);
    const rgb = rgbFrame(...state.channels); if (rgb) await writeFrame(rgb);
    lastEvent = 'Chip encendido y canales sincronizados';
    if (s.voiceAutoListen) startVoice(true);
    render();
    if (changed) toast('Servicio BLE detectado: ' + usedService);
    toast('Conectado: ' + (device.name || 'chip'));
  }

  function connectError(e) {
    const name = e && e.name;
    let msg = (e && e.message) || String(e);
    if (name === 'NotFoundError') msg = 'No se seleccionó ningún chip o ninguno coincidió. Prueba «Ver todos (permiso)»; si está emparejado en Android, pulsa «Olvidar» y desconéctalo de la app nativa.';
    else if (name === 'SecurityError') msg = 'Bluetooth bloqueado por este origen o por un iframe. Abre la app directamente en Chrome/Edge con HTTPS o localhost.';
    else if (name === 'NotAllowedError') msg = 'Permiso Bluetooth denegado o falta el toque del usuario. Pulsa «Buscar chip» de nuevo y permite el dispositivo en el selector.';
    else if (name === 'NetworkError') msg = 'No se pudo conectar: el chip está apagado, lejos o conectado a otra app.';
    else if (name === 'InvalidStateError') msg = 'Bluetooth no disponible. Enciéndelo, concede «Dispositivos cercanos» a Chrome y desempareja el chip de Android.';
    else if (name === 'NotSupportedError') msg = 'El chip no expone GATT o el navegador no lo soporta.';
    else if (name === 'TypeError') msg = 'Opciones de Bluetooth no válidas. Revisa los UUID en Ajustes.';
    setStatus('error', 'Error: ' + msg);
    lastEvent = 'Error Bluetooth: ' + msg;
    toast('No se pudo conectar: ' + msg);
    render();
    updateEnvPanel();
  }

  async function connectChip(mode) {
    mode = mode || 'filtered';
    if (connecting || connected) return;
    if (demo()) { connected = true; setStatus('demo', 'Modo demo (sin chip)'); render(); return; }
    const env = environmentInfo();
    if (!env.api || !env.secure) {
      $('connectOverlay').hidden = false;
      updateEnvPanel();
      const msg = !env.secure
        ? 'Web Bluetooth necesita HTTPS o localhost, no HTTP ni file://'
        : 'Este navegador no soporta Web Bluetooth. Usa Chrome/Edge en Android';
      setStatus('error', msg);
      toast(msg);
      return;
    }
    connecting = true;
    setStatus('connecting', 'Conectando…');
    try {
      let dev = mode === 'last' ? findRememberedDevice() : null;
      if (!dev && mode === 'last') {
        if (!state.settings.lastName) throw new Error('No hay un chip guardado. Usa «Buscar chip» o «Ver todos».');
        dev = await navigator.bluetooth.requestDevice({
          filters: [{ name: state.settings.lastName }],
          optionalServices: knownServices()
        });
      } else if (!dev) {
        dev = await navigator.bluetooth.requestDevice(connectionOptions(mode));
      }
      await startSession(dev);
    } catch (e) {
      connecting = false;
      connectError(e);
    }
  }

  function disconnectChip() {
    try { if (device && device.gatt.connected) device.gatt.disconnect(); } catch (e) {}
    characteristic = null; connected = false;
    setStatus('disconnected', 'Desconectado'); render();
  }

  /* ---------------- Canales / botones ---------------- */
  const busy = new Set();
  const autoOffTimers = new Map();

  async function applyChannel(index, value) {
    index = clamp(index);
    const prev = state.channels[index];
    state.channels[index] = value;
    const ok = await writeFrame(rgbFrame(...state.channels));
    if (ok) {
      state.buttons.forEach((b, i) => { if (b.channel === index) state.buttons[i].isOn = value > 0; });
      save(); render();
    } else state.channels[index] = prev;
    return ok;
  }

  async function setAll(on) {
    const value = on ? 255 : 0;
    const ok = state.settings.driver === 'RAW'
      ? (await Promise.all(state.buttons.map(b => writeFrame(parseCommand(on ? b.onCommand : b.offCommand))))).every(Boolean)
      : await writeFrame(rgbFrame(value, value, value));
    if (ok) {
      state.channels = [value, value, value];
      state.buttons.forEach(b => b.isOn = on);
      autoOffTimers.forEach(t => clearTimeout(t)); autoOffTimers.clear();
      save(); render();
    }
    return ok;
  }

  async function press(btn) {
    if (busy.has(btn.id)) return;
    busy.add(btn.id);
    try {
      const pulse = btn.mode === 'PULSE';
      if (state.settings.driver === 'RAW') {
        const next = pulse ? true : !btn.isOn;
        const ok = await writeFrame(parseCommand(next ? btn.onCommand : btn.offCommand));
        if (ok) setOn(btn.id, next);
        if (ok && pulse) { await wait(Math.max(50, btn.pulseMs || 400)); await writeFrame(parseCommand(btn.offCommand)); setOn(btn.id, false); }
        else if (ok && next && btn.autoOffSeconds > 0) autoOff(btn, -1);
        lastEvent = ok ? `${btn.name}: ${next ? 'ENCENDIDO' : 'APAGADO'}` : 'Error: sin conexión con el chip';
      } else {
        const idx = clamp(btn.channel);
        const next = pulse ? 255 : (state.channels[idx] > 0 ? 0 : 255);
        const ok = await applyChannel(idx, next);
        if (ok && pulse) { await wait(Math.max(50, btn.pulseMs || 400)); await applyChannel(idx, 0); lastEvent = `${btn.name}: pulso completado`; }
        else if (ok && next > 0 && btn.autoOffSeconds > 0) autoOff(btn, idx);
        else if (ok) lastEvent = `${btn.name}: ${next > 0 ? 'ENCENDIDO' : 'APAGADO'}`;
        else lastEvent = 'Error: sin conexión con el chip';
      }
    } finally { busy.delete(btn.id); render(); renderLog(); }
  }

  function autoOff(btn, channel) {
    clearTimeout(autoOffTimers.get(btn.id));
    const t = setTimeout(async () => {
      const ok = channel >= 0
        ? await applyChannel(channel, 0)
        : await writeFrame(parseCommand(btn.offCommand));
      if (ok) { setOn(btn.id, false); lastEvent = `${btn.name}: apagado automático tras ${btn.autoOffSeconds}s`; renderLog(); }
      autoOffTimers.delete(btn.id);
    }, Math.max(1, btn.autoOffSeconds) * 1000);
    autoOffTimers.set(btn.id, t);
  }

  function setOn(id, on) {
    const i = state.buttons.findIndex(b => b.id === id);
    if (i >= 0) { state.buttons[i].isOn = on; save(); render(); }
  }

  /* ---------------- Render ---------------- */
  let editing = false, currentScreen = 'panel';

  function render() {
    const grid = $('buttonGrid');
    grid.innerHTML = '';
    state.buttons.forEach(btn => {
      const tile = document.createElement('div');
      tile.className = 'tile ' + btn.shape.toLowerCase() + (btn.isOn || state.channels[clamp(btn.channel)] > 0 ? ' on' : '');
      tile.style.background = `linear-gradient(145deg, ${colorOf(btn.colorHex)}, ${shade(btn.colorHex)})`;
      tile.innerHTML = `
        ${editing ? `<div class="tools"><button class="del" data-del="${btn.id}" aria-label="Eliminar">${svg('delete')}</button><button data-edit="${btn.id}" aria-label="Editar">${svg('edit')}</button></div>` : `<span class="led"></span>${(btn.isOn || state.channels[clamp(btn.channel)] > 0) ? '<span class="halo"></span>' : ''}`}
        <div class="glyph">${svg(btn.icon)}</div>
        <div class="name">${escapeHtml(btn.name)}</div>
        <div class="state">${(btn.isOn || state.channels[clamp(btn.channel)] > 0) ? 'ENCENDIDO' : 'APAGADO'}</div>`;
      tile.addEventListener('click', e => {
        if (e.target.closest('[data-del]')) return;
        if (e.target.closest('[data-edit]')) { openEditor(btn.id); return; }
        if (editing) openEditor(btn.id); else press(btn);
      });
      grid.appendChild(tile);
    });
    if (editing) {
      const add = document.createElement('div');
      add.className = 'tile add-tile';
      add.innerHTML = svg('add') + '<span>Añadir salida</span>';
      add.addEventListener('click', () => openEditor(null));
      grid.appendChild(add);
    }
    $('outputCount').textContent = state.buttons.length + ' salidas';
    $('editHint').hidden = !editing;
    const qc = $('quickConnectCard');
    if (qc) qc.hidden = connected || demo();
    $('editMenuLabel').textContent = editing ? 'Terminar edición' : 'Editar botones';
    $('editMenuIcon').innerHTML = svg(editing ? 'check' : 'edit');
    renderSchedules();
    renderSettings();
    renderLog();
  }

  function shade(hex) {
    const c = colorOf(hex).slice(1);
    const n = parseInt(c, 16);
    const f = v => Math.round(v * .55).toString(16).padStart(2, '0');
    return '#' + f((n >> 16) & 255) + f((n >> 8) & 255) + f(n & 255);
  }
  const escapeHtml = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

  function renderLog() { $('lastEvent').textContent = lastEvent; $('lastFrame').textContent = lastFrame; }

  function renderSchedules() {
    const list = $('scheduleList'); list.innerHTML = '';
    if (!state.schedules.length) { list.innerHTML = '<p class="muted small">No hay horarios todavía.</p>'; return; }
    state.schedules.forEach(sc => {
      const row = document.createElement('div');
      row.className = 'list-row' + (sc.enabled ? '' : ' off');
      const days = (sc.days || []).slice().sort().map(d => ['L','M','X','J','V','S','D'][d - 1]).join('');
      row.innerHTML = `<div class="grow"><strong>${escapeHtml(sc.name)}</strong><small>${String(sc.hour).padStart(2,'0')}:${String(sc.minute).padStart(2,'0')} · ${sc.action === 'ON' ? 'Encender' : 'Apagar'} · canal ${sc.channel + 1} · ${days}</small></div>
        <button class="btn small" data-toggle="${sc.id}">${sc.enabled ? 'Activo' : 'Off'}</button>
        <button class="btn small" data-edit="${sc.id}">✎</button>`;
      row.querySelector('[data-toggle]').onclick = () => { sc.enabled = !sc.enabled; save(); renderSchedules(); };
      row.querySelector('[data-edit]').onclick = () => openSchedule(sc.id);
      list.appendChild(row);
    });
  }

  function renderSettings() {
    const s = state.settings;
    $('driverSel').value = s.driver;
    $('serviceUuid').value = s.serviceUuid;
    $('writeUuid').value = s.writeUuid;
    $('demoMode').checked = s.demoMode;
    $('autoConnect').checked = s.autoConnect;
    $('voiceAutoListen').checked = s.voiceAutoListen;
    $('voiceAutoListenSettings').checked = s.voiceAutoListen;
  }

  /* ---------------- Navegación ---------------- */
  function showScreen(name) {
    currentScreen = name;
    ['panel','voice','schedules','settings'].forEach(n => { $('screen-' + n).hidden = n !== name; });
    document.querySelectorAll('.bottomnav button').forEach(b => b.classList.toggle('active', b.dataset.nav === name));
    $('dropdown').hidden = true;
    window.scrollTo(0, 0);
  }

  function decorateIcons() {
    document.querySelectorAll('.mi').forEach(el => {
      const key = el.textContent.trim().toLowerCase();
      const map = { 'bluetooth / conectar':'bluetooth', 'editar botones':'edit', 'terminar edición':'check',
        'comandos de voz':'mic', 'horarios':'schedule', 'ajustes':'settings', 'panel':'home', 'voz':'mic' };
      el.innerHTML = svg(map[key] || key);
    });
    $('menuBtn').innerHTML = svg('settings');
  }

  /* ---------------- Editor de botón ---------------- */
  let editingId = null, editIcon = 'power', editShape = 'ROUNDED', editMode = 'LATCH';

  function pickChip(container, value, onPick) {
    container.querySelectorAll('button').forEach(b => b.classList.toggle('sel', b.dataset.v === value));
    container.onclick = e => { const b = e.target.closest('button'); if (!b) return; onPick(b.dataset.v); pickChip(container, b.dataset.v, onPick); };
  }

  function openEditor(id) {
    editingId = id;
    const b = id ? state.buttons.find(x => x.id === id) : {
      id: uid(), name:'Nuevo relé', voiceName:'', icon:'power', colorHex:'#CDA161', shape:'ROUNDED',
      channel: state.buttons.length % CH, mode:'LATCH', pulseMs:400, autoOffSeconds:0, onCommand:'1', offCommand:'0', isOn:false
    };
    $('editorTitle').textContent = id ? 'Editar salida' : 'Nueva salida';
    $('edName').value = b.name; $('edVoice').value = b.voiceName || '';
    $('edColor').value = colorOf(b.colorHex);
    $('edPulse').value = b.pulseMs; $('edAutoOff').value = b.autoOffSeconds;
    $('edChannel').value = String(b.channel);
    $('edOnCmd').value = b.onCommand; $('edOffCmd').value = b.offCommand;
    editIcon = b.icon; editShape = b.shape; editMode = b.mode;
    const picker = $('iconPicker'); picker.innerHTML = '';
    ICON_LABELS.forEach(([key, label]) => {
      const btn = document.createElement('button');
      btn.title = label; btn.dataset.k = key; btn.innerHTML = svg(key);
      if (key === editIcon) btn.classList.add('sel');
      btn.onclick = () => { editIcon = key; picker.querySelectorAll('button').forEach(x => x.classList.toggle('sel', x === btn)); };
      picker.appendChild(btn);
    });
    pickChip($('shapePicker'), editShape, v => editShape = v);
    pickChip($('modePicker'), editMode, v => editMode = v);
    $('editorOverlay').hidden = false;
  }

  function saveEditor() {
    const b = {
      id: editingId || uid(), name: $('edName').value.trim() || 'Nuevo relé',
      voiceName: $('edVoice').value.trim(), icon: editIcon, colorHex: $('edColor').value,
      shape: editShape, channel: clamp($('edChannel').value), mode: editMode,
      pulseMs: Math.max(50, Number($('edPulse').value) || 400),
      autoOffSeconds: Math.max(0, Number($('edAutoOff').value) || 0),
      onCommand: $('edOnCmd').value.trim() || '1', offCommand: $('edOffCmd').value.trim() || '0',
      isOn: false
    };
    const i = state.buttons.findIndex(x => x.id === b.id);
    if (i >= 0) state.buttons[i] = b; else state.buttons.push(b);
    save(); $('editorOverlay').hidden = true; render(); toast('Botón «' + b.name + '» guardado');
  }

  /* ---------------- Horarios ---------------- */
  const DAY_LABELS = ['','L','M','X','J','V','S','D'];
  let editingScheduleId = null, schDays = new Set([1,2,3,4,5,6,7]);

  function openSchedule(id) {
    editingScheduleId = id;
    const sc = id ? state.schedules.find(x => x.id === id) : null;
    $('scheduleTitle').textContent = sc ? 'Editar horario' : 'Nuevo horario';
    $('schName').value = sc ? sc.name : 'Horario';
    $('schHour').value = sc ? sc.hour : 8;
    $('schMinute').value = sc ? sc.minute : 0;
    $('schChannel').value = String(sc ? sc.channel : 0);
    $('schAction').value = sc ? sc.action : 'ON';
    schDays = new Set(sc ? sc.days : [1,2,3,4,5,6,7]);
    renderDayChips();
    $('schDelete').hidden = !sc;
    $('scheduleOverlay').hidden = false;
  }
  function renderDayChips() {
    const c = $('schDays'); c.innerHTML = '';
    for (let d = 1; d <= 7; d++) {
      const b = document.createElement('button');
      b.textContent = DAY_LABELS[d]; b.dataset.v = String(d);
      b.classList.toggle('sel', schDays.has(d));
      b.onclick = () => { schDays.has(d) ? schDays.delete(d) : schDays.add(d); renderDayChips(); };
      c.appendChild(b);
    }
  }
  function saveSchedule() {
    const sc = {
      id: editingScheduleId || uid(), name: $('schName').value.trim() || 'Horario',
      hour: Math.max(0, Math.min(23, Number($('schHour').value) || 0)),
      minute: Math.max(0, Math.min(59, Number($('schMinute').value) || 0)),
      channel: clamp($('schChannel').value), action: $('schAction').value,
      days: Array.from(schDays).sort(), enabled: true
    };
    const i = state.schedules.findIndex(x => x.id === sc.id);
    if (i >= 0) { sc.enabled = state.schedules[i].enabled; state.schedules[i] = sc; } else state.schedules.push(sc);
    save(); $('scheduleOverlay').hidden = true; renderSchedules(); toast('Horario guardado');
  }

  const fired = new Set();
  setInterval(() => {
    if (!state.schedules.length) return;
    const now = new Date();
    const day = now.getDay() || 7;
    const key = `${now.getFullYear()}-${now.getMonth()}-${now.getDate()}-${now.getHours()}-${now.getMinutes()}`;
    Array.from(fired).forEach(k => { if (!k.endsWith('|' + key)) fired.delete(k); });
    state.schedules.filter(sc => sc.enabled && sc.hour === now.getHours() && sc.minute === now.getMinutes() && (sc.days || []).includes(day))
      .forEach(sc => {
        const fk = sc.id + '|' + key;
        if (fired.has(fk)) return; fired.add(fk);
        const on = sc.action === 'ON';
        if (state.settings.driver === 'RAW') {
          const target = state.buttons.find(b => b.channel === sc.channel);
          if (target) writeFrame(parseCommand(on ? target.onCommand : target.offCommand));
        } else applyChannel(sc.channel, on ? 255 : 0);
        lastEvent = `Horario «${sc.name}»: ${on ? 'Encender' : 'Apagar'}`; renderLog();
      });
  }, 10000);

  /* ---------------- Voz ---------------- */
  let recognition = null, continuousActive = false;
  const SR = () => window.SpeechRecognition || window.webkitSpeechRecognition;

  const normalize = s => String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const words = s => normalize(s).split(/[^a-z0-9]+/).filter(Boolean);

  function handleVoice(spoken) {
    const text = normalize(spoken);
    $('voiceLastText').textContent = spoken;
    const allOff = /(apagar|apaga|apague|apagado|desactivar|desactiva|apagando)\s+(todo|todos|todas|los\s+todos|todo\s+el\s+sistema)/.test(text);
    const allOn = /(encender|enciende|activar|activa|prender|prende)\s+(todo|todos|todas)/.test(text);
    if (allOff || allOn) {
      setAll(allOn);
      $('voiceLastMatch').textContent = 'Todos los canales';
      lastEvent = `Voz: ${allOn ? 'ENCENDIDOS' : 'APAGADOS'} los 3 canales`; renderLog(); return;
    }
    const ON = ['encender','enciende','encendido','activar','activa','prender','prende','abrir','abre','conectar'];
    const OFF = ['apagar','apaga','apagado','apague','desactivar','desactiva','cerrar','cierra','detener','para'];
    const action = ON.some(w => text.includes(w)) ? 'ON' : OFF.some(w => text.includes(w)) ? 'OFF' : null;
    const stop = new Set(['la','el','las','los','de','del','un','una','unos','unas','por','favor','al']);
    const spokenWords = words(text).filter(w => w.length > 1 && !stop.has(w));
    let best = null, bestHits = 0, bestLen = 0;
    state.buttons.forEach(b => {
      const alias = words(b.voiceName || b.name).filter(w => w.length > 1 && !stop.has(w));
      if (!alias.length) return;
      const hits = alias.filter(w => spokenWords.includes(w)).length;
      if (hits > 0 && (hits > bestHits || (hits === bestHits && alias.length > bestLen))) { best = b; bestHits = hits; bestLen = alias.length; }
    });
    if (!best) { $('voiceLastMatch').textContent = 'No encontré ese equipo'; lastEvent = `Voz: no reconocí «${spoken}»`; renderLog(); return; }
    $('voiceLastMatch').textContent = best.name;
    const idx = clamp(best.channel);
    const turnOn = action === 'ON' ? true : action === 'OFF' ? false : state.channels[idx] <= 0;
    if (state.settings.driver === 'RAW') writeFrame(parseCommand(turnOn ? best.onCommand : best.offCommand));
    else applyChannel(idx, turnOn ? 255 : 0);
    lastEvent = `Voz: ${best.name} ${turnOn ? 'ENCENDIDO' : 'APAGADO'}`; renderLog();
  }

  function startVoice(continuous) {
    const R = SR();
    if (!R) { toast('Reconocimiento de voz no disponible en este navegador'); return; }
    if (recognition && continuousActive === continuous) return;
    stopVoice();
    try {
      recognition = new R();
      recognition.lang = 'es-ES';
      recognition.continuous = !!continuous;
      recognition.interimResults = true;
      continuousActive = !!continuous;
      recognition.onstart = () => { $('voiceState').textContent = continuous ? 'Escucha continua activa' : 'Escuchando…'; $('micBtn').classList.add('listening'); };
      recognition.onresult = e => {
        let txt = '', final = '';
        for (let i = e.resultIndex; i < e.results.length; i++) {
          const part = e.results[i][0].transcript;
          txt += part; if (e.results[i].isFinal) final += part;
        }
        $('voicePartial').textContent = txt || '—';
        if (final.trim()) handleVoice(final.trim());
      };
      recognition.onerror = e => { $('voiceState').textContent = 'Error: ' + e.error; if (continuous && continuousActive) setTimeout(restart, 1200); };
      recognition.onend = () => {
        $('micBtn').classList.remove('listening');
        if (continuous && continuousActive) { $('voiceState').textContent = 'Reiniciando escucha…'; setTimeout(restart, 800); }
        else { $('voiceState').textContent = 'Micrófono detenido'; continuousActive = false; }
      };
      recognition.start();
      showScreen('voice');
    } catch (e) { toast('No se pudo iniciar el micrófono: ' + (e.message || e)); }
  }
  function restart() { if (continuousActive) { try { recognition.start(); } catch (e) {} } }
  function stopVoice(silent) {
    continuousActive = false;
    if (recognition) { try { recognition.stop(); } catch (e) {} recognition = null; }
    $('micBtn').classList.remove('listening');
    $('voiceState').textContent = 'Micrófono detenido';
    if (!silent) toast('Micrófono detenido');
  }

  /* ---------------- Toast ---------------- */
  let toastTimer;
  function toast(msg) {
    const t = $('toast'); t.textContent = msg; t.hidden = false;
    clearTimeout(toastTimer); toastTimer = setTimeout(() => t.hidden = true, 2800);
  }

  /* ---------------- Eventos ---------------- */
  function bind() {
    $('menuBtn').onclick = () => { const d = $('dropdown'); d.hidden = !d.hidden; $('menuBtn').setAttribute('aria-expanded', String(!d.hidden)); };
    document.addEventListener('click', e => {
      if (!e.target.closest('.menu-wrap')) { $('dropdown').hidden = true; }
    });
    $('dropdown').addEventListener('click', e => {
      const btn = e.target.closest('button[data-action]'); if (!btn) return;
      const a = btn.dataset.action; $('dropdown').hidden = true;
      if (a === 'connect') { $('connectOverlay').hidden = false; updateEnvPanel(); }
      if (a === 'edit') { editing = !editing; render(); toast(editing ? 'Modo edición activado' : 'Modo edición desactivado'); }
      if (a === 'voice') showScreen('voice');
      if (a === 'schedules') showScreen('schedules');
      if (a === 'settings') showScreen('settings');
    });
    document.querySelectorAll('.bottomnav button').forEach(b => b.onclick = () => showScreen(b.dataset.nav));

    $('quickConnectBtn').onclick = () => connectChip('all');
    $('quickDiagnoseBtn').onclick = () => { $('connectOverlay').hidden = false; updateEnvPanel(); };
    $('scanBtn').onclick = () => connectChip('filtered');
    $('scanAllBtn').onclick = () => connectChip('all');
    $('reconnectBtn').onclick = () => connectChip('last');
    $('envRefreshBtn').onclick = () => updateEnvPanel();
    $('closeConnectBtn').onclick = () => $('connectOverlay').hidden = true;

    $('editorBack').onclick = () => $('editorOverlay').hidden = true;
    $('editorSave').onclick = saveEditor;

    $('addScheduleBtn').onclick = () => openSchedule(null);
    $('schSave').onclick = saveSchedule;
    $('schCancel').onclick = () => $('scheduleOverlay').hidden = true;
    $('schDelete').onclick = () => {
      if (editingScheduleId) { state.schedules = state.schedules.filter(x => x.id !== editingScheduleId); save(); renderSchedules(); }
      $('scheduleOverlay').hidden = true;
    };

    $('micBtn').onclick = () => { if (continuousActive || $('micBtn').classList.contains('listening')) stopVoice(); else startVoice(false); };
    $('voiceAutoListen').onchange = e => { state.settings.voiceAutoListen = e.target.checked; $('voiceAutoListenSettings').checked = e.target.checked; save(); if (e.target.checked && (connected || demo())) startVoice(true); else stopVoice(); };
    $('voiceAutoListenSettings').onchange = e => { $('voiceAutoListen').checked = e.target.checked; $('voiceAutoListen').onchange({ target:{ checked:e.target.checked } }); };
    $('voiceTestBtn').onclick = () => { const v = $('voiceInput').value.trim(); if (v) handleVoice(v); };
    $('voiceInput').addEventListener('keydown', e => { if (e.key === 'Enter') $('voiceTestBtn').click(); });

    const bindSettings = (id, key) => { $(id).onchange = e => { state.settings[key] = e.target.value; save(); if (key === 'driver') { state.channels = [0,0,0]; state.buttons.forEach(b => b.isOn = false); render(); toast('Protocolo cambiado: ' + e.target.selectedOptions[0].text); } }; };
    bindSettings('driverSel', 'driver');
    bindSettings('serviceUuid', 'serviceUuid');
    bindSettings('writeUuid', 'writeUuid');
    ['demoMode','autoConnect'].forEach((id, i) => {
      $(id).onchange = e => { state.settings[i === 0 ? 'demoMode' : 'autoConnect'] = e.target.checked; save(); if (i === 0 && e.target.checked) { disconnectChip(); setStatus('demo','Modo demo (sin chip)'); } render(); };
    });
    $('forgetBtn').onclick = () => { state.settings.lastId = ''; state.settings.lastName = ''; save(); toast('Chip olvidado'); };
    $('resetBtn').onclick = () => { if (confirm('¿Restablecer botones, horarios y ajustes?')) { localStorage.removeItem(KEY); location.reload(); } };

    if ('serviceWorker' in navigator && location.protocol !== 'file:') {
      const hadController = !!navigator.serviceWorker.controller;
      let refreshing = false;
      navigator.serviceWorker.addEventListener('controllerchange', () => {
        if (!hadController || refreshing) return;
        refreshing = true;
        location.reload();
      });
      navigator.serviceWorker.register('sw.js')
        .then(reg => reg.update && reg.update())
        .catch(() => {});
    }
  }

  /* ---------------- Inicio ---------------- */
  bind();
  decorateIcons();
  render();
  checkEnvironmentBanner();
  const env = environmentInfo();
  if (!env.secure) setStatus('error', 'Bluetooth requiere HTTPS o localhost');
  else if (!env.api && env.webview) setStatus('error', 'Abre en Chrome o Edge (WebView sin Bluetooth)');
  else if (!env.api && env.iOS && !env.iosAlt) setStatus('error', 'iPhone/iPad sin Bluetooth: usa Bluefy');
  else if (!env.api) setStatus('error', 'Web Bluetooth no disponible en este navegador');
  else if (state.settings.lastName) setStatus('disconnected', 'Último chip: ' + state.settings.lastName + ' · toca Conectar');
  else setStatus('disconnected', 'Sin conectar');
})();
