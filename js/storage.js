// Gestión del almacenamiento local

const CLAVES_STORAGE = {
    catalogo: "catalogoMuebles",
    presupuesto: "presupuestoMuebles",
    cotizacion: "ultimaCotizacion"
};

function guardarDatos(clave, datos) {
    localStorage.setItem(clave, JSON.stringify(datos));
}

function obtenerDatos(clave, valorInicial = null) {
    const datos = localStorage.getItem(clave);

    if (datos === null) {
        return valorInicial;
    }

    try {
        return JSON.parse(datos);
    } catch (error) {
        return valorInicial;
    }
}

function modificarDatos(clave, nuevosDatos) {
    guardarDatos(clave, nuevosDatos);
}

function eliminarDatos(clave) {
    localStorage.removeItem(clave);
}

function vaciarPresupuestoGuardado() {
    eliminarDatos(CLAVES_STORAGE.presupuesto);
}

function vaciarStorageSimulador() {
    Object.values(CLAVES_STORAGE).forEach(clave => {
        eliminarDatos(clave);
    });
}