<?php
/**
 * SIGDIS - SISTEMA INSTITUCIONAL DE CAPTURA Y GENERACIÓN DE FICHAS CASA X CASA
 * index.php - Formulario Principal
 */
?>
<!DOCTYPE html>
<html lang="es">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>SIGDIS - Captura Institucional</title>
    <script src="https://cdn.tailwindcss.com"></script>
    <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;600;800&display=swap" rel="stylesheet">
    <style>
        :root {
            --guinda: #691C32;
            --dorado: #BC955C;
            --verde: #235B4E;
            --crema: #F4F1ED;
        }
        body { 
            font-family: 'Inter', sans-serif; 
            background-color: var(--crema);
            background-image: radial-gradient(var(--guinda) 0.5px, transparent 0.5px);
            background-size: 24px 24px;
            background-attachment: fixed;
            color: #1e293b;
        }
        .form-card { @apply bg-white p-8 rounded-xl shadow-sm mb-8 relative overflow-hidden border-l-4; }
        .card-guinda { border-color: var(--guinda); }
        .card-verde { border-color: var(--verde); }
        .card-blue { border-color: #2B4C7E; }
        .card-orange { border-color: #D97706; }
        .label-caps { @apply text-[10px] font-black uppercase tracking-[0.15em] text-slate-400 mb-1.5 block; }
        .input-std { @apply w-full p-2.5 bg-white/50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-[#691C32] focus:border-transparent outline-none transition-all font-medium text-slate-700 text-sm; }
        .btn-guinda { @apply group relative px-16 py-5 bg-[#691C32] text-white rounded-full font-black text-[10px] tracking-[0.3em] shadow-2xl hover:scale-105 transition-all overflow-hidden border-2 border-[#BC955C]; }
        .btn-verde { @apply bg-[#235B4E] text-white rounded-lg font-black text-[10px] px-4 py-2 hover:opacity-90 transition-all tracking-widest shadow-sm; }
    </style>
</head>
<body class="text-slate-900">

    <nav class="bg-white/90 backdrop-blur-md border-b border-[#BC955C]/20 sticky top-0 z-50 shadow-sm">
        <div class="flex h-24">
            <!-- Contenido principal -->
            <div class="flex-1 flex items-center justify-between px-10">
                <div class="flex items-center gap-10">
                    <div class="flex items-center gap-5">
                        <img src="/web/assets/img/corazon-snfondo.png" alt="Logo" class="h-14 w-auto drop-shadow-sm">
                        <div class="w-px h-10 bg-slate-200"></div>
                        <img src="/web/assets/img/ajosobse.png" alt="Mascota" class="h-14 w-auto drop-shadow-sm">
                    </div>
                    
                    <div class="flex flex-col">
                        <h1 class="text-4xl font-black tracking-tighter text-[#691C32] leading-none flex items-baseline gap-2">
                            SIGDIS
                            <span class="text-[10px] font-mono text-[#BC955C] tracking-normal font-medium">v2.5.0</span>
                        </h1>
                        <p class="text-[10px] font-black text-[#BC955C] uppercase tracking-[0.2em] mt-1">
                            Sistema de Gestión de Datos e Información SOBSE
                        </p>
                    </div>
                </div>

                <div class="flex gap-3">
                    <a href="historico.php" class="px-6 py-2.5 bg-white text-[#691C32] border-2 border-slate-200 rounded-lg font-black text-[10px] tracking-widest hover:border-[#691C32] transition-all">
                        HISTÓRICO
                    </a>
                </div>
            </div>
        </div>
    </nav>

    <main class="max-w-5xl mx-auto px-4 py-12 pb-40">
        <form action="guardar.php" method="POST" id="mainForm">
            
            <!-- INFORMACIÓN GENERAL -->
            <div class="form-card card-guinda">
                <h2 class="text-lg font-black text-[#691C32] mb-8 flex items-center gap-3">
                    <span class="font-mono text-[#BC955C] opacity-50">01/</span>
                    INFORMACIÓN GENERAL
                </h2>
                <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                    <div>
                        <label class="label-caps">Dirección General</label>
                        <select name="dg" id="dg" required class="input-std"></select>
                    </div>
                    <div>
                        <label class="label-caps">Eje</label>
                        <select name="eje" id="eje" required class="input-std"></select>
                    </div>
                    <div class="md:col-span-2">
                        <label class="label-caps">Programa</label>
                        <select name="programa" id="programa" required class="input-std"></select>
                    </div>
                </div>
            </div>

            <!-- FRENTES -->
            <div class="form-card card-verde">
                <div class="flex justify-between items-center mb-8">
                    <h2 class="text-lg font-black text-[#235B4E] flex items-center gap-3">
                        <span class="font-mono text-[#BC955C] opacity-50">02/</span>
                        FRENTES DE OBRA
                    </h2>
                    <button type="button" onclick="addFrente()" class="btn-verde">+ AGREGAR FRENTE</button>
                </div>
                <div id="frentesContainer" class="space-y-8"></div>
            </div>

            <!-- IMPACTO -->
            <div class="form-card card-blue">
                <div class="flex justify-between items-center mb-8">
                    <h2 class="text-lg font-black text-[#2B4C7E] flex items-center gap-3">
                        <span class="font-mono text-[#BC955C] opacity-50">03/</span>
                        CONCEPTOS DE IMPACTO
                    </h2>
                    <button type="button" onclick="addImpacto()" class="text-[10px] font-black text-[#2B4C7E] hover:underline tracking-widest">+ AGREGAR CONCEPTO</button>
                </div>
                <div id="impactoContainer" class="space-y-4"></div>
            </div>

            <!-- OBRA -->
            <div class="form-card card-orange">
                <div class="flex justify-between items-center mb-8">
                    <h2 class="text-lg font-black text-[#D97706] flex items-center gap-3">
                        <span class="font-mono text-[#BC955C] opacity-50">04/</span>
                        CONCEPTOS DE OBRA
                    </h2>
                    <button type="button" onclick="addObra()" class="text-[10px] font-black text-[#D97706] hover:underline tracking-widest">+ AGREGAR ACCIÓN</button>
                </div>
                <div id="obraContainer" class="space-y-4"></div>
            </div>

            <div class="flex justify-center pt-10">
                <button type="submit" class="btn-guinda">
                    GUARDAR FICHA INSTITUCIONAL
                </button>
            </div>

        </form>
    </main>

    <script src="catalogo.js"></script>
    <script>
        // Lógica de formularios dinámicos
        function addFrente() {
            const id = Date.now();
            const html = `
                <div class="p-6 border border-slate-100 bg-slate-50/50 rounded-2xl relative frente-item">
                    <button type="button" onclick="this.parentElement.remove()" class="absolute top-4 right-4 text-slate-300 hover:text-red-500">×</button>
                    <div class="grid grid-cols-1 md:grid-cols-3 gap-6">
                        <div><label class="label-caps">Alcaldía</label><select name="frente_alcaldia[]" required class="input-std">${CATALOGO.ALCALDIAS.map(a => `<option value="${a}">${a}</option>`).join('')}</select></div>
                        <div><label class="label-caps">Colonia</label><input type="text" name="frente_colonia[]" required class="input-std uppercase-input"></div>
                        <div><label class="label-caps">Calle</label><input type="text" name="frente_calle[]" required class="input-std uppercase-input"></div>
                        <div><label class="label-caps">Avance %</label><input type="number" name="frente_avance[]" class="input-std"></div>
                        <div class="md:col-span-3">
                            <label class="label-caps mb-4">Contratos del Frente</label>
                            <div id="contratos_container_${id}" class="space-y-4">
                                <div class="grid grid-cols-1 md:grid-cols-3 gap-4 p-4 bg-white border border-slate-100 rounded-xl">
                                    <div><label class="label-caps">No. Contrato</label><input type="text" name="frente_${id}_con_num[]" class="input-std text-sm uppercase-input"></div>
                                    <div><label class="label-caps">Empresa</label><input type="text" name="frente_${id}_con_emp[]" class="input-std text-sm uppercase-input"></div>
                                    <div><label class="label-caps">Monto</label><input type="text" name="frente_${id}_con_mon[]" class="input-std text-sm"></div>
                                </div>
                            </div>
                            <button type="button" onclick="addContrato(${id})" class="mt-4 text-[10px] font-black text-indigo-600 hover:underline">+ AÑADIR CONTRATO</button>
                            <input type="hidden" name="frente_ids[]" value="${id}">
                        </div>
                    </div>
                </div>
            `;
            document.getElementById('frentesContainer').insertAdjacentHTML('beforeend', html);
        }

        function addContrato(frenteId) {
            const html = `
                <div class="grid grid-cols-1 md:grid-cols-3 gap-4 p-4 bg-white border border-slate-100 rounded-xl relative">
                    <button type="button" onclick="this.parentElement.remove()" class="absolute -top-2 -right-2 bg-white text-red-400 hover:text-red-600 rounded-full shadow-sm px-1">×</button>
                    <div><label class="label-caps">No. Contrato</label><input type="text" name="frente_${frenteId}_con_num[]" class="input-std text-sm uppercase-input"></div>
                    <div><label class="label-caps">Empresa</label><input type="text" name="frente_${frenteId}_con_emp[]" class="input-std text-sm uppercase-input"></div>
                    <div><label class="label-caps">Monto</label><input type="text" name="frente_${frenteId}_con_mon[]" class="input-std text-sm"></div>
                </div>
            `;
            document.getElementById(`contratos_container_${frenteId}`).insertAdjacentHTML('beforeend', html);
        }

        function addImpacto(nombre = '', cantidad = '', unidad = 'PERSONAS', isPredefined = false) {
            const html = `
                <div class="grid grid-cols-1 md:grid-cols-3 gap-6 p-6 bg-slate-50/50 rounded-lg border border-slate-100 relative group hover:border-[#2B4C7E]/30 transition-all">
                    <div>
                        <label class="label-caps">Concepto</label>
                        <select name="imp_nombre[]" class="input-std">
                            <option value="">Seleccione Concepto</option>
                            ${CATALOGO.CONCEPTOS_IMPACTO.map(c => `<option value="${c}" ${c === nombre ? 'selected' : ''}>${c}</option>`).join('')}
                            ${nombre && !CATALOGO.CONCEPTOS_IMPACTO.includes(nombre) ? `<option value="${nombre}" selected>${nombre}</option>` : ''}
                        </select>
                    </div>
                    <div>
                        <label class="label-caps">Cantidad</label>
                        <input type="text" name="imp_cant[]" value="${cantidad}" class="input-std font-mono font-black">
                    </div>
                    <div class="flex items-end gap-2">
                        <div class="flex-1">
                            <label class="label-caps">Unidad</label>
                            <select name="imp_unidad[]" class="input-std">
                                ${CATALOGO.UNIDADES.map(u => `<option value="${u}" ${u === unidad ? 'selected' : ''}>${u}</option>`).join('')}
                            </select>
                        </div>
                        ${!isPredefined ? `<button type="button" onclick="this.parentElement.parentElement.remove()" class="p-2.5 text-red-400 hover:text-red-600 text-xl font-bold">×</button>` : ''}
                    </div>
                </div>
            `;
            document.getElementById('impactoContainer').insertAdjacentHTML('beforeend', html);
        }

        function addObra() {
            const html = `
                <div class="grid grid-cols-1 md:grid-cols-4 gap-4 p-4 bg-slate-50 rounded-xl border border-slate-100">
                    <div><label class="label-caps">Acción</label><input type="text" name="obra_accion[]" class="input-std uppercase-input"></div>
                    <div><label class="label-caps">Elemento</label><input type="text" name="obra_elemento[]" class="input-std uppercase-input"></div>
                    <div><label class="label-caps">Cant.</label><input type="text" name="obra_cant[]" class="input-std"></div>
                    <div><label class="label-caps">Unidad</label><select name="obra_unidad[]" class="input-std">${CATALOGO.UNIDADES.map(u => `<option value="${u}">${u}</option>`).join('')}</select></div>
                </div>
            `;
            document.getElementById('obraContainer').insertAdjacentHTML('beforeend', html);
        }

        // Inicialización
        window.onload = () => {
            const dgSelect = document.getElementById('dg');
            dgSelect.innerHTML = '<option value="">Seleccione DG</option>' + CATALOGO.DGs.map(dg => `<option value="${dg}">${dg}</option>`).join('');
            
            dgSelect.onchange = (e) => {
                const dg = e.target.value;
                const ejeSelect = document.getElementById('eje');
                const progSelect = document.getElementById('programa');
                
                if(dg === 'ILIFE') {
                    ejeSelect.innerHTML = '<option value="">N/A</option>';
                    ejeSelect.disabled = true;
                    progSelect.innerHTML = `<option value="${CATALOGO.PROGRAMAS.ILIFE.NA[0]}">${CATALOGO.PROGRAMAS.ILIFE.NA[0]}</option>`;
                    progSelect.disabled = true;
                } else {
                    ejeSelect.disabled = false;
                    ejeSelect.innerHTML = '<option value="">Seleccione Eje</option>' + CATALOGO.EJEs.map(eje => `<option value="${eje}">${eje}</option>`).join('');
                    progSelect.innerHTML = '<option value="">Seleccione Programa</option>';
                    progSelect.disabled = false;
                }
            };

            document.getElementById('eje').onchange = (e) => {
                const dg = dgSelect.value;
                const eje = e.target.value;
                const progs = CATALOGO.PROGRAMAS[dg]?.[eje] || [];
                document.getElementById('programa').innerHTML = '<option value="">Seleccione Programa</option>' + progs.map(p => `<option value="${p}">${p}</option>`).join('');
            };

            // Default items
            addFrente();
            addImpacto('POBLACIÓN BENEFICIADA', '', 'PERSONAS', false);
            addObra();

            // Force uppercase
            document.addEventListener('input', (e) => {
                if(e.target.classList.contains('uppercase-input')) {
                    e.target.value = e.target.value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toUpperCase();
                }
            });
        };
    </script>
</body>
</html>
