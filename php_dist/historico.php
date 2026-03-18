<?php
/**
 * SIGDIS - historico.php
 */
$dg_filter = $_GET['dg'] ?? '';
$anio_filter = $_GET['anio'] ?? '';

$fichas = [];
if (is_dir('data/fichas')) {
    $years = scandir('data/fichas');
    foreach ($years as $y) {
        if ($y === '.' || $y === '..') continue;
        if ($anio_filter && $y !== $anio_filter) continue;
        
        $files = scandir("data/fichas/$y");
        foreach ($files as $f) {
            if (str_ends_with($f, '.json')) {
                $data = json_decode(file_get_contents("data/fichas/$y/$f"), true);
                if ($dg_filter && $data['infoGeneral']['dg'] !== $dg_filter) continue;
                $fichas[] = $data;
            }
        }
    }
}
?>
<!DOCTYPE html>
<html lang="es">
<head>
    <meta charset="UTF-8">
    <title>SIGDIS - Histórico</title>
    <script src="https://cdn.tailwindcss.com"></script>
    <style>
        body { font-family: 'Inter', sans-serif; background-color: #F4F1ED; }
    </style>
</head>
<body class="text-slate-900">
    <nav class="bg-[#691C32] border-b border-[#BC955C] p-4 mb-8">
        <div class="max-w-6xl mx-auto flex justify-between items-center px-4">
            <div class="flex items-center gap-4">
                <img src="/web/assets/img/corazon-snfondo.png" class="h-10">
                <h1 class="text-white font-black text-xl">SIGDIS</h1>
            </div>
            <a href="index.php" class="bg-[#BC955C] text-white px-4 py-2 rounded-lg font-bold">NUEVA CAPTURA</a>
        </div>
    </nav>
    <div class="max-w-6xl mx-auto px-4">
        <div class="flex justify-between items-center mb-8">
            <h1 class="text-2xl font-black text-[#691C32]">HISTÓRICO DE FICHAS</h1>
        </div>

        <div class="bg-white p-6 rounded-2xl shadow-sm mb-8 flex gap-4">
            <form class="flex gap-4 w-full">
                <select name="dg" class="p-2 border rounded-lg flex-1">
                    <option value="">Todas las DG</option>
                    <option value="DGCOP">DGCOP</option>
                    <option value="DGOIV">DGOIV</option>
                    <option value="ILIFE">ILIFE</option>
                </select>
                <button type="submit" class="bg-slate-800 text-white px-6 py-2 rounded-lg">FILTRAR</button>
            </form>
        </div>

        <div class="bg-white rounded-2xl shadow-sm overflow-hidden">
            <table class="w-full text-left">
                <thead class="bg-slate-50 border-b">
                    <tr>
                        <th class="p-4 text-xs font-black uppercase">ID</th>
                        <th class="p-4 text-xs font-black uppercase">DG / Programa</th>
                        <th class="p-4 text-xs font-black uppercase">Fecha</th>
                        <th class="p-4 text-xs font-black uppercase text-right">Acciones</th>
                    </tr>
                </thead>
                <tbody class="divide-y">
                    <?php foreach($fichas as $f): ?>
                    <tr>
                        <td class="p-4 font-mono text-xs font-bold text-indigo-600"><?= $f['id'] ?></td>
                        <td class="p-4">
                            <div class="font-bold"><?= $f['infoGeneral']['dg'] ?></div>
                            <div class="text-xs text-slate-500"><?= $f['infoGeneral']['programa'] ?></div>
                        </td>
                        <td class="p-4 text-sm"><?= date('d/m/Y', strtotime($f['fechaCreacion'])) ?></td>
                        <td class="p-4 text-right space-x-2">
                            <a href="ver.php?id=<?= $f['id'] ?>" class="text-indigo-600 font-bold">VER</a>
                            <a href="pdf.php?id=<?= $f['id'] ?>" class="text-red-600 font-bold">PDF</a>
                            <a href="excel.php?id=<?= $f['id'] ?>" class="text-emerald-600 font-bold">EXCEL</a>
                        </td>
                    </tr>
                    <?php endforeach; ?>
                </tbody>
            </table>
        </div>
    </div>
</body>
</html>
