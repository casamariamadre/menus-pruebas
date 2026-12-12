/* Retirado en A1 (29-11-2026). Se conserva solo como referencia. */

  // =====================================================================
  // COMPARAR Y FUSIONAR (retirado de app.js en A1)
  // =====================================================================
  var comp = null; // { nombre, B, paquete, dif, dups, eleccion:{}, dupEleccion:{} }
  var NOMBRES_COL = { ingredientes: 'Ingredientes', platos: 'Platos', menus: 'Menús guardados', eventos: 'Eventos de gestión', servicios: 'Menús de los eventos',
    comensales: 'Comensales con alergias', compras: 'Compra', extras: 'Compra: líneas libres', carteles: 'Carteles', sugerencias: 'Sugerencias' };
  var IGNORAR = { mod: 1, por: 1, foto: 1 };
  var TEXTOS = ['notas', 'texto', 'nota', 'comentario'];

  function etiquetaReg(col, o, datos) {
    if (!o) return '¿?';
    if (o.nombre) return o.nombre;
    if (o.grupo) return o.grupo;
    if (o.texto) return o.texto;
    var ev = porId(datos.eventos, o.evento) || porId(D.eventos, o.evento);
    var g = ev ? ev.grupo : '';
    if (col === 'servicios') return g + ' · ' + fechaCorta(o.fecha) + ' · ' + o.turno;
    if (col === 'comensales') return g + ' · comensal ' + o.cod;
    if (col === 'compras') { var i = porId(datos.ingredientes, o.ing) || ingrediente(o.ing); return g + ' · ' + (i ? i.nombre : o.ing); }
    if (col === 'carteles') return 'Cartel de ' + g;
    return o.id;
  }
  function sinMarcas(o) { var r = {}; Object.keys(o).sort().forEach(function (k) { if (!IGNORAR[k]) r[k] = o[k]; }); return r; }
  function camposDistintos(a, b) {
    var ks = {}; Object.keys(a).concat(Object.keys(b)).forEach(function (k) { if (!IGNORAR[k]) ks[k] = 1; });
    return Object.keys(ks).filter(function (k) { return JSON.stringify(a[k]) !== JSON.stringify(b[k]); });
  }
  function valorLegible(col, campo, v, datos) {
    if (v == null || v === '') return '(vacío)';
    if (campo === 'alergenos' || campo === 'alergias') return nombresAl(v) || '(ninguno)';
    if (campo === 'borrado') return v ? 'eliminado' : 'activo';
    if (campo === 'estado' && ESTADOS[v]) return ESTADOS[v].nombre;
    if (campo === 'familia') return familiaN(v);
    if (campo === 'ingredientes') return v.map(function (x) { var i = porId(datos.ingredientes, x.ing) || ingrediente(x.ing); return (i ? i.nombre : '¿?') + ' ' + x.cant; }).join(', ');
    if (campo === 'platos' && !Array.isArray(v)) return CURSOS.map(function (c) { return (v[c.id] || []).map(function (pid) { var p = porId(datos.platos, pid) || plato(pid); return p ? p.nombre : '¿?'; }).join(' + '); }).filter(Boolean).join(' · ') || '(sin platos)';
    if (campo === 'especiales') return v.length ? v.map(function (x) { return x.comensal + ': ' + (x.platos || []).map(function (pid) { var p = porId(datos.platos, pid) || plato(pid); return p ? p.nombre : '¿?'; }).join(', '); }).join(' · ') : '(ninguna)';
    if (typeof v === 'object') return JSON.stringify(v);
    if (typeof v === 'boolean') return v ? 'sí' : 'no';
    return String(v);
  }
  var CAMPO_N = { nombre: 'Nombre', alergenos: 'Alérgenos', alergias: 'Alérias', estado: 'Estado', familia: 'Familia', ingredientes: 'Ingredientes', platos: 'Platos',
    especiales: 'Raciones especiales', modalidad: 'Modalidad', notas: 'Notas', borrado: 'Situación', personas: 'Personas', entrada: 'Entrada', salida: 'Salida',
    observaciones: 'Observaciones', despensa: 'Despensa', ajuste: 'Cantidad pedida', hecho: 'Comprado', nota: 'Nota', textos: 'Textos', tipo: 'Tipo',
    presentacion: 'Presentación', revisarEsp: 'Revisar raciones especiales', visto: 'Cambio revisado', origen: 'Origen', gestorId: 'Código de gestión', cod: 'Código', unidad: 'Unidad', categoria: 'Categoría', congelado: 'Congelado', revEtiqueta: 'Etiqueta revisada', marcaRecibida: 'Marca recibida', color: 'Color', escala: 'Tamaño de letra', leyenda: 'Leyenda', mostrarModalidad: 'Mostrar modalidad', fecha: 'Fecha', turno: 'Servicio', cantPres: 'Cantidad por presentación', seccion: 'Sección', marca: 'Marca', revisar: 'Revisar etiqueta', comentario: 'Comentario', cantidad: 'Cantidad', texto: 'Texto', margen: 'Margen' };

  function esCritico(col, campos, a, b) {
    if (col === 'ingredientes' && campos.indexOf('alergenos') >= 0) return 'Cambian los alérgenos';
    if (col === 'platos' && campos.indexOf('estado') >= 0) return 'Cambia la aprobación';
    if (col === 'servicios' && campos.indexOf('especiales') >= 0) return 'Cambian las raciones especiales';
    if (col === 'comensales' && campos.indexOf('alergias') >= 0) return 'Cambian las alergias';
    if (col === 'servicios' || col === 'compras') {
      var e = evento(a.evento) || evento(b.evento);
      if (e && eventoBloqueado(e)) return 'Evento pasado';
    }
    return '';
  }

  function calcularDiferencias(A, B) {
    var dif = [];
    COLECCIONES.forEach(function (col) {
      var ma = {}, mb = {};
      (A[col] || []).forEach(function (o) { ma[o.id] = o; });
      (B[col] || []).forEach(function (o) { mb[o.id] = o; });
      var ids = {}; Object.keys(ma).concat(Object.keys(mb)).forEach(function (k) { ids[k] = 1; });
      Object.keys(ids).forEach(function (id) {
        var a = ma[id], b = mb[id];
        if (a && !b) { if (!a.borrado) dif.push({ col: col, id: id, tipo: 'soloEste', a: a }); return; }
        if (b && !a) { if (!b.borrado) dif.push({ col: col, id: id, tipo: 'soloCopia', b: b }); return; }
        if (JSON.stringify(sinMarcas(a)) === JSON.stringify(sinMarcas(b))) { dif.push({ col: col, id: id, tipo: 'igual' }); return; }
        if (a.borrado && b.borrado) { dif.push({ col: col, id: id, tipo: 'igual' }); return; }
        var campos = camposDistintos(a, b);
        var crit = esCritico(col, campos, a, b);
        var textos = campos.every(function (c) { return TEXTOS.indexOf(c) >= 0; });
        dif.push({ col: col, id: id, tipo: 'distinto', a: a, b: b, campos: campos, critico: crit, textos: textos,
          defecto: crit ? '' : ((a.mod || '') >= (b.mod || '') ? 'este' : 'copia') });
      });
    });
    return dif;
  }
  function parecidos(x, y) {
    var a = norm(x).replace(/\b(casera?s?|de la casa)\b/g, '').replace(/\s+/g, ' ').trim(), b = norm(y).replace(/\b(casera?s?|de la casa)\b/g, '').replace(/\s+/g, ' ').trim();
    if (a === b) return true;
    if (a.length > 6 && b.length > 6 && (a.indexOf(b) === 0 || b.indexOf(a) === 0)) return true;
    return a.length > 6 && distancia(a, b) <= 2;
  }
  function distancia(a, b) {
    var m = [], i, j;
    for (i = 0; i <= b.length; i++) m[i] = [i];
    for (j = 0; j <= a.length; j++) m[0][j] = j;
    for (i = 1; i <= b.length; i++) for (j = 1; j <= a.length; j++) m[i][j] = Math.min(m[i - 1][j - 1] + (b.charAt(i - 1) === a.charAt(j - 1) ? 0 : 1), m[i][j - 1] + 1, m[i - 1][j] + 1);
    return m[b.length][a.length];
  }
  function calcularDuplicados(A, B, dif) {
    var dups = [];
    ['ingredientes', 'platos', 'menus'].forEach(function (col) {
      var soloA = {}, soloB = {};
      dif.forEach(function (d) { if (d.col !== col) return; if (d.tipo === 'soloEste') soloA[d.id] = 1; if (d.tipo === 'soloCopia') soloB[d.id] = 1; });
      var la = vivos(A[col] || []), lb = vivos(B[col] || []);
      la.forEach(function (a) {
        lb.forEach(function (b) {
          if (a.id === b.id || !(soloA[a.id] || soloB[b.id])) return;
          if (lb.some(function (o) { return o.id === a.id && !o.borrado; }) && la.some(function (o) { return o.id === b.id && !o.borrado; })) return;
          if (parecidos(a.nombre, b.nombre)) dups.push({ col: col, a: a, b: b, clave: col + ':' + a.id + '|' + b.id });
        });
      });
    });
    return dups;
  }

  function vComparar() {
    titulo('Comparar y fusionar', '/mas');
    if (!comp) {
      pintar('<div class="tarjeta"><h2>Comparar con una copia</h2><p>Elige el archivo de copia del otro dispositivo (por ejemplo, <code>menus-copia-…-movil-2.json</code>).</p>' +
        '<p class="sub peq">Comparar no cambia nada: solo enseña qué hay en cada sitio. Después puedes fusionar.</p>' +
        '<button class="btn ancho" onclick="A.elegirArchivo(\'comparar\')">Elegir archivo de copia</button></div>' +
        '<div class="tarjeta fina leyenda-comp"><div>🟢 Solo en este dispositivo</div><div>🔵 Solo en la copia</div><div>🟠 En los dos, pero distinto</div><div>⚪ Iguales</div><div>🟣 Posibles duplicados</div></div>' +
        '<input type="file" id="archivo" accept=".json,application/json" hidden>');
      return;
    }
    var B = comp.B, disp = comp.paquete.dispositivo || (B.meta && B.meta.dispositivo) || {};
    if (disp.id && disp.id !== dispositivo().id && disp.nombre) D.meta.dispositivosConocidos[disp.id] = disp.nombre;
    var nombreB = disp.nombre || ('dispositivo ' + (disp.id || '¿?'));
    var html = '<div class="tarjeta fina"><b>Este dispositivo</b> (' + esc(dispositivo().nombre || dispositivo().id) + ') frente a <b>la copia</b> «' + esc(comp.nombre) + '»<div class="sub peq">Copia de ' + esc(nombreB) + (comp.paquete.creado ? ', ' + esc(momento(comp.paquete.creado)) : '') + '</div>' +
      '<button class="enlace" onclick="A.otraCopia()">Elegir otro archivo</button></div>';
    var cuenta = { soloEste: 0, soloCopia: 0, distinto: 0, igual: 0 };
    comp.dif.forEach(function (d) { cuenta[d.tipo]++; });
    html += '<div class="kpis">' + kpi('🟢 Solo aquí', cuenta.soloEste) + kpi('🔵 Solo en la copia', cuenta.soloCopia) + kpi('🟠 Distintos', cuenta.distinto) + kpi('🟣 Duplicados', comp.dups.length) + '</div>';
    html += '<p class="sub peq">⚪ ' + cuenta.igual + ' registros iguales (no se muestran). Lo nuevo de cada lado se suma. En lo distinto gana por defecto lo más reciente; los casos delicados hay que elegirlos a mano.</p>';
    var faltan = 0;
    COLECCIONES.forEach(function (col) {
      var ds = comp.dif.filter(function (d) { return d.col === col && d.tipo !== 'igual'; });
      var dps = comp.dups.filter(function (d) { return d.col === col; });
      if (!ds.length && !dps.length) return;
      html += '<h3>' + esc(NOMBRES_COL[col]) + '</h3><div class="tarjeta fina">';
      ds.sort(function (x, y) { return ['distinto', 'soloCopia', 'soloEste'].indexOf(x.tipo) - ['distinto', 'soloCopia', 'soloEste'].indexOf(y.tipo); }).forEach(function (d) {
        if (d.tipo === 'soloEste') { html += '<div class="dif"><span class="punto">🟢</span><span class="izq">' + esc(etiquetaReg(col, d.a, D)) + '<br><span class="sub peq">Solo aquí · se queda</span></span></div>'; return; }
        if (d.tipo === 'soloCopia') { html += '<div class="dif"><span class="punto">🔵</span><span class="izq">' + esc(etiquetaReg(col, d.b, B)) + '<br><span class="sub peq">Solo en la copia · se añade · ' + esc(momento(d.b.mod)) + ' por ' + esc(nombreDisp(d.b.por)) + '</span></span></div>'; return; }
        var el = comp.eleccion[col + ':' + d.id] || d.defecto;
        if (!el) faltan++;
        html += '<div class="dif distinto' + (d.critico ? ' critico' : '') + '"><span class="punto">🟠</span><div class="izq"><b>' + esc(etiquetaReg(col, d.a, D)) + '</b>' + (d.critico ? ' <span class="etiqueta corregir">' + esc(d.critico) + ': elige tú</span>' : '') +
          '<table class="tabla comp"><thead><tr><th></th><th>Aquí · ' + esc(momento(d.a.mod)) + '<br><span class="sub peq">' + esc(nombreDisp(d.a.por)) + '</span></th><th>Copia · ' + esc(momento(d.b.mod)) + '<br><span class="sub peq">' + esc(nombreDisp(d.b.por)) + '</span></th></tr></thead><tbody>' +
          d.campos.map(function (c) { return '<tr><td>' + esc(CAMPO_N[c] || c) + '</td><td>' + esc(valorLegible(col, c, d.a[c], D)) + '</td><td>' + esc(valorLegible(col, c, d.b[c], B)) + '</td></tr>'; }).join('') + '</tbody></table>' +
          '<div class="chips elegir">' + [['este', 'Quedarme con este'], ['copia', 'Quedarme con la copia']].concat(d.textos ? [['ambos', 'Juntar los dos textos']] : []).map(function (o) {
            return '<button class="chip' + (el === o[0] ? ' activo' : '') + '" onclick="A.elegirDif(\'' + jsq(col + ':' + d.id) + '\',\'' + o[0] + '\')">' + o[1] + '</button>';
          }).join('') + '</div></div></div>';
      });
      dps.forEach(function (d) {
        var el = comp.dupEleccion[d.clave] || 'distintos';
        html += '<div class="dif dup"><span class="punto">🟣</span><div class="izq"><b>¿Son el mismo?</b> «' + esc(d.a.nombre) + '» (aquí) y «' + esc(d.b.nombre) + '» (copia)' +
          '<div class="chips elegir">' + [['este', 'Sí: dejar el de aquí'], ['copia', 'Sí: dejar el de la copia'], ['distintos', 'No, son distintos']].map(function (o) {
            return '<button class="chip' + (el === o[0] ? ' activo' : '') + '" onclick="A.elegirDup(\'' + jsq(d.clave) + '\',\'' + o[0] + '\')">' + o[1] + '</button>';
          }).join('') + '</div><p class="sub peq">Si son el mismo, los menús y la compra que usaban el otro pasan a usar el elegido.</p></div></div>';
      });
      html += '</div>';
    });
    if (!cuenta.soloCopia && !cuenta.distinto && !comp.dups.length) html += '<div class="vacio">La copia no trae nada nuevo ni distinto. No hace falta fusionar.</div>';
    else html += (faltan ? '<p class="error-txt">Faltan ' + plural(faltan, 'caso delicado', 'casos delicados') + ' por elegir (marcados en rojo).</p>' : '') +
      '<button class="btn ancho" ' + (faltan ? 'disabled' : '') + ' onclick="A.fusionar()">Fusionar…</button>';
    pintar(html);
  }

  function planFusion() {
    var p = { anadir: [], actualizar: [], juntar: [], unificar: [] };
    comp.dif.forEach(function (d) {
      if (d.tipo === 'soloCopia') p.anadir.push(d);
      if (d.tipo === 'distinto') {
        var el = comp.eleccion[d.col + ':' + d.id] || d.defecto;
        if (el === 'copia') p.actualizar.push(d);
        if (el === 'ambos') p.juntar.push(d);
      }
    });
    comp.dups.forEach(function (d) { var el = comp.dupEleccion[d.clave] || 'distintos'; if (el !== 'distintos') p.unificar.push({ d: d, el: el }); });
    return p;
  }
  function textoPlan(p) {
    var porCol = function (lista) { var c = {}; lista.forEach(function (d) { var k = (d.d || d).col; c[k] = (c[k] || 0) + 1; }); return Object.keys(c).map(function (k) { return c[k] + ' ' + NOMBRES_COL[k].toLowerCase(); }).join(', '); };
    var t = [];
    if (p.anadir.length) t.push('Se añadirán ' + p.anadir.length + ' (' + porCol(p.anadir) + ')');
    if (p.actualizar.length) t.push('se actualizarán ' + p.actualizar.length + ' con lo de la copia (' + porCol(p.actualizar) + ')');
    if (p.juntar.length) t.push('se juntarán ' + p.juntar.length + ' textos');
    if (p.unificar.length) t.push('se unificarán ' + p.unificar.length + ' duplicados');
    return t.length ? cap(t.join(', ')) + '.' : 'No hay nada que cambiar.';
  }
  function fusionar() {
    var p = planFusion();
    modal('Fusionar', '<p>' + esc(textoPlan(p)) + '</p><p class="sub peq">Lo que solo está aquí se queda. Antes de fusionar se guarda una copia de lo actual (se descarga y se puede deshacer en Más).</p>' +
      '<div class="fila-btns"><button class="btn borde" onclick="A.cerrar()">Cancelar</button><button class="btn" id="fusOk">Fusionar</button></div>');
    $('#fusOk').onclick = function () { aplicarFusion(p); };
  }
  function aplicarFusion(p) {
    guardarRespaldo();
    descargarArchivo(nombreCopia('menus-antes-de-fusionar'), JSON.stringify(paqueteCopia(), null, 1), 'application/json', false);
    var B = comp.B;
    p.anadir.forEach(function (d) { D[d.col].push(JSON.parse(JSON.stringify(d.b))); });
    p.actualizar.forEach(function (d) { var i = D[d.col].indexOf(porId(D[d.col], d.id)); D[d.col][i] = JSON.parse(JSON.stringify(d.b)); });
    p.juntar.forEach(function (d) {
      var o = porId(D[d.col], d.id);
      d.campos.forEach(function (c) { var a = d.a[c] || '', b = d.b[c] || ''; o[c] = a && b ? a + ' / ' + b : a || b; });
      tocar(o);
    });
    p.unificar.forEach(function (u) {
      var queda = u.el === 'este' ? u.d.a : u.d.b, va = u.el === 'este' ? u.d.b : u.d.a;
      var obj = porId(D[u.d.col], queda.id);
      if (!obj) { obj = JSON.parse(JSON.stringify(queda)); D[u.d.col].push(obj); }
      remapear(u.d.col, va.id, queda.id);
      var viejo = porId(D[u.d.col], va.id);
      if (viejo) { viejo.borrado = true; tocar(viejo); }
    });
    (B.modalidades || []).forEach(function (m) { if (D.modalidades.indexOf(m) < 0) D.modalidades.push(m); });
    (B.propios || []).forEach(function (m) { if (D.propios.indexOf(m) < 0) D.propios.push(m); });
    var dB = comp.paquete.dispositivo || (B.meta && B.meta.dispositivo);
    if (dB && dB.id) D.meta.dispositivosConocidos[dB.id] = dB.nombre || dB.id;
    Object.keys((B.meta && B.meta.dispositivosConocidos) || {}).forEach(function (k) { if (!D.meta.dispositivosConocidos[k]) D.meta.dispositivosConocidos[k] = B.meta.dispositivosConocidos[k]; });
    ((B.meta && B.meta.registro) || []).forEach(function (r) { if (!D.meta.registro.some(function (x) { return x.fecha === r.fecha && x.resumen === r.resumen; })) D.meta.registro.push(r); });
    D.meta.registro.sort(function (a, b) { return a.fecha < b.fecha ? -1 : 1; });
    D.meta.registro.push({ fecha: ahora(), dispositivo: dispositivo().id, nombre: dispositivo().nombre, con: dB ? (dB.nombre || dB.id) : comp.nombre, archivo: comp.nombre, resumen: textoPlan(p) });
    D.meta.copiaRecomendada = true;
    comp = null;
    revisarEventos(); guardar(); cerrar(); toast('Fusión hecha'); ir('/registro');
  }
  function remapear(col, de, a) {
    if (col === 'ingredientes') {
      D.platos.forEach(function (p) { var c = false; p.ingredientes.forEach(function (x) { if (x.ing === de) { x.ing = a; c = true; } }); if (c) tocar(p); });
      D.compras.forEach(function (c) { if (c.ing === de) { c.ing = a; tocar(c); } });
    }
    if (col === 'platos') {
      function cambia(lista) { var c = false; for (var i = 0; i < lista.length; i++) if (lista[i] === de) { lista[i] = a; c = true; } return c; }
      D.servicios.forEach(function (s) {
        var c = false;
        CURSOS.forEach(function (cc) { if (cambia(s.platos[cc.id] || [])) c = true; });
        s.especiales.forEach(function (es) { if (cambia(es.platos || [])) c = true; });
        if (c) tocar(s);
      });
      D.menus.forEach(function (m) { var c = false; CURSOS.forEach(function (cc) { if (cambia(m.platos[cc.id] || [])) c = true; }); if (c) tocar(m); });
    }
  }
  function vRegistro() {
    titulo('Registro de fusiones', '/mas');
    var r = D.meta.registro.slice().reverse();
    pintar(r.length ? '<div class="tarjeta fina">' + r.map(function (x) {
      return '<div class="fila" style="display:block"><b>' + esc(momento(x.fecha)) + '</b> · en ' + esc(x.nombre || nombreDisp(x.dispositivo)) + ' con ' + esc(x.con || '¿?') +
        '<div class="sub">' + esc(x.resumen) + '</div>' + (x.archivo ? '<div class="sub peq">Archivo: ' + esc(x.archivo) + '</div>' : '') + '</div>';
    }).join('') + '</div>' : '<div class="vacio">Todavía no se ha fusionado nada.</div>');
  }
