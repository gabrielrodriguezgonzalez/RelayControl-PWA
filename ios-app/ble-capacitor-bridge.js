/* Puente Web Bluetooth -> Capacitor Bluetooth LE para iOS.
   Carga este script antes de app.js dentro de la app Capacitor.
   No hace nada fuera de Capacitor nativo. */
(function () {
  'use strict';
  var Cap = window.Capacitor;
  if (!Cap || !Cap.isNativePlatform || !Cap.isNativePlatform()) return;
  var Plugins = Cap.Plugins || {};
  var Ble = Plugins.BluetoothLe;
  if (!Ble) { console.warn('[BLE bridge] BluetoothLe plugin no disponible'); return; }

  var fullUuid = function (u) {
    u = String(u || '').toLowerCase().trim();
    if (/^[0-9a-f]{4}$/.test(u)) return '0000' + u + '-0000-1000-8000-00805f9b34fb';
    if (/^[0-9a-f]{8}$/.test(u)) return u + '-0000-1000-8000-00805f9b34fb';
    return u;
  };
  var sameUuid = function (a, b) { return fullUuid(a) === fullUuid(b); };
  var toBytes = function (value) {
    if (value instanceof ArrayBuffer) return new Uint8Array(value);
    if (ArrayBuffer.isView(value)) return new Uint8Array(value.buffer, value.byteOffset, value.byteLength);
    return new Uint8Array(Array.from(value || []));
  };
  var toDataView = function (value) {
    var bytes = toBytes(value);
    return new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  };

  var state = { devices: {} }; // deviceId -> {id,name,services,connected,listeners}

  function makeCharacteristic(deviceId, serviceUuid, c) {
    var uuid = fullUuid(c.uuid);
    var props = c.properties || {};
    var hasWrite = !!(props.write || props.writeWithoutResponse || props.writeWithoutResponse === undefined);
    return {
      uuid: uuid,
      properties: {
        write: !!props.write,
        writeWithoutResponse: !!props.writeWithoutResponse || !!props.write,
        read: !!props.read,
        notify: !!props.notify,
        indicate: !!props.indicate
      },
      async writeValue(value) { return this.writeValueWithoutResponse(value); },
      async writeValueWithResponse(value) {
        await Ble.write({ deviceId: deviceId, service: fullUuid(serviceUuid), characteristic: uuid, value: toDataView(value) });
      },
      async writeValueWithoutResponse(value) {
        try {
          await Ble.writeWithoutResponse({ deviceId: deviceId, service: fullUuid(serviceUuid), characteristic: uuid, value: toDataView(value) });
        } catch (e) {
          await Ble.write({ deviceId: deviceId, service: fullUuid(serviceUuid), characteristic: uuid, value: toDataView(value) });
        }
      }
    };
  }

  function makeService(deviceId, service) {
    var uuid = fullUuid(service.uuid);
    var chars = (service.characteristics || []).map(function (c) { return makeCharacteristic(deviceId, uuid, c); });
    return {
      uuid: uuid,
      async getCharacteristic(charUuid) {
        var c = chars.find(function (x) { return sameUuid(x.uuid, charUuid); });
        if (c) return c;
        // refrescar por si no venían características
        var all = await this.getCharacteristics();
        c = all.find(function (x) { return sameUuid(x.uuid, charUuid); });
        if (!c) throw new Error('Characteristic not found: ' + charUuid);
        return c;
      },
      async getCharacteristics() {
        try {
          var fresh = await Ble.getServices({ deviceId: deviceId });
          var svc = (fresh.services || []).find(function (s) { return sameUuid(s.uuid, uuid); });
          if (svc && svc.characteristics && svc.characteristics.length) {
            chars = svc.characteristics.map(function (c) { return makeCharacteristic(deviceId, uuid, c); });
          }
        } catch (e) {}
        return chars;
      }
    };
  }

  function makeDevice(dev) {
    var id = dev.deviceId || dev.id;
    var name = dev.name || dev.localName || '';
    var rec = state.devices[id] || { id: id, name: name, connected: false, listeners: {}, services: [] };
    rec.name = name || rec.name;
    state.devices[id] = rec;

    var gatt = {
      get connected() { return !!rec.connected; },
      async connect() {
        await Ble.connect({ deviceId: id, onDisconnect: function () {
          rec.connected = false;
          (rec.listeners.gattserverdisconnected || []).forEach(function (fn) { try { fn(); } catch (e) {} });
        } });
        rec.connected = true;
        return gatt;
      },
      disconnect() {
        Ble.disconnect({ deviceId: id }).catch(function () {});
        rec.connected = false;
      },
      async getPrimaryService(serviceUuid) {
        var services = await this.getPrimaryServices();
        var svc = services.find(function (s) { return sameUuid(s.uuid, serviceUuid); });
        if (!svc) throw new Error('Service not found: ' + serviceUuid);
        return svc;
      },
      async getPrimaryServices() {
        var res = await Ble.getServices({ deviceId: id });
        rec.services = (res.services || []).map(function (s) { return makeService(id, s); });
        return rec.services;
      },
      async requestMtu(mtu) {
        // Algunos chips lo necesitan; si el plugin soporta requestMtu, se usa.
        if (Ble.requestMtu) try { await Ble.requestMtu({ deviceId: id, mtu: mtu }); } catch (e) {}
        return mtu;
      }
    };

    return {
      id: id,
      name: rec.name,
      gatt: gatt,
      addEventListener: function (type, fn) {
        rec.listeners[type] = rec.listeners[type] || [];
        rec.listeners[type].push(fn);
      },
      removeEventListener: function (type, fn) {
        rec.listeners[type] = (rec.listeners[type] || []).filter(function (f) { return f !== fn; });
      }
    };
  }

  function matchesFilter(dev, filter) {
    if (!filter) return true;
    var name = dev.name || dev.localName || '';
    if (filter.name && name !== filter.name) return false;
    if (filter.namePrefix && name.indexOf(filter.namePrefix) !== 0) return false;
    if (filter.services && filter.services.length) {
      var uuids = (dev.serviceUuids || dev.uuids || []).map(fullUuid);
      var ok = filter.services.some(function (s) { return uuids.indexOf(fullUuid(s)) !== -1; });
      if (!ok) return false;
    }
    return true;
  }

  navigator.bluetooth = {
    async getAvailability() {
      try {
        if (Ble.isEnabled) {
          var r = await Ble.isEnabled();
          return !!(r && r.value !== undefined ? r.value : r);
        }
      } catch (e) {}
      return true;
    },
    async getDevices() {
      return Object.keys(state.devices).map(function (id) { return makeDevice(state.devices[id]); });
    },
    async requestDevice(options) {
      options = options || {};
      await Ble.initialize({ androidNeverForLocation: true }).catch(function () {});
      // Permiso/encendido: el plugin iOS muestra su prompt de Bluetooth al inicializar/escanear.
      if (Ble.requestLEScan) {
        var filters = options.filters || [];
        var acceptAll = !!options.acceptAllDevices;
        var found = null;
        await new Promise(function (resolve, reject) {
          var timer = setTimeout(async function () {
            try { await Ble.stopLEScan(); } catch (e) {}
            if (found) resolve(found); else reject(Object.assign(new Error('No se seleccionó ningún dispositivo'), { name: 'NotFoundError' }));
          }, 12000);
          Ble.requestLEScan({ allowDuplicates: false }, function (result) {
            var dev = result.device || result;
            var ok = acceptAll || !filters.length || filters.some(function (f) { return matchesFilter(dev, f); });
            if (!ok) return;
            found = dev;
            clearTimeout(timer);
            Ble.stopLEScan().catch(function () {});
            resolve(found);
          }).catch(function (e) {
            clearTimeout(timer);
            reject(e);
          });
        }).then(function (dev) { found = dev; });
        if (!found) throw Object.assign(new Error('No se seleccionó ningún dispositivo'), { name: 'NotFoundError' });
        var device = makeDevice(found);
        state.devices[device.id] = { id: device.id, name: device.name, connected: false, listeners: {}, services: [] };
        return device;
      }
      // Fallback simple: requestDevice nativo del plugin si existe.
      if (Ble.requestDevice) {
        var dev2 = await Ble.requestDevice({ services: (options.filters || []).flatMap(function (f) { return f.services || []; }).map(fullUuid), optionalServices: (options.optionalServices || []).map(fullUuid), namePrefix: (options.filters || []).find(function (f) { return f.namePrefix; })?.namePrefix });
        var device2 = makeDevice(dev2.device || dev2);
        state.devices[device2.id] = { id: device2.id, name: device2.name, connected: false, listeners: {}, services: [] };
        return device2;
      }
      throw new Error('Bluetooth LE plugin no soporta escaneo en esta plataforma');
    }
  };

  console.log('[BLE bridge] navigator.bluetooth instalado para Capacitor iOS');
})();
