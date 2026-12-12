/*
 * Casa María Madre – App de Menús · Capa de datos (A1 · versión 0.3.0)
 * Único módulo que conoce dónde se guardan los datos (localStorage hoy; puente remoto en A2).
 */
(function () {
  'use strict';

  var FORMATO = 'mm-menus';
  var VERSION_DATOS = 3;
  var COLECCIONES = [
    'ajustes', 'ingredientes', 'platos', 'menus', 'eventos',
    'servicios', 'comensales', 'compras', 'extras', 'carteles', 'sugerencias'
  ];
  var PREFIJOS_ID = {
    ajustes: 'aj', ingredientes: 'i', platos: 'p', menus: 'm', eventos: 'e',
    servicios: 's', comensales: 'k', compras: 'c', extras: 'x', carteles: 'cartel', sugerencias: 'g'
  };

  var AJUSTES_DEFECTO = {
    'compra.margen': 10,
    'racion.adulto': 1,
    'racion.nino58': 0.5,
    'racion.nino04': 0,
    'eventos.margenBloqueo': 2,
    'plazo.turnos': 'dom',
    'plazo.menu': 'lun',
    'plazo.pedidos': 'lun',
    'plazo.cierre': 'mar',
    'plazo.margenMinimo': 2
  };

  function prefijo() {
    return (window.CONFIG && window.CONFIG.PREFIJO) || 'menuspru-';
  }
  function claveDatos() { return prefijo() + 'v2'; }
  function claveV1() { return prefijo() + 'demo-v1'; }
  function claveRespaldo() { return prefijo() + 'respaldo'; }
  function claveCola() { return prefijo() + 'cola'; }

  var D = null;
  var memoria = null;
  var cola = [];
  var historialColaSesion = [];

  function clonar(v) {
    return v === undefined ? undefined : JSON.parse(JSON.stringify(v));
  }
  function ahora() { return new Date().toISOString(); }

  function asegurarDispositivo(d) {
    d = d || D;
    d.meta = d.meta || {};
    if (!d.meta.dispositivo) {
      d.meta.dispositivo = { id: Math.random().toString(36).slice(2, 7), nombre: '' };
    }
    return d.meta.dispositivo;
  }

  function autorActual() {
    var disp = asegurarDispositivo();
    return (disp.nombre && disp.nombre.trim()) ? disp.nombre.trim() : disp.id;
  }

  function nuevoId(pref) {
    var disp = D ? asegurarDispositivo() : { id: Math.random().toString(36).slice(2, 7) };
    return (pref || 'r') + '-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6) + disp.id;
  }

  function tocar(o, porQuien) {
    o.mod = ahora();
    o.por = porQuien || autorActual();
    if (o.borrado == null) o.borrado = false;
    return o;
  }

  function idServicio(eid, fecha, turno) { return 's-' + eid + '-' + fecha + '-' + turno; }
  function idCompra(eid, iid) { return 'c-' + eid + '-' + iid; }

  // =====================================================================
  // MIGRACIONES (formato 1 → 2 → 3; nunca se borra nada)
  // =====================================================================
  function migrar(entrada) {
    if (!entrada) return null;
    var d = clonar(entrada);
    if (d.formato === 'mm-menus-copia' && d.datos) d = d.datos;
    if (d.estancias) d = desdeV1(d);
    if (d.formato !== FORMATO) {
      throw new Error('El archivo no es una copia de la app de menús.');
    }
    if (!d.version || d.version < 3) {
      d = migrar2a3(d);
    }
    return completar(d);
  }

  function desdeV1(v) {
    var T = ahora(), POR = 'migrado';
    var mapa = {};
    function nid(viejo) {
      if (mapa[viejo]) return mapa[viejo];
      mapa[viejo] = /^[a-z]\d+$/.test(viejo) ? 'd-' + viejo : viejo;
      return mapa[viejo];
    }
    function r(o) { o.mod = T; o.por = POR; o.borrado = false; return o; }
    function mapPlatos(ps) {
      var o = {};
      ['primero', 'segundo', 'postre'].forEach(function (c) { o[c] = ((ps || {})[c] || []).map(nid); });
      return o;
    }
    var n = {
      formato: FORMATO, version: 2,
      meta: { dispositivo: null, ultimaCopia: '', copiaRecomendada: true, margen: 10, registro: [] },
      modalidades: v.modalidades || [], propios: v.propios || [],
      ingredientes: (v.ingredientes || []).map(function (i) {
        return r({ id: nid(i.id), nombre: i.nombre, unidad: i.unidad, categoria: i.categoria, alergenos: i.alergenos || [] });
      }),
      platos: (v.platos || []).map(function (p) {
        return r({
          id: nid(p.id), nombre: p.nombre, tipo: p.tipo, familia: '', estado: p.estado,
          comentario: p.comentario || '', notas: p.notas || '',
          ingredientes: (p.ingredientes || []).map(function (x) { return { ing: nid(x.ing), cant: x.cant }; })
        });
      }),
      menus: (v.menus || []).map(function (m) {
        return r({ id: nid(m.id), nombre: m.nombre, modalidad: m.modalidad, platos: mapPlatos(m.platos) });
      }),
      eventos: [], comensales: [], servicios: [], compras: [], extras: [], carteles: [],
      sugerencias: (v.sugerencias || []).map(function (s) {
        return r({ id: nid(s.id), fecha: s.fecha, texto: s.texto, hecho: !!s.hecho });
      })
    };
    (v.estancias || []).forEach(function (e) {
      var eid = nid(e.id);
      n.eventos.push(r({
        id: eid, gestorId: '', grupo: e.grupo, tipo: 'Alojamiento', entrada: e.entrada, salida: e.salida,
        personas: e.personas, estado: 'Confirmada', observaciones: e.obs || '', origen: 'migrado',
        visto: { entrada: e.entrada, salida: e.salida, personas: e.personas, estado: 'Confirmada' }
      }));
      (e.comensales || []).forEach(function (c) {
        n.comensales.push(r({ id: 'k-' + eid + '-' + c.cod, evento: eid, cod: c.cod, alergias: c.alergias || [], origen: 'mano' }));
      });
    });
    (v.servicios || []).forEach(function (s) {
      var eid = nid(s.estancia);
      n.servicios.push(r({
        id: idServicio(eid, s.fecha, s.turno), evento: eid, fecha: s.fecha, turno: s.turno, modalidad: s.modalidad || '',
        platos: mapPlatos(s.platos),
        especiales: (s.especiales || []).map(function (x) { return { comensal: x.comensal, platos: (x.platos || []).map(nid) }; }),
        revisarEsp: false, foto: null
      }));
    });
    Object.keys(v.compras || {}).forEach(function (eid) {
      var c = v.compras[eid];
      Object.keys(c).forEach(function (iid) {
        n.compras.push(r({
          id: idCompra(nid(eid), nid(iid)), evento: nid(eid), ing: nid(iid),
          despensa: '', ajuste: c[iid].ajuste || '', hecho: !!c[iid].hecho, nota: '', marcaRecibida: ''
        }));
      });
    });
    return n;
  }

  /** Migración 2 → 3: pasa margen a Ajustes, normaliza comensales y horaConfirmada sin borrar ningún dato. */
  function migrar2a3(d) {
    var T = ahora();
    d.ajustes = d.ajustes || [];
    var tieneMargen = d.ajustes.some(function (a) { return a && a.id === 'compra.margen' && !a.borrado; });
    if (!tieneMargen && d.meta && d.meta.margen != null) {
      d.ajustes.push({
        id: 'compra.margen',
        valor: Number(d.meta.margen),
        mod: T,
        por: 'migrado',
        borrado: false
      });
    }
    (d.eventos || []).forEach(function (e) {
      if (e.horaConfirmada == null) e.horaConfirmada = true;
      if (e.horaEntrada == null) e.horaEntrada = '';
      if (e.horaSalida == null) e.horaSalida = '';
      if (e.visto) {
        if (e.visto.horaConfirmada == null) e.visto.horaConfirmada = e.horaConfirmada;
        if (e.visto.horaEntrada == null) e.visto.horaEntrada = e.horaEntrada;
        if (e.visto.horaSalida == null) e.visto.horaSalida = e.horaSalida;
      }
    });
    (d.comensales || []).forEach(function (c) {
      if (c.origen === 'manual') c.origen = 'mano';
      else if (c.origen === 'obs') c.origen = 'gestor';
      if (c.otras == null) c.otras = '';
    });
    d.version = VERSION_DATOS;
    return d;
  }

  function completar(d) {
    d.formato = FORMATO;
    d.version = VERSION_DATOS;
    d.meta = d.meta || {};
    var m = d.meta;
    if (m.margen == null) m.margen = 10;
    m.registro = m.registro || [];
    m.dispositivosConocidos = m.dispositivosConocidos || {};
    m.cartelDefecto = m.cartelDefecto || {};
    var cd = m.cartelDefecto;
    if (cd.aviso == null) cd.aviso = 'Si tiene alguna alergia o intolerancia, avise al personal de cocina.';
    if (cd.pie == null) cd.pie = '';
    if (!cd.color) cd.color = '#85200C';
    if (!cd.escala) cd.escala = 100;
    if (cd.mostrarModalidad == null) cd.mostrarModalidad = true;
    if (!cd.leyenda) cd.leyenda = 'todos';
    d.modalidades = d.modalidades || [];
    d.propios = d.propios || [];
    COLECCIONES.forEach(function (c) {
      d[c] = d[c] || [];
      d[c].forEach(function (o) { if (o.borrado == null) o.borrado = false; });
    });
    d.ingredientes.forEach(function (i) {
      ['presentacion', 'seccion', 'marca', 'revEtiqueta'].forEach(function (k) { if (i[k] == null) i[k] = ''; });
      if (i.cantPres == null) i.cantPres = 0;
      if (i.congelado == null) i.congelado = false;
      if (i.revisar == null) i.revisar = false;
      i.alergenos = i.alergenos || [];
    });
    d.platos.forEach(function (p) {
      if (p.familia == null) p.familia = '';
      if (p.margen === undefined) p.margen = null;
      p.ingredientes = p.ingredientes || [];
    });
    d.eventos.forEach(function (e) {
      if (e.horaConfirmada == null) e.horaConfirmada = true;
      if (e.horaEntrada == null) e.horaEntrada = '';
      if (e.horaSalida == null) e.horaSalida = '';
    });
    d.comensales.forEach(function (c) {
      c.alergias = c.alergias || [];
      if (c.otras == null) c.otras = '';
      if (c.origen === 'manual') c.origen = 'mano';
    });
    d.servicios.forEach(function (s) {
      s.platos = s.platos || {};
      ['primero', 'segundo', 'postre'].forEach(function (c) { s.platos[c] = s.platos[c] || []; });
      s.especiales = s.especiales || [];
      if (s.revisarEsp == null) s.revisarEsp = false;
      if (s.foto === undefined) s.foto = null;
    });
    return d;
  }

  // =====================================================================
  // COLA DE CAMBIOS Y ALMACENES (Local hoy · Remoto en A2)
  // =====================================================================
  function leerColaLocal() {
    try {
      var t = localStorage.getItem(claveCola());
      return t ? JSON.parse(t) : [];
    } catch (e) {
      return [];
    }
  }
  function escribirColaLocal(lista) {
    try { localStorage.setItem(claveCola(), JSON.stringify(lista)); } catch (e) { /* sin almacenamiento */ }
  }

  /**
   * Añade un cambio a la cola persistente (PREFIJO + 'cola').
   * Cada entrada lleva idCambio único y modAnterior (fecha mod previa del registro)
   * para que en A2 el puente detecte conflictos simultáneos y evite duplicados.
   */
  function encolar(cambio) {
    cola.push(cambio);
    historialColaSesion.push(clonar(cambio));
    if (historialColaSesion.length > 200) historialColaSesion.shift();
    escribirColaLocal(cola);
  }

  var AlmacenLocal = {
    iniciar: function (cb) {
      var d = null, t = null;
      try { t = localStorage.getItem(claveDatos()); } catch (e) { /* sin almacenamiento */ }
      if (t) { try { d = migrar(JSON.parse(t)); } catch (e) { d = null; } }
      if (!d) {
        var v1 = null;
        try { v1 = localStorage.getItem(claveV1()); } catch (e) { /* nada */ }
        if (v1) { try { d = migrar(JSON.parse(v1)); } catch (e) { d = null; } }
      }
      if (!d) d = memoria || migrar(window.DATOS_DEMO());
      cola = leerColaLocal();
      D = d;
      asegurarDispositivo(D);
      this.guardar(D);
      // En modo local no hay puente pendiente: al guardar queda vaciada la cola.
      if (cola.length) {
        cola = [];
        escribirColaLocal(cola);
      }
      if (cb) cb();
    },
    guardar: function (datos) {
      memoria = datos;
      try { localStorage.setItem(claveDatos(), JSON.stringify(datos)); } catch (e) { /* sigue en memoria */ }
    },
    /**
     * En local: guarda el estado completo en localStorage y vacía la cola.
     * En A2 (AlmacenRemoto): enviará `cola` a la acción `cambios` del puente y
     * solo retirará los `idCambio` confirmados como 'ok' o 'repetido'.
     */
    procesarCola: function (datos) {
      this.guardar(datos);
      cola = [];
      escribirColaLocal(cola);
    }
  };

  var AlmacenRemoto = {
    iniciar: function () { throw new Error('Sin conexión configurada (fase A2)'); },
    guardar: function () { throw new Error('Sin conexión configurada (fase A2)'); },
    procesarCola: function () { throw new Error('Sin conexión configurada (fase A2)'); }
  };

  function almacen() {
    return (window.CONFIG && window.CONFIG.API_URL) ? AlmacenRemoto : AlmacenLocal;
  }

  // =====================================================================
  // INTERFAZ PÚBLICA: window.Datos
  // =====================================================================
  function indicePorId(lista, id) {
    for (var i = 0; i < lista.length; i++) {
      if (lista[i].id === id) return i;
    }
    return -1;
  }

  function validarColeccion(coleccion) {
    if (COLECCIONES.indexOf(coleccion) < 0) {
      throw new Error('Colección desconocida: ' + coleccion);
    }
  }

  var Datos = {
    iniciar: function (alListo) {
      almacen().iniciar(alListo);
    },

    lista: function (coleccion) {
      validarColeccion(coleccion);
      return clonar((D[coleccion] || []).filter(function (x) { return !x.borrado; }));
    },

    listaTodo: function (coleccion) {
      validarColeccion(coleccion);
      return clonar(D[coleccion] || []);
    },

    uno: function (coleccion, id) {
      validarColeccion(coleccion);
      if (!id) return null;
      var idx = indicePorId(D[coleccion] || [], id);
      if (idx < 0) return null;
      var r = D[coleccion][idx];
      return r && !r.borrado ? clonar(r) : null;
    },

    poner: function (coleccion, registro) {
      validarColeccion(coleccion);
      if (!registro || typeof registro !== 'object') throw new Error('Registro inválido');
      var reg = clonar(registro);
      var lista = D[coleccion];
      var idx = reg.id ? indicePorId(lista, reg.id) : -1;
      var existente = idx >= 0 ? lista[idx] : null;
      var modAnterior = existente ? (existente.mod || null) : null;
      if (!reg.id) reg.id = nuevoId(PREFIJOS_ID[coleccion] || coleccion.charAt(0));
      reg.borrado = false;
      tocar(reg);
      if (idx >= 0) lista[idx] = reg;
      else lista.push(reg);

      var cambio = {
        idCambio: nuevoId('chg'),
        coleccion: coleccion,
        id: reg.id,
        registro: clonar(reg),
        modAnterior: modAnterior,
        mod: reg.mod,
        por: reg.por
      };
      encolar(cambio);
      almacen().procesarCola(D);
      return clonar(reg);
    },

    borrar: function (coleccion, id) {
      validarColeccion(coleccion);
      var lista = D[coleccion];
      var idx = indicePorId(lista, id);
      if (idx < 0) return null;
      var existente = lista[idx];
      var modAnterior = existente.mod || null;
      existente.borrado = true;
      tocar(existente);

      var cambio = {
        idCambio: nuevoId('chg'),
        coleccion: coleccion,
        id: existente.id,
        registro: clonar(existente),
        modAnterior: modAnterior,
        mod: existente.mod,
        por: existente.por
      };
      encolar(cambio);
      almacen().procesarCola(D);
      return clonar(existente);
    },

    ajuste: function (clave) {
      var lista = (D && D.ajustes) || [];
      for (var i = 0; i < lista.length; i++) {
        if (lista[i].id === clave && !lista[i].borrado) return clonar(lista[i].valor);
      }
      return AJUSTES_DEFECTO.hasOwnProperty(clave) ? clonar(AJUSTES_DEFECTO[clave]) : undefined;
    },

    ponerAjuste: function (clave, valor) {
      if (clave === 'compra.margen' && D && D.meta) D.meta.margen = valor;
      return Datos.poner('ajustes', { id: clave, valor: valor });
    },

    meta: function () {
      var m = clonar(D.meta || {});
      m.modalidades = clonar(D.modalidades || []);
      m.propios = clonar(D.propios || []);
      return m;
    },

    guardarMeta: function (cambios) {
      if (!cambios || typeof cambios !== 'object') return Datos.meta();
      var c = clonar(cambios);
      if (Array.isArray(c.modalidades)) {
        D.modalidades = c.modalidades;
        delete c.modalidades;
      }
      if (Array.isArray(c.propios)) {
        D.propios = c.propios;
        delete c.propios;
      }
      Object.keys(c).forEach(function (k) {
        D.meta[k] = c[k];
      });
      almacen().guardar(D);
      return Datos.meta();
    },

    exportar: function () {
      return {
        formato: 'mm-menus-copia',
        version: VERSION_DATOS,
        creado: ahora(),
        app: (window.CONFIG && window.CONFIG.VERSION) || '0.3.0',
        dispositivo: clonar(asegurarDispositivo()),
        datos: clonar(D)
      };
    },

    importar: function (objeto) {
      var paquete = objeto && objeto.formato === 'mm-menus-copia' ? objeto : null;
      var migrado = migrar(objeto);
      var yo = clonar(asegurarDispositivo());
      var dispOrigen = (paquete && paquete.dispositivo) || (migrado.meta && migrado.meta.dispositivo) || {};
      D = migrado;
      D.meta.dispositivo = yo;
      if (dispOrigen.id && dispOrigen.id !== yo.id) {
        D.meta.dispositivosConocidos = D.meta.dispositivosConocidos || {};
        D.meta.dispositivosConocidos[dispOrigen.id] = dispOrigen.nombre || dispOrigen.id;
      }
      cola = [];
      escribirColaLocal(cola);
      almacen().guardar(D);
      return clonar(D);
    },

    // ----- Utilidades adicionales para copias, respaldo, demo e inspección -----
    nuevoId: nuevoId,

    previsualizarCopia: function (objeto) {
      return migrar(objeto);
    },

    restablecer: function () {
      var yo = D ? clonar(asegurarDispositivo()) : null;
      D = migrar(window.DATOS_DEMO());
      if (yo) D.meta.dispositivo = yo;
      else asegurarDispositivo(D);
      cola = [];
      escribirColaLocal(cola);
      almacen().guardar(D);
    },

    guardarRespaldo: function () {
      try {
        localStorage.setItem(claveRespaldo(), JSON.stringify(Datos.exportar()));
        return true;
      } catch (e) {
        return false;
      }
    },

    hayRespaldo: function () {
      try { return !!localStorage.getItem(claveRespaldo()); } catch (e) { return false; }
    },

    infoRespaldo: function () {
      try {
        var t = localStorage.getItem(claveRespaldo());
        return t ? JSON.parse(t) : null;
      } catch (e) {
        return null;
      }
    },

    recuperarRespaldo: function () {
      var p = Datos.infoRespaldo();
      if (!p) return false;
      var yo = clonar(asegurarDispositivo());
      D = migrar(p);
      D.meta.dispositivo = yo;
      try { localStorage.removeItem(claveRespaldo()); } catch (e) { /* nada */ }
      cola = [];
      escribirColaLocal(cola);
      almacen().guardar(D);
      return true;
    },

    cola: function () {
      return clonar(cola);
    },

    ultimoCambioCola: function () {
      return historialColaSesion.length ? clonar(historialColaSesion[historialColaSesion.length - 1]) : null;
    },

    historialCola: function () {
      return clonar(historialColaSesion);
    }
  };

  window.Datos = Datos;
})();
