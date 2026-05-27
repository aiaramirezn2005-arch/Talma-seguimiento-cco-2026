// Variable global para generar los IDs únicos de mis temporizadores y servicios en el monitor
let contadorTimerId = 0;

window.onload = function () {

    // Verifico si existen servicios guardados
    const serviciosGuardados =
        JSON.parse(localStorage.getItem('serviciosCCO')) || [];

    // Si hay datos, los vuelvo a pintar
    if (serviciosGuardados.length > 0) {

        serviciosGuardados.forEach(servicio => {

            crearFilaEnTabla(servicio);

            // Recupero estado visual
            setTimeout(() => {
                cambiarEstadoTrazabilidad(
                    servicio.id,
                    servicio.estadoTrazabilidad
                );
            }, 50);

        });

    }

};
// FUNCIÓN PRINCIPAL: Captura los datos del CCO, calcula los tiempos de rampa y los procesa
function asignarServicio() {
    // 1. Capturo los elementos que ingresé en mi formulario web
    const vuelo = document.getElementById('vuelo').value.toUpperCase();
    const matricula = document.getElementById('matricula').value.toUpperCase();
    const pea = document.getElementById('pea').value;
    const personal = document.getElementById('personal').value;
    const estadoAuxiliar = document.getElementById('estadoAuxiliar').value;

    // 2. Mis validaciones de seguridad para evitar ingresar campos vacíos al CCO
    if (vuelo === "" || pea === "" || personal === "") {
        alert("ALERTA CCO: Por favor, complete los campos obligatorios (Vuelo, PEA y Auxiliar).");
        return;
    }

    // 3. Evalúo si el destino del auxiliar es una PEA Remota (mi Zona 600)
    const esRemota = pea.startsWith("6");

    // 4. Mi algoritmo de asignación de tiempos basado en mis reglas de negocio en rampa
    let minutesAsignados = 10; // Tiempo por defecto
    
    if (estadoAuxiliar === "En BASE") {
        // Regla 1: De base a cualquier PEA me toma de 20 a 25 minutos (uso 22 min como promedio estándar)
        minutesAsignados = 22; 
    } else if (estadoAuxiliar === "En PEA") {
        if (esRemota) {
            // Regla 3: Si se mueve de una PEA a otra que es Remota me toma 15 minutos
            minutesAsignados = 15;
        } else {
            // Regla 2: Si se mueve entre PEAs estándar no remotas me toma 10 minutos
            minutesAsignados = 10;
        }
    }

    // Multiplico por 60 para pasar mis minutos calculados a segundos reales
    const segundosTotales = minutesAsignados * 60;
    
    // Calculo la marca de tiempo exacta en el futuro en que vencerá este servicio (en milisegundos)
    const tiempoDestinoMs = Date.now() + (segundosTotales * 1000);

    // Genero mi clave/ID único para guardar este registro específico en mi base de datos local
    const idUnicoServicio = `srv-${Date.now()}`;

    // 5. Estructuro el objeto con los datos exactos que requiere mi sistema
    const nuevoServicio = {
        id: idUnicoServicio,
        vuelo: vuelo,
        matricula: matricula,
        pea: pea,
        esRemota: esRemota,
        personal: personal,
        estadoAuxiliar: estadoAuxiliar, 
        estadoTrazabilidad: "Esperando Movilidad", // Mi estado inicial por defecto
        tiempoDestinoMs: tiempoDestinoMs,
        observacion: ""
    };

    // 6. SOLUCIÓN AQUÍ: Almaceno permanentemente mi servicio llamando a la función correcta
    guardarServicioEnLocal(nuevoServicio);

    // 7. Mando a pintar la fila correspondiente en la tabla de mi monitor
    crearFilaEnTabla(nuevoServicio);

    // 8. Reseteo mi formulario para dejarlo limpio para mi siguiente registro operativo
    document.getElementById('vueloForm').reset();
}

// FUNCIÓN DE RENDERIZADO: Construye dinámicamente el HTML de la fila en mi monitor
function crearFilaEnTabla(servicio) {
    contadorTimerId++;
    const idTimerActual = `timer-${contadorTimerId}`;
    const idObsContenedor = `obs-cont-${servicio.id}`;
    const idObsInput = `obs-input-${servicio.id}`;
    
    const tabla = document.getElementById('tablaServicios').getElementsByTagName('tbody')[0];
    const nuevaFila = tabla.insertRow(0);
    nuevaFila.setAttribute('id', servicio.id); 

    // Lógica visual para mis observaciones: si ya tienen texto las muestro, sino las mantengo ocultas
    const mostrarObservacion = servicio.observacion !== "" ? "block" : "none";

    // Inyecto mis etiquetas HTML con los estilos corporativos que definí
    nuevaFila.innerHTML = `
        <td>
            <div style="font-weight: bold; color: #1e293b; font-size: 14px;">${servicio.vuelo}</div>
            <div style="font-size: 11px; color: #64748b; font-weight: 600;">Matrícula: ${servicio.matricula ? servicio.matricula : 'N/A'}</div>
        </td>
        <td>
            <div style="font-weight: 700; color: #052c65; font-size: 13px; margin-bottom: 4px;">PEA DESTINO: ${servicio.pea} ${servicio.esRemota ? '(REMOTA)' : ''}</div>
            <div style="font-size: 12px; color: #475569; margin-bottom: 8px;">Asignado: <strong>${servicio.personal}</strong> (${servicio.estadoAuxiliar})</div>
            
            <div class="actions-trazabilidad" style="display: flex; gap: 5px; flex-wrap: wrap;">
                <button onclick="cambiarEstadoTrazabilidad('${servicio.id}', 'Esperando Movilidad')" style="padding: 4px 8px; font-size: 10px; font-weight: bold; cursor: pointer; border-radius: 4px; border: 1px solid #cbd5e1; background: #f8fafc;">Esperando movilidad</button>
                <button onclick="cambiarEstadoTrazabilidad('${servicio.id}', 'Personal en Movilidad')" style="padding: 4px 8px; font-size: 10px; font-weight: bold; cursor: pointer; border-radius: 4px; border: 1px solid #cbd5e1; background: #f8fafc;">Personal en movilidad</button>
                <button onclick="cambiarEstadoTrazabilidad('${servicio.id}', 'Llegada de Personal')" style="padding: 4px 8px; font-size: 10px; font-weight: bold; cursor: pointer; border-radius: 4px; border: 1px solid #10b981; background: #10b981; color: white;">Llegada de personal</button>
            </div>
        </td>
        <td style="text-align: right; vertical-align: middle; width: 30%;">
            <div id="${idTimerActual}" style="font-size: 13px; font-weight: bold; color: #052c65; margin-bottom: 5px; font-variant-numeric: tabular-nums;">
                ⏳ ETA: Calculando...
            </div>
            
            <span id="badge-${servicio.id}" style="padding: 4px 10px; border-radius: 20px; font-size: 10px; font-weight: bold; display: inline-block; margin-bottom: 8px; background-color: #e2e8f0; color: #475569;">
                STATUS: ${servicio.estadoTrazabilidad.toUpperCase()}
            </span>

            <div id="${idObsContenedor}" style="display: ${mostrarObservacion}; margin-top: 5px; text-align: left;">
                <label style="display:block; font-size:10px; font-weight:bold; color:#dc2626; margin-bottom:2px;">OBSERVACIÓN POR RETRASO:</label>
                <input type="text" id="${idObsInput}" value="${servicio.observacion}" placeholder="Escriba el motivo aquí..." onchange="guardarObservacionTexto('${servicio.id}', this.value)" style="width: 100%; padding: 6px; font-size: 11px; border: 1px solid #fca5a5; background: #fef2f2; border-radius: 4px; color: #991b1b;">
            </div>
        </td>
    `;

    // Lanzo el conteo regresivo basado en hilos individuales pasando la hora de destino calculada
    iniciarCuentaRegresivaReal(idTimerActual, servicio.tiempoDestinoMs, servicio.id);
}

// MOTOR DEL TEMPORIZADOR: Controla el segundero usando marcas de tiempo absolutas
function iniciarCuentaRegresivaReal(idElemento, tiempoDestinoMs, idServicio) {
    const contenedorTimer = document.getElementById(idElemento);
    const contenedorObs = document.getElementById(`obs-cont-${idServicio}`);

    const intervalo = setInterval(function() {
        // Consulto mi localStorage para verificar si ya presioné "Llegada de Personal" y congelar el reloj
        const servicios = JSON.parse(localStorage.getItem('serviciosCCO')) || [];
        const servActual = servicios.find(s => s.id === idServicio);
        
        if (servActual && servActual.estadoTrazabilidad === "Llegada de Personal") {
            clearInterval(intervalo);
            contenedorTimer.innerHTML = "✅ SERVICIO FINALIZADO";
            contenedorTimer.style.color = "#10b981"; // Pinto en verde de éxito operativo
            return;
        }

        const tiempoActualMs = Date.now();
        const tiempoRestanteSegundos = Math.floor((tiempoDestinoMs - tiempoActualMs) / 1000);

        // Si el tiempo del ETA expira (llega a cero o menos) sin registrar la llegada
        if (tiempoRestanteSegundos <= 0) {
            clearInterval(intervalo);
            contenedorTimer.innerHTML = "⚠️ ¡RETRASO OPERATIVO!";
            contenedorTimer.style.color = "#dc2626"; // Alerta roja en rampa
            
            // Fuerza a desplegar mi campo de texto para redactar las observaciones del retraso
            if (contenedorObs) {
                contenedorObs.style.display = "block";
            }
            return;
        }

        // Formateo matemático para estructurar mi reloj en MM:SS
        const minutos = Math.floor(tiempoRestanteSegundos / 60);
        const segundos = tiempoRestanteSegundos % 60;
        
        const minutosFormateados = minutos < 10 ? `0${minutos}` : minutos;
        const segundosFormateados = segundos < 10 ? `0${segundos}` : segundos;

        contenedorTimer.innerHTML = `⏳ ETA: ${minutosFormateados}:${segundosFormateados}`;
        
        // Alerta preventiva visual: si quedan menos de 2 minutos, cambio el texto a color ámbar
        if (tiempoRestanteSegundos < 120) {
            contenedorTimer.style.color = "#d97706"; 
        }
    }, 1000);
}

// MI INTERFAZ CON LOCALSTORAGE: Modifica los estados en vivo y los guarda permanentemente
function cambiarEstadoTrazabilidad(idServicio, nuevoEstado) {
    const badge = document.getElementById(`badge-${idServicio}`);
    if (badge) {
        badge.innerHTML = `STATUS: ${nuevoEstado.toUpperCase()}`;
        
        // Lógica de colores dinámicos que asigné para cada uno de mis nuevos estados
        if (nuevoEstado === 'Esperando Movilidad') { 
            badge.style.backgroundColor = '#f1f5f9'; badge.style.color = '#475569'; 
        }
        if (nuevoEstado === 'Personal en Movilidad') { 
            badge.style.backgroundColor = '#fef3c7'; badge.style.color = '#d97706'; 
        }
        if (nuevoEstado === 'Llegada de Personal') { 
            badge.style.backgroundColor = '#d1fae5'; badge.style.color = '#065f46'; 
        }
    }

    // PERSISTENCIA: Busco mi registro exacto en mi arreglo y actualizo su estado de trazabilidad
    let servicios = JSON.parse(localStorage.getItem('serviciosCCO')) || [];
    servicios = servicios.map(servicio => {
        if (servicio.id === idServicio) {
            servicio.estadoTrazabilidad = nuevoEstado;
        }
        return servicio;
    });
    // Vuelvo a guardar mi cadena JSON actualizada para que no se borre al cerrar la pestaña
    localStorage.setItem('serviciosCCO', JSON.stringify(servicios));
}

// Captura las justificaciones textuales escritas en rampa y las sincroniza en la base de datos
function guardarObservacionTexto(idServicio, texto) {
    let servicios = JSON.parse(localStorage.getItem('serviciosCCO')) || [];
    servicios = servicios.map(servicio => {
        if (servicio.id === idServicio) {
            servicio.observacion = texto;
        }
        return servicio;
    });
    localStorage.setItem('serviciosCCO', JSON.stringify(servicios));
}

// MÓDULO DE ALMACENAMIENTO LOCAL (CON NOMBRE CORREGIDO)
function guardarServicioEnLocal(servicio) {
    let servicios = [];
    if(localStorage.getItem('serviciosCCO')) {
        servicios = JSON.parse(localStorage.getItem('serviciosCCO'));
    }
    servicios.push(servicio);
    localStorage.setItem('serviciosCCO', JSON.stringify(servicios));
}

function cargarServiciosGuardados() {
    if(localStorage.getItem('serviciosCCO')) {
        const servicios = JSON.parse(localStorage.getItem('serviciosCCO'));
        
        // Recorro secuencialmente mis servicios guardados y los vuelvo a inyectar al monitor
        servicios.forEach(function(servicio) {
            crearFilaEnTabla(servicio);
            
            // Aplico un pequeño desfase de tiempo para que los badges carguen sus colores correspondientes al iniciar
            setTimeout(() => {
                cambiarEstadoTrazabilidad(servicio.id, servicio.estadoTrazabilidad);
            }, 40);
        });
    }
}

// ===============================
// EVITAR DUPLICADOS VISUALES
// ===============================

function limpiarTablaAntesDeCargar() {

    const tbody =
        document.querySelector('#tablaServicios tbody');

    tbody.innerHTML = '';
}

// ========================================
// LIMPIAR SERVICIOS FINALIZADOS
// ========================================

function limpiarFinalizados() {

    const confirmar = confirm(
        "¿Desea eliminar todos los servicios finalizados?"
    );

    if (!confirmar) return;

    // Obtengo servicios guardados
    let servicios =
        JSON.parse(localStorage.getItem('serviciosCCO')) || [];

    // Filtrar solo los NO finalizados
    servicios = servicios.filter(servicio =>
        servicio.estadoTrazabilidad !== "Llegada de Personal"
    );

    // Guardar nuevamente
    localStorage.setItem(
        'serviciosCCO',
        JSON.stringify(servicios)
    );

    // Limpiar tabla visual
    const tbody =
        document.querySelector('#tablaServicios tbody');

    tbody.innerHTML = '';

    // Volver a cargar servicios restantes
    servicios.forEach(servicio => {

        crearFilaEnTabla(servicio);

        setTimeout(() => {

            cambiarEstadoTrazabilidad(
                servicio.id,
                servicio.estadoTrazabilidad
            );

        }, 50);

    });

    alert("Servicios finalizados eliminados correctamente.");
}