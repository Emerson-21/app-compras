const MESES = ["Enero","Febrero","Marzo","Abril","Mayo","Junio","Julio",
               "Agosto","Septiembre","Octubre","Noviembre","Diciembre"];

// Todo se guarda en el celular (localStorage)
let compras = JSON.parse(localStorage.getItem("compras")) || [];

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

// Llenar mes y año con la fecha de hoy
const hoy = new Date();
MESES.forEach((m, i) => mesSel.add(new Option(m, i)));
mesSel.value = hoy.getMonth();
for (let a = hoy.getFullYear() - 2; a <= hoy.getFullYear() + 1; a++) {
  anioSel.add(new Option(a, a));
}
anioSel.value = hoy.getFullYear();

// Productos de la compra en curso (aún no terminada)
function mostrarLista() {
  lista.innerHTML = "";
  compras.filter(c => !c.terminada).forEach(c => {
    const li = document.createElement("li");
    li.textContent = `${c.tienda} - ${c.nombre} (${c.cantidad}) - ${pesos(c.precio)} `;
    const btn = document.createElement("button");
    btn.textContent = "Quitar";
    btn.onclick = () => {
      compras = compras.filter(x => x.id !== c.id);
      guardar();
      mostrarLista();
    };
    li.appendChild(btn);
    lista.appendChild(li);
  });
}

// Resumen del mes y año seleccionados (solo compras terminadas)
function mostrarResumen() {
  const mes = Number(mesSel.value);
  const anio = Number(anioSel.value);
  const delMes = compras.filter(c => c.terminada && c.mes === mes && c.anio === anio);

  if (delMes.length === 0) {
    resumen.innerHTML = `<p>Aún no hay compras terminadas en ${MESES[mes]} ${anio}.</p>`;
    return;
  }

  const porTienda = {};
  let total = 0;
  delMes.forEach(c => {
    porTienda[c.tienda] = (porTienda[c.tienda] || 0) + c.precio;
    total += c.precio;
  });

  let html = `<h2>Gastos de ${MESES[mes]} ${anio}</h2><ul>`;
  for (const tienda in porTienda) {
    html += `<li>${tienda}: ${pesos(porTienda[tienda])}</li>`;
  }
  html += `</ul><h3>Total del mes: ${pesos(total)}</h3>`;
  resumen.innerHTML = html;
}

document.getElementById("agregar").onclick = () => {
  const nombre = nombreIn.value.trim();
  const precio = Number(precioIn.value);
  if (!nombre || !precio) {
    alert("Escribe el producto y el precio");
    return;
  }
  compras.push({
    id: Date.now(),
    tienda: tiendaSel.value,
    nombre: nombre,
    cantidad: cantidadIn.value.trim() || "1",
    precio: precio,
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
  if (pendientes.length === 0) {
    alert("No hay productos para terminar");
    return;
  }
  pendientes.forEach(c => (c.terminada = true));
  guardar();
  mostrarLista();
  mostrarResumen();
};

// Si cambia el mes o el año, se actualiza el resumen
mesSel.onchange = mostrarResumen;
anioSel.onchange = mostrarResumen;

mostrarLista();
mostrarResumen();

if ("serviceWorker" in navigator) {
  navigator.serviceWorker.register("sw.js");
}