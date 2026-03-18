<?php
/**
 * SIGDIS - guardar.php
 */

if ($_SERVER['REQUEST_METHOD'] !== 'POST') die('Acceso denegado');

function clean($str) {
    $str = str_replace(
        ['á','é','í','ó','ú','Á','É','Í','Ó','Ú','ñ','Ñ'],
        ['a','e','i','o','u','A','E','I','O','U','n','N'],
        $str
    );
    return strtoupper(preg_replace('/[^A-Z0-9 ]/', '', $str));
}

$dg = $_POST['dg'];
$eje = $_POST['eje'] ?: 'NA';
$programa = $_POST['programa'];
$anio = date('Y');

// Directorios
if (!is_dir('data')) mkdir('data');
if (!is_dir('data/fichas')) mkdir('data/fichas');
if (!is_dir("data/fichas/$anio")) mkdir("data/fichas/$anio");

// Contador
$contadorFile = 'data/contador.json';
$contador = ['total' => 0, 'series' => []];
if (file_exists($contadorFile)) {
    $contador = json_decode(file_get_contents($contadorFile), true);
}

$serieKey = "{$dg}_{$eje}_{$anio}";
$count = ($contador['series'][$serieKey] ?? 0) + 1;
$contador['series'][$serieKey] = $count;
$contador['total']++;
file_put_contents($contadorFile, json_encode($contador));

$padCount = str_pad($count, 4, '0', STR_PAD_LEFT);
$alcaldia = clean($_POST['frente_alcaldia'][0]);
$colonia = clean($_POST['frente_colonia'][0]);

$id = clean($dg) . '|' . clean($eje) . '|' . clean($programa) . '|' . $anio . '|' . clean($alcaldia) . '|' . clean($colonia) . '|' . $padCount;

$ficha = [
    'id' => $id,
    'fechaCreacion' => date('c'),
    'infoGeneral' => [
        'dg' => $dg,
        'eje' => $eje,
        'programa' => $programa,
        'anio' => $anio
    ],
    'frentes' => [],
    'impacto' => [],
    'obra' => []
];

// Procesar Frentes
foreach ($_POST['frente_alcaldia'] as $i => $val) {
    $fId = $_POST['frente_ids'][$i];
    $contratos = [];
    
    if (isset($_POST["frente_{$fId}_con_num"])) {
        foreach ($_POST["frente_{$fId}_con_num"] as $cIdx => $cNum) {
            $contratos[] = [
                'numero' => clean($cNum),
                'empresa' => clean($_POST["frente_{$fId}_con_emp"][$cIdx]),
                'monto' => $_POST["frente_{$fId}_con_mon"][$cIdx]
            ];
        }
    }

    $ficha['frentes'][] = [
        'alcaldia' => $_POST['frente_alcaldia'][$i],
        'colonia' => clean($_POST['frente_colonia'][$i]),
        'calle' => clean($_POST['frente_calle'][$i]),
        'avance' => $_POST['frente_avance'][$i],
        'contratos' => $contratos
    ];
}

// Procesar Impacto
foreach ($_POST['imp_nombre'] as $i => $val) {
    if (!empty($_POST['imp_cant'][$i])) {
        $ficha['impacto'][] = [
            'nombre' => clean($_POST['imp_nombre'][$i]),
            'cantidad' => $_POST['imp_cant'][$i],
            'unidad' => $_POST['imp_unidad'][$i]
        ];
    }
}

// Procesar Obra
foreach ($_POST['obra_accion'] as $i => $val) {
    if (!empty($_POST['obra_accion'][$i])) {
        $ficha['obra'][] = [
            'accion' => clean($_POST['obra_accion'][$i]),
            'elemento' => clean($_POST['obra_elemento'][$i]),
            'cantidad' => $_POST['obra_cant'][$i],
            'unidad' => $_POST['obra_unidad'][$i]
        ];
    }
}

$fileName = str_replace('|', '_', $id) . '.json';
file_put_contents("data/fichas/$anio/$fileName", json_encode($ficha, JSON_PRETTY_PRINT));

header("Location: ver.php?id=$id");
exit;
