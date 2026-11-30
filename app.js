const MESES = ["Enero","Febrero","Marzo","Abril","Mayo","Junio","Julio",
               "Agosto","Septiembre","Octubre","Noviembre","Diciembre"];

let compras = JSON.parse(localStorage.getItem("compras")) || [];
const abiertas = new Set(); // tiendas desplegadas en el resumen

const tiendaSel = document.getElementById("tienda");
const mesSel = document.getElementById("mes");
const anioSel = document.getElementById("anio");
const nombreIn = document.getElementById("nombre");
const cantidadIn = document.getElementById("cantidad");
const precioIn = document.getElementById("precio");
const lista = document.getElementById("lista");
const resumen = document.getElementById("resumen");

function guardar() {
  localStorage.setItem("compras", JSON.stringify(compras));
}

function pesos(n) {
  return "$" + n.toLocaleString("es-CO");
}

const hoy = new Date();
MESES.forEach((m, i) => mesSel.add(new Option(m, i)));
mesSel.value = hoy.getMonth();
for (let a = hoy.getFullYear() - 2; a <= hoy.getFullYear() + 1; a++) {
  anioSel.add(new Option(a, a));
}
anioSel.value = hoy.getFullYear();

// ---------- LISTA (productos por comprar), agrupada por tienda ----------
function mostrarLista() {
  lista.innerHTML = "";
  const pendientes = compras.filter(c => !c.terminada);

  if (pendientes.length === 0) {
    lista.innerHTML = "<p>No hay productos en la lista.</p>";
    return;
  }

  const tiendas = [...new Set(pendientes.map(c => c.tienda))];
  tiendas.forEach(t => {
    const titulo = document.createElement("h3");
    titulo.textContent = t;
    lista.appendChild(titulo);

    pendientes.filter(c => c.tienda === t).forEach(c => {
      const item = document.createElement("div");
      item.className = "item";

      const nombre = document.createElement("div");
      nombre.textContent = c.nombre + (c.cantidad ? " (" + c.cantidad + ")" : "");

      const precio = document.createElement("input");
      precio.type = "number";
      precio.inputMode = "numeric";
      precio.placeholder = "Precio al comprar";
      precio.value = c.precio || "";
      precio.oninput = () => {
        c.precio = Number(precio.value) > 0 ? Number(precio.value) : null;
        guardar();
      };

      const quitar = document.createElement("button");
      quitar.className = "quitar";
      quitar.textContent = "Quitar";
      quitar.onclick = () => {
        compras = compras.filter(x => x.id !== c.id);
        guardar();
        mostrarLista();
      };

      item.append(nombre, precio, quitar);
      lista.appendChild(item);
    });
  });
}

// ---------- RESUMEN del mes (con detalle por tienda) ----------
function mostrarResumen() {
  const mes = Number(mesSel.value);
  const anio = Number(anioSel.value);
  const delMes = compras.filter(c => c.terminada && c.mes === mes && c.anio === anio);

  resumen.innerHTML = "";
  const titulo = document.createElement("h2");
  titulo.textContent = `Gastos de ${MESES[mes]} ${anio}`;
  resumen.appendChild(titulo);

  if (delMes.length === 0) {
    const p = document.createElement("p");
    p.textContent = "Aún no hay compras terminadas en este mes.";
    resumen.appendChild(p);
    return;
  }

  let total = 0;
  const tiendas = [...new Set(delMes.map(c => c.tienda))];

  tiendas.forEach(t => {
    const items = delMes.filter(c => c.tienda === t);
    const subtotal = items.reduce((suma, c) => suma + c.precio, 0);
    total += subtotal;

    const det = document.createElement("details");
    det.open = abiertas.has(t);
    det.ontoggle = () => (det.open ? abiertas.add(t) : abiertas.delete(t));

    const sum = document.createElement("summary");
    sum.textContent = `${t}: ${pesos(subtotal)}`;
    det.appendChild(sum);

    items.forEach(c => {
      const fila = document.createElement("div");
      fila.className = "fila";

      const texto = document.createElement("span");
      texto.textContent =
        c.nombre + (c.cantidad ? " (" + c.cantidad + ")" : "") + " - " + pesos(c.precio);

      const borrar = document.createElement("button");
      borrar.className = "quitar";
      borrar.textContent = "Borrar";
      borrar.onclick = () => {
        if (confirm(`¿Borrar "${c.nombre}"?`)) {
          compras = compras.filter(x => x.id !== c.id);
          guardar();
          mostrarResumen();
        }
      };

      fila.append(texto, borrar);
      det.appendChild(fila);
    });

    resumen.appendChild(det);
  });

  const totalEl = document.createElement("h3");
  totalEl.textContent = `Total del mes: ${pesos(total)}`;
  resumen.appendChild(totalEl);

  const borrarMes = document.createElement("button");
  borrarMes.className = "borrar-mes";
  borrarMes.textContent = "Borrar todo este mes";
  borrarMes.onclick = () => {
    if (confirm(`¿Borrar TODAS las compras de ${MESES[mes]} ${anio}?`)) {
      compras = compras.filter(c => !(c.terminada && c.mes === mes && c.anio === anio));
      guardar();
      mostrarResumen();
    }
  };
  resumen.appendChild(borrarMes);
}

// ---------- BOTONES ----------
document.getElementById("agregar").onclick = () => {
  const nombre = nombreIn.value.trim();
  if (!nombre) {
    alert("Escribe el nombre del producto");
    return;
  }
  const precio = Number(precioIn.value);
  compras.push({
    id: Date.now(),
    tienda: tiendaSel.value,
    nombre: nombre,
    cantidad: cantidadIn.value.trim(),
    precio: precio > 0 ? precio : null,
    mes: Number(mesSel.value),
    anio: Number(anioSel.value),
    terminada: false
  });
  guardar();
  nombreIn.value = "";
  cantidadIn.value = "";
  precioIn.value = "";
  mostrarLista();
  nombreIn.focus();
};

document.getElementById("terminar").onclick = () => {
  const pendientes = compras.filter(c => !c.terminada);
  const conPrecio = pendientes.filter(c => c.precio > 0);
  const sinPrecio = pendientes.length - conPrecio.length;

  if (conPrecio.length === 0) {
    alert("Ponle el precio a lo que compraste para poder terminar la compra");
    return;
  }
  if (sinPrecio > 0 &&
      !confirm(`${sinPrecio} producto(s) sin precio se quedarán en la lista. ¿Terminar la compra?`)) {
    return;
  }

  conPrecio.forEach(c => {
    c.terminada = true;
    c.mes = Number(mesSel.value);
    c.anio = Number(anioSel.value);
  });
  guardar();
  mostrarLista();
  mostrarResumen();
};

mesSel.onchange = mostrarResumen;
anioSel.onchange = mostrarResumen;

mostrarLista();
mostrarResumen();

if ("serviceWorker" in navigator) {
  navigator.serviceWorker.register("sw.js");
}