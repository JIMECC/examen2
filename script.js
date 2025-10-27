const DB_NOMBRE = 'clinvet_db';
const DB_VERSION = 1;
let dbInstancia = null;

document.addEventListener('DOMContentLoaded', () => {
  abrirIndexedDB();
});

function abrirIndexedDB() {
  const req = indexedDB.open(DB_NOMBRE, DB_VERSION);

  req.onupgradeneeded = (e) => {
    dbInstancia = e.target.result;
    if (!dbInstancia.objectStoreNames.contains('clientes')) {
      const s = dbInstancia.createObjectStore('clientes', { keyPath: 'id', autoIncrement: true });
      s.createIndex('nombre', 'nombre', { unique: false });
    }
    if (!dbInstancia.objectStoreNames.contains('mascotas')) {
      const s2 = dbInstancia.createObjectStore('mascotas', { keyPath: 'id', autoIncrement: true });
      s2.createIndex('nombre', 'nombre', { unique: false });
      s2.createIndex('clienteId', 'clienteId', { unique: false });
    }
  };

  req.onsuccess = (e) => {
    dbInstancia = e.target.result;
    console.log('✅ IndexedDB abierta:', DB_NOMBRE);
    refrescarUI();
    enlazarEventosUI(); 
  };

  req.onerror = (e) => {
    console.error('Error IndexedDB', e);
    alert('No se pudo abrir IndexedDB.');
  };
}

function obtenerStore(nombre, modo = 'readonly') {
  return dbInstancia.transaction(nombre, modo).objectStore(nombre);
}

function agregarCliente(clienteObj) {
  return new Promise((res, rej) => {
    const s = obtenerStore('clientes', 'readwrite');
    const req = s.add(clienteObj);
    req.onsuccess = () => { res(req.result); refrescarUI(); };
    req.onerror = (e) => rej(e);
  });
}

function obtenerClientes() {
  return new Promise((res, rej) => {
    const s = obtenerStore('clientes', 'readonly');
    const req = s.getAll();
    req.onsuccess = () => res(req.result || []);
    req.onerror = (e) => rej(e);
  });
}

function obtenerClientePorId(id) {
  return new Promise((res, rej) => {
    const s = obtenerStore('clientes', 'readonly');
    const req = s.get(Number(id));
    req.onsuccess = () => res(req.result);
    req.onerror = (e) => rej(e);
  });
}

function editarCliente(id, clienteObj) {
  return new Promise((res, rej) => {
    clienteObj.id = Number(id);
    const s = obtenerStore('clientes', 'readwrite');
    const req = s.put(clienteObj);
    req.onsuccess = () => { res(true); refrescarUI(); };
    req.onerror = (e) => rej(e);
  });
}

function eliminarCliente(id) {
  return new Promise((res, rej) => {
    const tx = dbInstancia.transaction(['clientes', 'mascotas'], 'readwrite');
    const sCli = tx.objectStore('clientes');
    const sMasc = tx.objectStore('mascotas');

    const idx = sMasc.index('clienteId');
    const range = IDBKeyRange.only(Number(id));
    const cursorReq = idx.openCursor(range);
    cursorReq.onsuccess = (ev) => {
      const cursor = ev.target.result;
      if (cursor) {
        sMasc.delete(cursor.primaryKey);
        cursor.continue();
      }
    };
    cursorReq.onerror = (err) => console.error('err', err);

    sCli.delete(Number(id)).onsuccess = () => {
      tx.oncomplete = () => { res(true); refrescarUI(); };
    };
    tx.onerror = (e) => rej(e);
  });
}

function clearClientes() {
  return new Promise((res, rej) => {
    const s = obtenerStore('clientes', 'readwrite');
    const req = s.clear();
    req.onsuccess = () => { res(true); refrescarUI(); };
    req.onerror = (e) => rej(e);
  });
}

function agregarMascota(mascotaObj) {
  return new Promise((res, rej) => {
    const s = obtenerStore('mascotas', 'readwrite');
    const req = s.add(mascotaObj);
    req.onsuccess = () => { res(req.result); refrescarUI(); };
    req.onerror = (e) => rej(e);
  });
}

function obtenerMascotas() {
  return new Promise((res, rej) => {
    const s = obtenerStore('mascotas', 'readonly');
    const req = s.getAll();
    req.onsuccess = () => res(req.result || []);
    req.onerror = (e) => rej(e);
  });
}

function obtenerMascotaPorId(id) {
  return new Promise((res, rej) => {
    const s = obtenerStore('mascotas', 'readonly');
    const req = s.get(Number(id));
    req.onsuccess = () => res(req.result);
    req.onerror = (e) => rej(e);
  });
}

function editarMascota(id, mascotaObj) {
  return new Promise((res, rej) => {
    mascotaObj.id = Number(id);
    const s = obtenerStore('mascotas', 'readwrite');
    const req = s.put(mascotaObj);
    req.onsuccess = () => { res(true); refrescarUI(); };
    req.onerror = (e) => rej(e);
  });
}

function eliminarMascota(id) {
  return new Promise((res, rej) => {
    const s = obtenerStore('mascotas', 'readwrite');
    const req = s.delete(Number(id));
    req.onsuccess = () => { res(true); refrescarUI(); };
    req.onerror = (e) => rej(e);
  });
}

function clearMascotas() {
  return new Promise((res, rej) => {
    const s = obtenerStore('mascotas', 'readwrite');
    const req = s.clear();
    req.onsuccess = () => { res(true); refrescarUI(); };
    req.onerror = (e) => rej(e);
  });
}

function enlazarEventosUI() {
  const formCli = document.getElementById('form-cliente');
  const formMasc = document.getElementById('form-mascota');

  if (formCli) {
    formCli.addEventListener('submit', async (e) => {
      e.preventDefault();
      const id = document.getElementById('cliente-id').value;
      const cliente = {
        nombre: document.getElementById('cliente-nombre').value.trim(),
        telefono: document.getElementById('cliente-telefono').value.trim(),
        creadoEn: new Date().toISOString()
      };
      if (!cliente.nombre) return alert('Nombre obligatorio');
      try {
        if (id) { await editarCliente(id, cliente); document.getElementById('cliente-id').value = ''; }
        else { await agregarCliente(cliente); }
        formCli.reset();
      } catch (err) { console.error(err); alert('Error cliente'); }
    });
  }

  if (formMasc) {
    formMasc.addEventListener('submit', async (e) => {
      e.preventDefault();
      const id = document.getElementById('mascota-id').value;
      const mascota = {
        nombre: document.getElementById('mascota-nombre').value.trim(),
        especie: document.getElementById('mascota-especie').value,
        edad: Number(document.getElementById('mascota-edad').value) || 0,
        clienteId: Number(document.getElementById('mascota-dueno').value) || null,
        creadoEn: new Date().toISOString()
      };
      if (!mascota.nombre) return alert('Nombre de mascota obligatorio');
      try {
        if (id) { await editarMascota(id, mascota); document.getElementById('mascota-id').value = ''; }
        else { await agregarMascota(mascota); }
        formMasc.reset();
      } catch (err) { console.error(err); alert('Error mascota'); }
    });
  }

  const btnBorrarFormCli = document.getElementById('btn-borrar-form-cliente');
  if (btnBorrarFormCli) btnBorrarFormCli.addEventListener('click', () => {
    const f = document.getElementById('form-cliente');
    if (f) f.reset();
    const hid = document.getElementById('cliente-id'); if (hid) hid.value = '';
  });

  const btnBorrarFormMasc = document.getElementById('btn-borrar-form-mascota');
  if (btnBorrarFormMasc) btnBorrarFormMasc.addEventListener('click', () => {
    const f = document.getElementById('form-mascota');
    if (f) f.reset();
    const hid = document.getElementById('mascota-id'); if (hid) hid.value = '';
  });

  const btnLimpiarCli = document.getElementById('btn-limpiar-clientes');
  if (btnLimpiarCli) btnLimpiarCli.addEventListener('click', () => {
    const cont = document.getElementById('lista-clientes');
    if (cont) cont.innerHTML = '<p class="muted">Lista visible limpia (no borra DB)</p>';
  });

  const btnLimpiarMasc = document.getElementById('btn-limpiar-mascotas');
  if (btnLimpiarMasc) btnLimpiarMasc.addEventListener('click', () => {
    const cont = document.getElementById('lista-mascotas');
    if (cont) cont.innerHTML = '<p class="muted">Lista visible limpia (no borra DB)</p>';
  });

  const btnExportClientes = document.getElementById('btn-export-clientes');
  if (btnExportClientes) {
    btnExportClientes.addEventListener('click', async () => {
      const c = await obtenerClientes();
      descargarJSON({clientes:c}, 'clientes_export.json');
    });
  }

  const btnExportMascotas = document.getElementById('btn-export-mascotas');
  if (btnExportMascotas) {
    btnExportMascotas.addEventListener('click', async () => {
      const m = await obtenerMascotas();
      descargarJSON({mascotas:m}, 'mascotas_export.json');
    });
  }

  const btnActMini = document.getElementById('btn-act-mini');
  if (btnActMini) btnActMini.addEventListener('click', refrescarUI);

  const btnDelMini = document.getElementById('btn-del-mini');
  if (btnDelMini) btnDelMini.addEventListener('click', async () => {
    if (!confirm('Eliminar todas las mascotas? (esto eliminará TODAS las mascotas)')) return;
    try { await clearMascotas(); alert('Todas las mascotas eliminadas'); } catch (e) { console.error(e); }
  });

}

async function refrescarUI() {
  if (!dbInstancia) return;
  const clientes = await obtenerClientes();
  const mascotas = await obtenerMascotas();

  renderClientes(clientes);
  renderMascotas(mascotas);
  popularSelectClientes(clientes);
  renderLatestReviewsPlaceholder();
  renderMiniTable(mascotas);
}

function renderClientes(clientes) {
  const cont = document.getElementById('lista-clientes');
  cont.innerHTML = '';
  if (!clientes.length) { cont.innerHTML = '<p class="muted">No hay clientes registrados.</p>'; return; }
  clientsSorted = clientes.slice().sort((a,b)=> (a.nombre||'').localeCompare(b.nombre||''));
  clientsSorted.forEach(c => {
    const div = document.createElement('div');
    div.className = 'item';
    div.innerHTML = `
      <div class="meta">
        <div class="icon">👤</div>
        <div class="info">
          <strong>${escapeHTML(c.nombre)}</strong>
          <small>${escapeHTML(c.telefono || '')}</small>
        </div>
      </div>
      <div class="actions">
        <button class="btn ghost edit-client" data-id="${c.id}">Editar</button>
        <button class="btn delete-red del-client" data-id="${c.id}">Eliminar</button>
      </div>
    `;
    cont.appendChild(div);
  });

  cont.querySelectorAll('.edit-client').forEach(b => {
    b.addEventListener('click', async (ev) => {
      const id = ev.target.dataset.id;
      const cliente = await obtenerClientePorId(id);
      if (cliente) {
        document.getElementById('cliente-id').value = cliente.id;
        document.getElementById('cliente-nombre').value = cliente.nombre;
        document.getElementById('cliente-telefono').value = cliente.telefono || '';
        window.scrollTo({ top: document.getElementById('module-clientes').offsetTop - 20, behavior: 'smooth' });
      }
    });
  });

  cont.querySelectorAll('.del-client').forEach(b => {
    b.addEventListener('click', async (ev) => {
      const id = ev.target.dataset.id;
      if (confirm('Eliminar cliente y sus mascotas asociadas?')) {
        try { await eliminarCliente(id); } catch (err) { console.error(err); alert('Error'); }
      }
    });
  });
}

async function renderMascotas(mascotas) {
  const cont = document.getElementById('lista-mascotas');
  cont.innerHTML = '';
  if (!mascotas.length) { cont.innerHTML = '<p class="muted">No hay mascotas registradas.</p>'; return; }
  const clientes = await obtenerClientes();
  const map = {}; clientes.forEach(c => map[c.id] = c);
  mascotas.forEach(m => {
    const div = document.createElement('div');
    div.className = 'item';
    div.innerHTML = `
      <div class="meta">
        <div class="icon">🐾</div>
        <div class="info">
          <strong>${escapeHTML(m.nombre)} <small>(${escapeHTML(m.especie)})</small></strong>
          <small>Edad: ${m.edad} • Dueño: ${escapeHTML(map[m.clienteId]?.nombre || '—')}</small>
        </div>
      </div>
      <div class="actions">
        <button class="btn ghost edit-masc" data-id="${m.id}">Editar</button>
        <button class="btn delete-red del-masc" data-id="${m.id}">Eliminar</button>
      </div>
    `;
    cont.appendChild(div);
  });

  cont.querySelectorAll('.edit-masc').forEach(b => {
    b.addEventListener('click', (ev) => {
      const id = ev.target.dataset.id;
      const req = obtenerStore('mascotas', 'readonly').get(Number(id));
      req.onsuccess = () => {
        const m = req.result;
        if (m) {
          document.getElementById('mascota-id').value = m.id;
          document.getElementById('mascota-nombre').value = m.nombre;
          document.getElementById('mascota-especie').value = m.especie;
          document.getElementById('mascota-edad').value = m.edad;
          document.getElementById('mascota-dueno').value = m.clienteId || '';
          window.scrollTo({ top: document.getElementById('module-mascotas').offsetTop - 20, behavior: 'smooth' });
        }
      };
    });
  });

  cont.querySelectorAll('.del-masc').forEach(b => {
    b.addEventListener('click', async (ev) => {
      const id = ev.target.dataset.id;
      if (confirm('Eliminar esta mascota?')) {
        try { await eliminarMascota(id); } catch (err) { console.error(err); alert('Error'); }
      }
    });
  });
}

function popularSelectClientes(clientes) {
  const sel = document.getElementById('mascota-dueno');
  if (!sel) return;
  sel.innerHTML = '<option value="">-- Seleccionar cliente --</option>';
  clientes.forEach(c => {
    const opt = document.createElement('option');
    opt.value = c.id;
    opt.textContent = `${c.nombre}${c.telefono ? ' • ' + c.telefono : ''}`;
    sel.appendChild(opt);
  });
}

function renderLatestReviewsPlaceholder() {
  const cont = document.getElementById('cards-latest');
  if (!cont) return;
  cont.innerHTML = '';
  const imgs = [
    'https://images.unsplash.com/photo-1518020382113-a7e8fc38eac9?q=80&w=800&auto=format&fit=crop',
    'https://images.unsplash.com/photo-1517849845537-4d257902454a?q=80&w=800&auto=format&fit=crop',
    'https://images.unsplash.com/photo-1546182990-dffeafbe841d?q=80&w=800&auto=format&fit=crop'
  ];
  for (let i=0;i<3;i++){
    const card = document.createElement('div');
    card.className = 'card-small';
    card.innerHTML = `
      <div class="review-stars">★ ★ ★ ★ ★</div>
      <div class="review-title">Review title</div>
      <div class="review-body">Review body</div>
      <div style="display:flex;align-items:center;gap:10px;margin-top:10px">
        <img src="${imgs[i]}" style="width:36px;height:36px;border-radius:50%;object-fit:cover" />
        <div style="font-size:13px;color:var(--muted)">
          <div style="font-weight:700">Reviewer name</div>
          <div style="font-size:12px">Date</div>
        </div>
      </div>
    `;
    cont.appendChild(card);
  }
}

async function renderMiniTable(mascotas) {
  const cont = document.getElementById('mini-table-content');
  if (!cont) return;
  cont.innerHTML = '';

  const clientes = await obtenerClientes();
  const mapaClientes = {};
  clientes.forEach(c => (mapaClientes[c.id] = c.nombre));

  if (!mascotas || mascotas.length === 0) {
    cont.innerHTML = `<tr><td colspan="4" class="vacio">Sin registros disponibles</td></tr>`;
    return;
  }

  const ultimas = mascotas
    .slice()
    .sort((a, b) => (b.creadoEn || 0).localeCompare(a.creadoEn || 0))
    .slice(0, 5);

  ultimas.forEach(m => {
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td>${escapeHTML(m.nombre)}</td>
      <td>${escapeHTML(m.especie)}</td>
      <td>${m.edad || 0}</td>
      <td>${escapeHTML(mapaClientes[m.clienteId] || '—')}</td>
    `;
    cont.appendChild(tr);
  });
}

function escapeHTML(str){ if (!str && str !== 0) return ''; return String(str).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,"&#039;"); }

function descargarJSON(obj, nombre='export.json'){ const blob = new Blob([JSON.stringify(obj,null,2)],{type:'application/json'}); const url = URL.createObjectURL(blob); const a = document.createElement('a'); a.href = url; a.download = nombre; a.click(); URL.revokeObjectURL(url); }
