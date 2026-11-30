(function () {
  const desdeMes = document.getElementById("cmpDesdeMes");
  const desdeAnio = document.getElementById("cmpDesdeAnio");
  const hastaMes = document.getElementById("cmpHastaMes");
  const hastaAnio = document.getElementById("cmpHastaAnio");
  const comparacion = document.getElementById("comparacion");

  const ahora = new Date();
  const actual = ahora.getFullYear() * 12 + ahora.getMonth();

  function llenar(selMes, selAnio, indice) {
    MESES.forEach((m, i) => selMes.add(new Option(m, i)));
    for (let a = ahora.getFullYear() - 3; a <= ahora.getFullYear() + 1; a++) {
      selAnio.add(new Option(a, a));
    }
    selMes.value = indice % 12;
    selAnio.value = Math.floor(indice / 12);
  }
  llenar(desdeMes, desdeAnio, actual - 2);
  llenar(hastaMes, hastaAnio, actual);

  function nuevo(tag, texto, clase) {
    const e = document.createElement(tag);
    if (texto !== undefined) e.textContent = texto;
    if (clase) e.className = clase;
    return e;
  }

  function etiqueta(indice) {
    return MESES[indice % 12].slice(0, 3) + " " + String(Math.floor(indice / 12)).slice(2);
  }

  function nombreMes(indice) {
    return MESES[indice % 12] + " " + Math.floor(indice / 12);
  }

  function comparar() {
    comparacion.innerHTML = "";

    let desde = Number(desdeAnio.value) * 12 + Number(desdeMes.value);
    let hasta = Number(hastaAnio.value) * 12 + Number(hastaMes.value);
    if (desde > hasta) [desde, hasta] = [hasta, desde];

    if (hasta - desde > 23) {
      comparacion.appendChild(nuevo("p", "Elige un rango de máximo 24 meses."));
      return;
    }

    const datos = compras.filter(c => {
      const m = c.anio * 12 + c.mes;
      return c.terminada && c.precio > 0 && m >= desde && m <= hasta;
    });

    if (datos.length === 0) {
      comparacion.appendChild(nuevo("p", "No hay compras terminadas en ese periodo."));
      return;
    }

    const meses = [];
    for (let i = desde; i <= hasta; i++) meses.push(i);

    const tiendas = [...new Set(datos.map(c => c.tienda))];
    const celda = {};
    const totalTienda = {};
    const totalMes = {};
    tiendas.forEach(t => { celda[t] = {}; totalTienda[t] = 0; });
    meses.forEach(m => { totalMes[m] = 0; });

    datos.forEach(c => {
      const m = c.anio * 12 + c.mes;
      celda[c.tienda][m] = (celda[c.tienda][m] || 0) + c.precio;
      totalMes[m] += c.precio;
      totalTienda[c.tienda] += c.precio;
    });

    const total = datos.reduce((suma, c) => suma + c.precio, 0);
    tiendas.sort((a, b) => totalTienda[b] - totalTienda[a]);

    // ----- Tabla -----
    const tabla = document.createElement("table");

    const encabezado = document.createElement("tr");
    encabezado.appendChild(nuevo("th", "Tienda"));
    meses.forEach(m => encabezado.appendChild(nuevo("th", etiqueta(m))));
    encabezado.appendChild(nuevo("th", "Total"));
    const thead = document.createElement("thead");
    thead.appendChild(encabezado);
    tabla.appendChild(thead);

    const tbody = document.createElement("tbody");
    tiendas.forEach(t => {
      const fila = document.createElement("tr");
      fila.appendChild(nuevo("td", t));
      meses.forEach(m => {
        fila.appendChild(nuevo("td", celda[t][m] ? pesos(celda[t][m]) : "-"));
      });
      fila.appendChild(nuevo("td", pesos(totalTienda[t])));
      tbody.appendChild(fila);
    });
    tabla.appendChild(tbody);

    const pie = document.createElement("tr");
    pie.appendChild(nuevo("td", "Total"));
    meses.forEach(m => pie.appendChild(nuevo("td", totalMes[m] ? pesos(totalMes[m]) : "-")));
    pie.appendChild(nuevo("td", pesos(total)));
    const tfoot = document.createElement("tfoot");
    tfoot.appendChild(pie);
    tabla.appendChild(tfoot);

    const contenedor = nuevo("div", undefined, "tabla-scroll");
    contenedor.appendChild(tabla);
    comparacion.appendChild(contenedor);

    // ----- Resumen de varios meses -----
    const mesesConGasto = meses.filter(m => totalMes[m] > 0);
    if (mesesConGasto.length > 1) {
      const mayor = mesesConGasto.reduce((a, b) => (totalMes[b] > totalMes[a] ? b : a));
      const menor = mesesConGasto.reduce((a, b) => (totalMes[b] < totalMes[a] ? b : a));
      comparacion.appendChild(nuevo("p", `Mes con más gasto: ${nombreMes(mayor)} (${pesos(totalMes[mayor])})`));
      comparacion.appendChild(nuevo("p", `Mes con menos gasto: ${nombreMes(menor)} (${pesos(totalMes[menor])})`));
      comparacion.appendChild(nuevo("p", `Promedio por mes: ${pesos(Math.round(total / mesesConGasto.length))}`));
    }

    // ----- Barras por tienda -----
    comparacion.appendChild(nuevo("h3", "Gasto por tienda en este periodo"));
    tiendas.forEach(t => {
      const pct = Math.round((totalTienda[t] / total) * 100);
      const fila = nuevo("div", undefined, "barra-fila");
      fila.appendChild(nuevo("div", `${t}: ${pesos(totalTienda[t])} (${pct}%)`));
      const fondo = nuevo("div", undefined, "barra-fondo");
      const barra = nuevo("div", undefined, "barra");
      barra.style.width = pct + "%";
      fondo.appendChild(barra);
      fila.appendChild(fondo);
      comparacion.appendChild(fila);
    });
  }

  // Se actualiza sola cuando cambian las compras terminadas
  const resumenOriginal = mostrarResumen;
  mostrarResumen = function () {
    resumenOriginal();
    comparar();
  };

  [desdeMes, desdeAnio, hastaMes, hastaAnio].forEach(s => { s.onchange = comparar; });
  comparar();
})();