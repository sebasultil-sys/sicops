<?php
/**
 * SIGDIS - excel.php
 */
$id = $_GET['id'] ?? die('ID requerido');
$parts = explode('|', $id);
$anio = $parts[3];
$file = "data/fichas/$anio/" . str_replace('|', '_', $id) . '.json';

if (!file_exists($file)) die('Ficha no encontrada');
$f = json_decode(file_get_contents($file), true);

header('Content-Type: text/csv; charset=utf-8');
header('Content-Disposition: attachment; filename=FICHA_' . $id . '.csv');

$output = fopen('php://output', 'w');
fputs($output, $bom =( chr(0xEF) . chr(0xBB) . chr(0xBF) ));

// Info General
fputcsv($output, ['SECCION', 'CAMPO', 'VALOR']);
fputcsv($output, ['INFO GENERAL', 'ID', $f['id']]);
fputcsv($output, ['INFO GENERAL', 'DG', $f['infoGeneral']['dg']]);
fputcsv($output, ['INFO GENERAL', 'EJE', $f['infoGeneral']['eje']]);
fputcsv($output, ['INFO GENERAL', 'PROGRAMA', $f['infoGeneral']['programa']]);
fputcsv($output, []);

// Frentes
fputcsv($output, ['SECCION', 'ALCALDIA', 'COLONIA', 'CALLE', 'AVANCE', 'CONTRATOS']);
foreach($f['frentes'] as $fr) {
    $contratosStr = "";
    foreach($fr['contratos'] as $c) {
        $contratosStr .= "[{$c['numero']} - {$c['empresa']} - {$c['monto']}] ";
    }
    fputcsv($output, ['FRENTE', $fr['alcaldia'], $fr['colonia'], $fr['calle'], $fr['avance'], $contratosStr]);
}
fputcsv($output, []);

// Impacto
fputcsv($output, ['SECCION', 'CONCEPTO', 'CANTIDAD', 'UNIDAD']);
foreach($f['impacto'] as $i) {
    fputcsv($output, ['IMPACTO', $i['nombre'], $i['cantidad'], $i['unidad']]);
}
fputcsv($output, []);

// Obra
fputcsv($output, ['SECCION', 'ACCION', 'ELEMENTO', 'CANTIDAD', 'UNIDAD']);
foreach($f['obra'] as $o) {
    fputcsv($output, ['OBRA', $o['accion'], $o['elemento'], $o['cantidad'], $o['unidad']]);
}

fclose($output);
exit;
