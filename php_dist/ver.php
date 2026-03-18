<?php
/**
 * SIGDIS - ver.php
 */
$id = $_GET['id'] ?? die('ID requerido');
$parts = explode('|', $id);
$anio = $parts[3];
$file = "data/fichas/$anio/" . str_replace('|', '_', $id) . '.json';

if (!file_exists($file)) die('Ficha no encontrada');
$f = json_decode(file_get_contents($file), true);
?>
<!DOCTYPE html>
<html lang="es">
<head>
    <meta charset="UTF-8">
    <title>SIGDIS - Detalle <?= $id ?></title>
    <script src="https://cdn.tailwindcss.com"></script>
    <style>
        :root {
            --guinda: #691C32;
            --dorado: #BC955C;
            --verde: #235B4E;
            --crema: #F4F1ED;
        }
        body { font-family: 'Inter', sans-serif; background-color: white; }
        .header-print { background-color: var(--guinda); color: white; border-bottom: 4px solid var(--dorado); }
        .label-caps { @apply block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1; }
        .section-title { @apply text-sm font-black text-[#691C32] border-b-2 border-[#BC955C]/30 pb-1 mb-4 uppercase tracking-tighter; }
        @media print {
            .no-print { display: none; }
            body { background: white; }
        }
    </style>
</head>
<body class="text-slate-900">

    <div class="header-print p-6 no-print flex justify-between items-center">
        <div class="flex items-center gap-6">
            <div class="flex items-center gap-3 bg-white/10 p-2 rounded-lg border border-white/20">
                <img src="/web/assets/img/corazon-snfondo.png" alt="Logo" class="h-12 w-auto">
                <div class="w-px h-10 bg-white/20 mx-2"></div>
                <img src="/web/assets/img/ajosobse.png" alt="Mascota" class="h-12 w-auto">
            </div>
            <div>
                <h1 class="text-2xl font-black tracking-tighter leading-none">SIGDIS</h1>
                <p class="text-[10px] font-bold text-[#BC955C] uppercase tracking-[0.2em] mt-1">VISTA DE DETALLE INSTITUCIONAL</p>
            </div>
        </div>
        <div class="flex gap-4">
            <button onclick="window.print()" class="px-6 py-2 bg-[#BC955C] text-white rounded-xl font-bold text-sm shadow-lg">IMPRIMIR FICHA</button>
            <a href="historico.php" class="px-6 py-2 border border-white/30 text-white rounded-xl font-bold text-sm">VOLVER</a>
        </div>
    </div>

    <div class="max-w-4xl mx-auto p-12 bg-white">
        
        <div class="flex justify-between items-start mb-12 border-b-4 border-[#691C32] pb-8">
            <div class="flex items-center gap-4">
                <img src="/web/assets/img/corazon-snfondo.png" alt="Logo" class="h-20 w-auto">
                <div>
                    <h2 class="text-3xl font-black text-[#691C32] tracking-tighter"><?= $f['id'] ?></h2>
                    <p class="text-xs font-bold text-[#BC955C] uppercase tracking-widest"><?= $f['infoGeneral']['dg'] ?></p>
                </div>
            </div>
            <div class="text-right">
                <p class="text-[10px] font-black text-slate-400 uppercase">FECHA DE GENERACIÓN</p>
                <p class="text-sm font-bold"><?= date('d/m/Y', strtotime($f['fechaCreacion'])) ?></p>
            </div>
        </div>

        <div class="grid grid-cols-2 gap-12 mb-12">
            <section>
                <h3 class="section-title">Información General</h3>
                <div class="space-y-4">
                    <div><p class="label-caps">DG</p><p class="font-bold text-slate-700"><?= $f['infoGeneral']['dg'] ?></p></div>
                    <div><p class="label-caps">Eje</p><p class="font-bold text-slate-700"><?= $f['infoGeneral']['eje'] ?></p></div>
                    <div><p class="label-caps">Programa</p><p class="font-bold text-slate-700"><?= $f['infoGeneral']['programa'] ?></p></div>
                </div>
            </section>
            <section class="bg-slate-50 p-6 rounded-2xl border border-slate-100 flex flex-col items-center justify-center">
                <img src="/web/assets/img/ajosobse.png" alt="Mascota" class="h-32 w-auto opacity-20 grayscale mb-2">
                <p class="text-[8px] font-bold text-slate-300 uppercase tracking-widest">Identidad Institucional SOBSE</p>
            </section>
        </div>

        <section class="mb-12">
            <h3 class="section-title">Conceptos de Impacto</h3>
            <div class="grid grid-cols-3 gap-4">
                <?php foreach($f['impacto'] as $i): ?>
                <div class="bg-slate-50 p-3 rounded-xl border border-slate-100">
                    <p class="label-caps"><?= $i['nombre'] ?></p>
                    <p class="text-sm font-black text-slate-800"><?= $i['cantidad'] ?> <span class="text-[10px] text-slate-400"><?= $i['unidad'] ?></span></p>
                </div>
                <?php endforeach; ?>
            </div>
        </section>

        <section class="mb-12">
            <h3 class="section-title">Frentes de Obra</h3>
            <?php foreach($f['frentes'] as $fr): ?>
            <div class="border-l-4 border-emerald-500 pl-6 py-2 mb-4">
                <p class="text-sm font-bold text-slate-800"><?= $fr['calle'] ?>, <?= $fr['colonia'] ?>, <?= $fr['alcaldia'] ?></p>
                <p class="text-xs text-slate-500"><?= $fr['avance'] ?>%</p>
                <div class="mt-2 space-y-1">
                    <?php foreach($fr['contratos'] as $c): ?>
                        <p class="text-[10px] text-slate-400 font-bold uppercase"><?= $c['numero'] ?> | <?= $c['empresa'] ?> | <?= $c['monto'] ?></p>
                    <?php endforeach; ?>
                </div>
            </div>
            <?php endforeach; ?>
        </section>

        <section>
            <h3 class="section-title">Conceptos de Obra</h3>
            <table class="w-full text-left text-sm border-collapse">
                <thead class="bg-[#691C32] text-white uppercase text-[10px] tracking-widest">
                    <tr><th class="p-3">Acción</th><th class="p-3">Elemento</th><th class="p-3 text-right">Cant.</th><th class="p-3">Unidad</th></tr>
                </thead>
                <tbody class="divide-y border-b border-slate-200">
                    <?php foreach($f['obra'] as $o): ?>
                    <tr><td class="p-3 font-bold text-slate-700"><?= $o['accion'] ?></td><td class="p-3 text-slate-600"><?= $o['elemento'] ?></td><td class="p-3 text-right font-black"><?= $o['cantidad'] ?></td><td class="p-3 text-xs text-slate-400 italic"><?= $o['unidad'] ?></td></tr>
                    <?php endforeach; ?>
                </tbody>
            </table>
        </section>

        <div class="mt-12 no-print flex gap-4">
            <button onclick="window.print()" class="bg-[#691C32] text-white px-8 py-3 rounded-xl font-black shadow-lg">IMPRIMIR FICHA</button>
            <a href="historico.php" class="bg-slate-100 text-slate-600 px-8 py-3 rounded-xl font-bold">VOLVER AL HISTÓRICO</a>
        </div>
    </div>
</body>
</html>
