(function () {
  const facTienda = document.getElementById("facTienda");
  const facMes = document.getElementById("facMes");
  const facAnio = document.getElementById("facAnio");
  const facFoto = document.getElementById("facFoto");
  const facEstado = document.getElementById("facEstado");
  const facLineas = document.getElementById("facLineas");

  const ahora = new Date();
  Array.from(tiendaSel.options).forEach(o => facTienda.add(new Option(o.text, o.value)));
  MESES.forEach((m, i) => facMes.add(new Option(m, i)));
  for (let a = ahora.getFullYear() - 3; a <= ahora.getFullYear() + 1; a++) {
    facAnio.add(new Option(a, a));
  }
  facMes.value = ahora.getMonth();
  facAnio.value = ahora.getFullYear();

  let lineas = [];      // { nombre, cantidad, precio }
  let activo = false;   // se activa después de leer la primera foto
  let ultimoTexto = "";
  let totalEl = null;

  // ---------- Preparar la foto (tamaño, grises y contraste) ----------
  function prepararImagen(archivo) {
    return new Promise((ok, fallo) => {
      const img = new Image();
      const url = URL.createObjectURL(archivo);
      img.onload = () => {
        const max = 2400;
        const escala = Math.min(1, max / Math.max(img.width, img.height));
        const lienzo = document.createElement("canvas");
        lienzo.width = Math.round(img.width * escala);
        lienzo.height = Math.round(img.height * escala);
        const ctx = lienzo.getContext("2d");
        ctx.drawImage(img, 0, 0, lienzo.width, lienzo.height);

        const imagen = ctx.getImageData(0, 0, lienzo.width, lienzo.height);
        const d = imagen.data;
        for (let i = 0; i < d.length; i += 4) {
          let g = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
          g = (g - 128) * 1.5 + 128;
          g = Math.max(0, Math.min(255, g));
          d[i] = d[i + 1] = d[i + 2] = g;
        }
        ctx.putImageData(imagen, 0, 0);
        URL.revokeObjectURL(url);
        ok(lienzo);
      };
      img.onerror = () => fallo(new Error("No pude abrir la foto."));
      img.src = url;
    });
  }

  // ---------- Cargar el lector (solo cuando se necesita) ----------
  function cargarTesseract() {
    if (window.Tesseract) return Promise.resolve();
    return new Promise((ok, fallo) => {
      const s = document.createElement("script");
      s.src = "https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js";
      s.onload = ok;
      s.onerror = () => fallo(new Error("No se pudo cargar el lector. Revisa el internet."));
      document.head.appendChild(s);
    });
  }

  // ---------- Convertir el texto leído en productos ----------
  const IGNORAR = /\b(total|subtotal|iva|impuestos?|efectivo|cambio|tarjeta|nit|factura|fecha|descuentos?|dcto|propina|ahorro|redondeo|recibido|vuelto|items|cajero|resoluci[oó]n|tel|visa|mastercard|d[eé]bito|cr[eé]dito|puntos)\b/i;

  function leerLineas(texto) {
    const resultado = [];
    texto.split("\n").forEach(linea => {
      const l = linea.trim().replace(/\s+/g, " ");
      if (l.length < 5 || IGNORAR.test(l)) return;

      // El precio es el último número de la línea
      const m = l.match(/(?:^|[^\d.,])\$?\s?(\d{1,3}(?:[.,]\d{3})+|\d{3,7})(?:[.,]\d{2})?\s*[A-Za-z]?$/);
      if (!m) return;
      const precio = Number(m[1].replace(/[.,]/g, ""));
      if (precio < 100 || precio > 5000000) return;

      let nombre = l.slice(0, m.index);
      nombre = nombre.replace(/\b\d{5,}\b/g, " "); // códigos de barras

      let cantidad = "1";
      const kg = nombre.match(/(\d+[.,]\d+)\s*(?:kg|kgm|kilos?)\b/i);
      if (kg) {
        cantidad = kg[1].replace(",", ".") + " kg";
        nombre = nombre.replace(kg[0], " ");
      } else {
        const ini = nombre.match(/^\s*(\d{1,2})\s*[xX]?\s+(?=[^\d\s])/);
        const und = nombre.match(/\b(\d{1,2})\s*(?:un|und|unds|u)\b/i);
        if (ini) {
          cantidad = ini[1];
          nombre = nombre.slice(ini[0].length);
        } else if (und) {
          cantidad = und[1];
          nombre = nombre.replace(und[0], " ");
        }
      }

      nombre = nombre.replace(/[^\p{L}\p{N}\s.%\/-]/gu, " ").replace(/\s+/g, " ").trim();
      if (!/\p{L}{2,}/u.test(nombre)) return;
      nombre = nombre.charAt(0).toUpperCase() + nombre.slice(1).toLowerCase();

      resultado.push({ nombre, cantidad, precio });
    });
    return resultado;
  }

  // ---------- Lista editable ----------
  function campo(tipo, placeholder, valor, alCambiar) {
    const i = document.createElement("input");
    i.type = tipo;
    if (tipo === "number") i.inputMode = "numeric";
    i.placeholder = placeholder;
    i.value = valor;
    i.oninput = () => alCambiar(i.value);
    return i;
  }

  function boton(texto, clase, accion) {
    const b = document.createElement("button");
    b.textContent = texto;
    if (clase) b.className = clase;
    b.onclick = accion;
    return b;
  }

  function actualizarTotal() {
    if (!totalEl) return;
    const suma = lineas.reduce((s, l) => s + (l.precio > 0 ? l.precio : 0), 0);
    totalEl.textContent = "Suma de los productos: " + pesos(suma);
  }

  function dibujar() {
    facLineas.innerHTML = "";
    totalEl = null;
    if (!activo) return;

    lineas.forEach((l, i) => {
      const item = document.createElement("div");
      item.className = "item";
      item.appendChild(campo("text", "Producto", l.nombre, v => { l.nombre = v; }));
      item.appendChild(campo("text", "Cantidad", l.cantidad, v => { l.cantidad = v; }));
      item.appendChild(campo("number", "Precio total", l.precio || "", v => {
        l.precio = Number(v) > 0 ? Number(v) : 0;
        actualizarTotal();
      }));
      item.appendChild(boton("Quitar", "quitar", () => {
        lineas.splice(i, 1);
        dibujar();
      }));
      facLineas.appendChild(item);
    });

    totalEl = document.createElement("h3");
    facLineas.appendChild(totalEl);
    actualizarTotal();

    facLineas.appendChild(boton("+ Agregar línea", "secundario", () => {
      lineas.push({ nombre: "", cantidad: "1", precio: 0 });
      dibujar();
    }));
    facLineas.appendChild(boton("Guardar factura", "", guardarFactura));

    if (ultimoTexto) {
      const det = document.createElement("details");
      const sum = document.createElement("summary");
      sum.textContent = "Ver el texto que leyó el lector";
      const pre = document.createElement("pre");
      pre.textContent = ultimoTexto;
      det.append(sum, pre);
      facLineas.appendChild(det);
    }
  }

  function guardarFactura() {
    const validas = lineas.filter(l => l.nombre.trim() && l.precio > 0);
    if (validas.length === 0) {
      alert("No hay productos con nombre y precio para guardar");
      return;
    }
    const mes = Number(facMes.value);
    const anio = Number(facAnio.value);
    const base = Date.now();

    validas.forEach((l, i) => {
      compras.push({
        id: base + i,
        tienda: facTienda.value,
        nombre: l.nombre.trim(),
        cantidad: String(l.cantidad).trim(),
        precio: l.precio,
        mes: mes,
        anio: anio,
        terminada: true
      });
    });
    guardar();

    lineas = [];
    activo = false;
    ultimoTexto = "";
    dibujar();

    mesSel.value = mes;
    anioSel.value = anio;
    mostrarResumen();
    facEstado.textContent =
      `Factura guardada: ${validas.length} productos en ${facTienda.value}, ${MESES[mes]} ${anio}.`;
  }

  // ---------- Al tomar o elegir la foto ----------
  facFoto.onchange = async () => {
    const archivo = facFoto.files[0];
    if (!archivo) return;
    try {
      facEstado.textContent = "Preparando la foto…";
      const lienzo = await prepararImagen(archivo);

      facEstado.textContent = "Cargando el lector (la primera vez tarda más)…";
      await cargarTesseract();

      const resultado = await Tesseract.recognize(lienzo, "spa", {
        logger: m => {
          if (m.status === "recognizing text") {
            facEstado.textContent = "Leyendo la factura… " + Math.round(m.progress * 100) + "%";
          }
        }
      });

      ultimoTexto = resultado.data.text;
      const nuevas = leerLineas(ultimoTexto);
      activo = true;
      lineas = lineas.concat(nuevas);

      facEstado.textContent = nuevas.length === 0
        ? "No pude leer productos. Toma otra foto más cerca y con buena luz, o agrega las líneas a mano."
        : `Encontré ${nuevas.length} productos. Revísalos antes de guardar.`;
    } catch (e) {
      facEstado.textContent = "Error: " + e.message;
    }
    facFoto.value = "";
    dibujar();
  };
})();