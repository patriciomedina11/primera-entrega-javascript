// Gestión del presupuesto de muebles

let presupuesto = obtenerDatos(CLAVES_STORAGE.presupuesto, []) || [];

// Guardar presupuesto actualizado

function guardarPresupuesto() {
    modificarDatos(CLAVES_STORAGE.presupuesto, presupuesto);
}

// Agregar muebles al presupuesto

function agregarAlPresupuesto(mueble, cantidad) {

    const { id, nombre, precio, stock } = mueble;

    const productoExistente = presupuesto.find(
        producto => producto.id === id
    );

    const cantidadActual = productoExistente
        ? productoExistente.cantidad
        : 0;

    const cantidadTotal = cantidadActual + cantidad;

    if (!Number.isInteger(cantidad) || cantidad <= 0) {
        throw new Error("Ingresá una cantidad válida.");
    }

    if (cantidadTotal > stock) {
        throw new Error("No hay suficiente stock disponible.");
    }

    if (productoExistente) {
        productoExistente.cantidad = cantidadTotal;
    } else {
        presupuesto.push({
            id,
            nombre,
            precio,
            stock,
            cantidad
        });
    }

    guardarPresupuesto();
}

// Modificar cantidades

function modificarCantidad(id, nuevaCantidad) {

    const producto = presupuesto.find(
        producto => producto.id === id
    );

    if (!producto) {
        throw new Error("Producto no encontrado.");
    }

    if (!Number.isInteger(nuevaCantidad) || nuevaCantidad <= 0) {
        throw new Error("La cantidad debe ser mayor a cero.");
    }

    if (nuevaCantidad > producto.stock) {
        throw new Error("Stock insuficiente.");
    }

    producto.cantidad = nuevaCantidad;

    guardarPresupuesto();
}

// Eliminar un producto del presupuesto

function eliminarDelPresupuesto(id) {

    presupuesto = presupuesto.filter(
        producto => producto.id !== id
    );

    guardarPresupuesto();
}

// Vaciar presupuesto

function vaciarPresupuesto() {

    presupuesto = [];

    vaciarPresupuestoGuardado();
}

// Calcular cantidad total de productos

function calcularUnidades() {

    return presupuesto.reduce(
        (total, producto) => total + producto.cantidad,
        0
    );
}

// Calcular importe total

function calcularTotalPresupuesto() {

    return presupuesto.reduce(
        (total, producto) =>
            total + producto.precio * producto.cantidad,
        0
    );
}

// Calcular anticipo y saldo restante

function calcularResumenPresupuesto() {

    const total = calcularTotalPresupuesto();
    const anticipo = total * 0.5;
    const saldo = total - anticipo;

    return {
        total,
        anticipo,
        saldo,
        unidades: calcularUnidades()
    };
}

// Generar cotización definitiva

function generarCotizacion(nombreCliente) {

    if (presupuesto.length === 0) {
        throw new Error("El presupuesto está vacío.");
    }

    const cliente = nombreCliente.trim();

    if (!cliente) {
        throw new Error("Ingresá el nombre del cliente.");
    }

    const resumen = calcularResumenPresupuesto();

    const cotizacion = {
        numero: `COT-${Date.now()}`,
        fecha: new Date().toLocaleString("es-AR"),
        cliente,
        productos: presupuesto.map(producto => ({
            ...producto,
            subtotal: producto.precio * producto.cantidad
        })),
        ...resumen
    };

    guardarDatos(CLAVES_STORAGE.cotizacion, cotizacion);

    return cotizacion;
}
