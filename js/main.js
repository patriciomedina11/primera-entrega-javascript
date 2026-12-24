// Simulador de Presupuestos de Muebles
// Proyecto Final - Coderhouse

let catalogoMuebles = [];
let catalogoCargado = false;

const obtenerElemento = id => document.getElementById(id);

const formatoPrecio = valor =>
    valor.toLocaleString("es-AR", {
        style: "currency",
        currency: "ARS",
        maximumFractionDigits: 2
    });

// Seguridad del contenido HTML

function escaparHTML(texto) {
    return String(texto).replace(/[&<>"']/g, caracter => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[caracter]);
}

// Notificaciones SweetAlert2

function notificar(mensaje, tipo = "success") {
    Swal.fire({
        toast: true,
        position: "top-end",
        icon: tipo,
        titleText: mensaje,
        showConfirmButton: false,
        timer: 3000,
        timerProgressBar: true
    });
}

// Cargar catálogo desde JSON

async function iniciarSimulador() {
    obtenerElemento("estado-carga").hidden = false;

    try {
        const respuesta = await fetch("./data/productos.json");

        if (!respuesta.ok) {
            throw new Error("No se pudo cargar el catálogo.");
        }

        const datos = await respuesta.json();

        if (!Array.isArray(datos)) {
            throw new Error("El catálogo no es válido.");
        }

       catalogoMuebles = obtenerDatos(CLAVES_STORAGE.catalogo, datos).map(mueble => {
    const productoOriginal = datos.find(producto => producto.id === mueble.id);

    return {
        ...mueble,
        imagen: productoOriginal?.imagen || mueble.imagen || "assets/img/mueble.svg"
    };
});

guardarCatalogo();
        sincronizarPresupuesto();

        catalogoCargado = true;

        actualizarInterfaz();

        const ultimaCotizacion = obtenerDatos(
            CLAVES_STORAGE.cotizacion
        );

        if (ultimaCotizacion) {
            mostrarCotizacion(ultimaCotizacion);
        }

        notificar("Catálogo cargado correctamente.");

    } catch (error) {
        catalogoCargado = false;

        obtenerElemento("contenedor-items").textContent =
            "No se pudo cargar el catálogo. Recargá la página.";

        notificar(error.message, "error");

    } finally {
        obtenerElemento("estado-carga").hidden = true;
    }
}

// Sincronizar presupuesto con el catálogo actual

function sincronizarPresupuesto() {
    presupuesto = presupuesto
        .filter(producto =>
            catalogoMuebles.some(mueble =>
                mueble.id === producto.id && mueble.stock > 0
            )
        )
        .map(producto => {
            const mueble = catalogoMuebles.find(
                mueble => mueble.id === producto.id
            );

            return {
                ...producto,
                nombre: mueble.nombre,
                precio: mueble.precio,
                stock: mueble.stock,
                cantidad: Math.min(producto.cantidad, mueble.stock)
            };
        });

    guardarPresupuesto();
}

// Guardar catálogo

function guardarCatalogo() {
    guardarDatos(CLAVES_STORAGE.catalogo, catalogoMuebles);
}

// Renderizar catálogo

function renderizarMuebles() {

    const busqueda = obtenerElemento("buscar-mueble")
        .value.trim().toLowerCase();

    const categoriaSeleccionada =
        obtenerElemento("filtro-categoria").value;

    const precioMaximo = Number(
        obtenerElemento("filtro-presupuesto").value
    ) || Infinity;

    const mueblesFiltrados = catalogoMuebles.filter(mueble => {

        const coincideNombre =
            mueble.nombre.toLowerCase().includes(busqueda);

        const coincideCategoria =
            categoriaSeleccionada === "todas" ||
            mueble.categoria === categoriaSeleccionada;

        const coincidePrecio = mueble.precio <= precioMaximo;

        return coincideNombre &&
            coincideCategoria &&
            coincidePrecio;
    });

    const contenedor = obtenerElemento("contenedor-items");

    if (mueblesFiltrados.length === 0) {
        contenedor.innerHTML =
            '<p class="sin-resultados">No se encontraron muebles.</p>';
        return;
    }

    contenedor.innerHTML = mueblesFiltrados.map(mueble => {

        const { id, nombre, precio, categoria, stock } = mueble;

        const imagen = mueble.imagen || "assets/img/mueble.svg";

        return `
            <article class="tarjeta-mueble">

                <img
                    class="imagen-mueble"
                    src="${escaparHTML(imagen)}"
                    alt="${escaparHTML(nombre)}"
                    loading="lazy"
                >

                <div class="tarjeta-encabezado">
                    <h3>${escaparHTML(nombre)}</h3>

                    <span class="categoria">
                        ${escaparHTML(categoria)}
                    </span>
                </div>

                <p class="precio">${formatoPrecio(precio)}</p>

                <p class="stock">
                    Stock disponible: ${stock}
                </p>

                <div class="acciones">

                    <button
                        class="btn btn-principal"
                        data-accion="agregar"
                        data-id="${id}"
                        ${stock === 0 ? "disabled" : ""}
                    >
                        Agregar al presupuesto
                    </button>

                    <button
                        class="btn btn-eliminar"
                        data-accion="eliminar"
                        data-id="${id}"
                    >
                        Eliminar mueble
                    </button>

                </div>

            </article>
        `;

    }).join("");
}

// Renderizar presupuesto

function renderizarPresupuesto() {

    const contenedor = obtenerElemento("lista-presupuesto");

    if (presupuesto.length === 0) {

        contenedor.innerHTML = `
            <p class="sin-resultados">
                Todavía no agregaste muebles al presupuesto.
            </p>
        `;

    } else {

        contenedor.innerHTML = presupuesto.map(producto => {

            const { id, nombre, precio, cantidad, stock } = producto;

            return `
                <article class="producto-presupuesto">

                    <div>
                        <h3>${escaparHTML(nombre)}</h3>
                        <p>${formatoPrecio(precio)} por unidad</p>
                    </div>

                    <div class="control-cantidad">

                        <button
                            class="btn btn-secundario"
                            data-accion="restar"
                            data-id="${id}"
                            ${cantidad <= 1 ? "disabled" : ""}
                        >−</button>

                        <span>${cantidad}</span>

                        <button
                            class="btn btn-secundario"
                            data-accion="sumar"
                            data-id="${id}"
                            ${cantidad >= stock ? "disabled" : ""}
                        >+</button>

                    </div>

                    <strong>
                        ${formatoPrecio(precio * cantidad)}
                    </strong>

                    <button
                        class="btn btn-eliminar"
                        data-accion="quitar"
                        data-id="${id}"
                    >
                        Quitar
                    </button>

                </article>
            `;

        }).join("");
    }

    const { total, anticipo, saldo, unidades } =
        calcularResumenPresupuesto();

    obtenerElemento("total-unidades").textContent = unidades;

    obtenerElemento("total-presupuesto").textContent =
        formatoPrecio(total);

    obtenerElemento("anticipo-presupuesto").textContent =
        formatoPrecio(anticipo);

    obtenerElemento("saldo-presupuesto").textContent =
        formatoPrecio(saldo);

    obtenerElemento("confirmar-presupuesto").disabled =
        presupuesto.length === 0;

    obtenerElemento("vaciar-presupuesto").disabled =
        presupuesto.length === 0;
}

// Actualizar inventario

function actualizarInventario() {

    const unidadesTotales = catalogoMuebles.reduce(
        (total, mueble) => total + mueble.stock,
        0
    );

    const valorTotal = catalogoMuebles.reduce(
        (total, mueble) => total + mueble.precio * mueble.stock,
        0
    );

    obtenerElemento("resumen-inventario").innerHTML = `
        <div class="inventario">

            <div class="dato-inventario">
                <h3>Productos diferentes</h3>
                <p>${catalogoMuebles.length}</p>
            </div>

            <div class="dato-inventario">
                <h3>Unidades disponibles</h3>
                <p>${unidadesTotales}</p>
            </div>

            <div class="dato-inventario">
                <h3>Valor del inventario</h3>
                <p>${formatoPrecio(valorTotal)}</p>
            </div>

        </div>
    `;
}

function actualizarInterfaz() {
    renderizarMuebles();
    renderizarPresupuesto();
    actualizarInventario();
}

// Agregar nuevos muebles al catálogo

obtenerElemento("formulario-mueble")
    .addEventListener("submit", evento => {

        evento.preventDefault();

        if (!catalogoCargado) return;

        const nombre = obtenerElemento("nombre-mueble").value.trim();

        const precio = Number(
            obtenerElemento("precio-mueble").value
        );

        const categoria = obtenerElemento("categoria-mueble").value;

        const stock = Number(
            obtenerElemento("stock-mueble").value
        );

        if (
            !nombre ||
            !Number.isFinite(precio) ||
            precio <= 0 ||
            !categoria ||
            !Number.isInteger(stock) ||
            stock <= 0
        ) {
            notificar("Completá correctamente los campos.", "error");
            return;
        }

        const nuevoMueble = {
            id: Date.now(),
            nombre,
            precio,
            categoria,
            stock,
            imagen: "assets/img/mueble.svg"
        };

        catalogoMuebles.push(nuevoMueble);

        guardarCatalogo();
        actualizarInterfaz();

        evento.target.reset();

        notificar("Mueble agregado correctamente.");
    });

// Eventos del catálogo

obtenerElemento("contenedor-items")
    .addEventListener("click", async evento => {

        const boton = evento.target.closest("[data-accion]");

        if (!boton || !catalogoCargado) return;

        const id = Number(boton.dataset.id);
        const accion = boton.dataset.accion;

        const mueble = catalogoMuebles.find(
            producto => producto.id === id
        );

        if (!mueble) return;

        try {

            if (accion === "agregar") {

                agregarAlPresupuesto(mueble, 1);

                renderizarPresupuesto();

                notificar("Mueble agregado al presupuesto.");
            }

            if (accion === "eliminar") {

                const resultado = await Swal.fire({
                    title: "¿Eliminar mueble?",
                    text: `Se eliminará ${mueble.nombre} del catálogo.`,
                    icon: "warning",
                    showCancelButton: true,
                    confirmButtonText: "Eliminar",
                    cancelButtonText: "Cancelar"
                });

                if (resultado.isConfirmed) {

                    catalogoMuebles = catalogoMuebles.filter(
                        producto => producto.id !== id
                    );

                    eliminarDelPresupuesto(id);

                    guardarCatalogo();

                    actualizarInterfaz();

                    notificar("Mueble eliminado.");
                }
            }

        } catch (error) {
            notificar(error.message, "error");
        }
    });

// Eventos del presupuesto

obtenerElemento("lista-presupuesto")
    .addEventListener("click", evento => {

        const boton = evento.target.closest("[data-accion]");

        if (!boton || !catalogoCargado) return;

        const id = Number(boton.dataset.id);
        const accion = boton.dataset.accion;

        const producto = presupuesto.find(
            producto => producto.id === id
        );

        if (!producto) return;

        try {

            if (accion === "sumar") {
                modificarCantidad(id, producto.cantidad + 1);
            }

            if (accion === "restar") {
                modificarCantidad(id, producto.cantidad - 1);
            }

            if (accion === "quitar") {
                eliminarDelPresupuesto(id);
                notificar("Producto eliminado del presupuesto.");
            }

            renderizarPresupuesto();

        } catch (error) {
            notificar(error.message, "error");
        }
    });

// Vaciar presupuesto

obtenerElemento("vaciar-presupuesto")
    .addEventListener("click", async () => {

        if (!catalogoCargado) return;

        const resultado = await Swal.fire({
            title: "¿Vaciar presupuesto?",
            text: "Se eliminarán todos los muebles seleccionados.",
            icon: "warning",
            showCancelButton: true,
            confirmButtonText: "Sí, vaciar",
            cancelButtonText: "Cancelar"
        });

        if (resultado.isConfirmed) {

            vaciarPresupuesto();
            renderizarPresupuesto();

            notificar("Presupuesto vaciado.");
        }
    });

// Mostrar cotización definitiva

function mostrarCotizacion(cotizacion) {

    const {
        numero,
        fecha,
        cliente,
        productos,
        total,
        anticipo,
        saldo
    } = cotizacion;

    obtenerElemento("resultado-presupuesto").innerHTML = `
        <div class="resultado">

            <h3>Cotización confirmada</h3>

            <p><strong>Número:</strong> ${escaparHTML(numero)}</p>

            <p><strong>Fecha:</strong> ${escaparHTML(fecha)}</p>

            <p><strong>Cliente:</strong> ${escaparHTML(cliente)}</p>

            <hr>

            ${productos.map(producto => `
                <p>
                    ${escaparHTML(producto.nombre)}
                    x ${producto.cantidad} —
                    ${formatoPrecio(producto.subtotal)}
                </p>
            `).join("")}

            <hr>

            <p class="total">
                Total: ${formatoPrecio(total)}
            </p>

            <p>Anticipo del 50%: ${formatoPrecio(anticipo)}</p>

            <p>Saldo restante: ${formatoPrecio(saldo)}</p>

            <p>Estado: Cotización confirmada</p>

        </div>
    `;
}

// Confirmar presupuesto

obtenerElemento("confirmar-presupuesto")
    .addEventListener("click", async () => {

        if (!catalogoCargado) return;

        const cliente = obtenerElemento("nombre-cliente").value.trim();

        if (!cliente) {
            notificar("Ingresá el nombre del cliente.", "error");
            return;
        }

        if (presupuesto.length === 0) {
            notificar("El presupuesto está vacío.", "error");
            return;
        }

        const total = calcularTotalPresupuesto();

        const resultado = await Swal.fire({
            title: "¿Confirmar presupuesto?",
            text: `Total de la cotización: ${formatoPrecio(total)}`,
            icon: "question",
            showCancelButton: true,
            confirmButtonText: "Confirmar",
            cancelButtonText: "Cancelar"
        });

        if (!resultado.isConfirmed) return;

        try {

            const cotizacion = generarCotizacion(cliente);

            mostrarCotizacion(cotizacion);

            vaciarPresupuesto();

            renderizarPresupuesto();

            obtenerElemento("nombre-cliente").value = "";

            Swal.fire({
                title: "¡Presupuesto confirmado!",
                text: `Número de cotización: ${cotizacion.numero}`,
                icon: "success",
                confirmButtonText: "Aceptar"
            });

        } catch (error) {
            notificar(error.message, "error");
        }
    });

// Filtros del catálogo

obtenerElemento("buscar-mueble")
    .addEventListener("input", () => {
        if (catalogoCargado) renderizarMuebles();
    });

obtenerElemento("filtro-categoria")
    .addEventListener("change", () => {
        if (catalogoCargado) renderizarMuebles();
    });

obtenerElemento("filtro-presupuesto")
    .addEventListener("input", () => {
        if (catalogoCargado) renderizarMuebles();
    });

// Inicialización

iniciarSimulador();