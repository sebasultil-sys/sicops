/**
 * SICOPS - SISTEMA DE CONTROL DE OBRA PÚBLICA
 */

import React, { useState, useEffect } from 'react';
import {
  Plus,
  Trash2,
  Save,
  History,
  FileText,
  Download,
  Search,
  ArrowLeft,
  CheckCircle2,
  AlertCircle,
  Printer,
  HardHat,
  Truck,
  Package,
  ShieldCheck,
  CheckCircle,
  Clock
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  listarObras,
  guardarObra,
  getCatalogoCompleto,
  listarAlcaldias,
  listarColonias
} from "./api/sicopsApi";

import { listarDirectorio } from "./api/sicopsApi";
import MapaGeo from "./components/MapaGeo";

// --- Tipos ---
interface Partida {
  nombre_partida: string;
  unidad: string;
  cantidad: string;
  avance: number;
  // Captura de campo
  fuerza_trabajo_num: string;
  maquinaria_suficiente: boolean;
  materiales_suficiente: boolean;
  // Calificación de validación (Semáforo)
  fuerza_trabajo: 'VERDE' | 'ROJO';
  maquinaria: 'VERDE' | 'ROJO';
  materiales: 'VERDE' | 'ROJO';
  observaciones: string;
  estado_validacion: 'PENDIENTE' | 'VALIDADO';
}

interface Contrato {
  tipo: string;
  objeto?: string; // 🔥 NUEVO
  numero: string;
  empresa: string;
  monto: string;
  fecha_inicio: string;
  fecha_fin: string;
  responsable: string;
  supervisor: string;
  residente: string;
}

interface ProgramaObra {
  id?: string;
  idInstitucional?: string;
  fechaCreacion?: string;
  infoGeneral: {
    areaEjecutora: string;
    ejeEstrategico: string;
    programa: string;
    programaNombre?: string;
    obra: string;
    tipoProyecto: string;
    tipoEjercicio: 'Anual' | 'Multianual';
    tipoUbicacion: string;
    ubicaciones: {
      alcaldia: string;
      colonia: string;
      coloniaNombre?: string;
      calle?: string;
      entreCalle?: string;
      numero?: string; // 🔥 NUEVO
      iniciaCalle?: string;
      finalizaCalle?: string;
      nombrePoligono?: string;
    }[];
    avanceAnio1?: string;
    avanceAnio2?: string;
  };
  contratos: Contrato[];
}

// --- Helpers ---
const cleanString = (str: string) => {
  return str
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    // 🔥 PERMITIR GUIONES, COMAS Y PUNTOS
    .replace(/[^a-zA-Z0-9 ,.\-]/g, "")
    .toUpperCase();
};
const normalize = (v: any) => String(v || "").trim().toUpperCase();
const normalizeId = (v: any) => String(v ?? "").trim();

const getDGNombre = (id: string, dgs: any[]) => {
  const dg = dgs.find(d => String(d.id_dg) === String(id));
  return dg ? dg.nombre_dg : id;
}

const getEjeNombre = (id: string, ejes: any[]) => {
  const eje = ejes.find(e => String(e.id) === String(id) || String(e.id_eje) === String(id));
  return eje ? eje.nombre_eje : id;
}

const getProgramaNombre = (id: string, programas: any[]) => {
  const prog = programas.find(p =>
    String(p.id) === String(id) || String(p.id_programa) === String(id)
  );
  return prog ? prog.nombre_programa : id;
}

const getAlcaldiaNombre = (id: string, alcaldias: any[]) => {
  const a = alcaldias.find(a => String(a.id_alcaldia) === String(id));
  return a ? a.nombre_alcaldia : id;
}

const getColoniaNombre = (id: string, coloniasMap: Record<string, any[]>) => {

  for (const key in coloniasMap) {
    const c = coloniasMap[key].find(
      (c: any) => String(c.id_colonia) === String(id)
    );
    if (c) return c.nombre_colonia;
  }

  return id ? `COLONIA ${id}` : "SIN COLONIA";
};

export default function App() {
  const [view, setView] = useState<'form' | 'history' | 'detail' | 'summary'>('form');

  const [obras, setObras] = useState<ProgramaObra[]>([]);
  const [selectedObra, setSelectedObra] = useState<ProgramaObra | null>(null);
  const [selectedDG, setSelectedDG] = useState<string | null>(null);
  const [shouldPrint, setShouldPrint] = useState(false);

  const navigateTo = (newView: 'form' | 'history' | 'detail' | 'summary', obra: ProgramaObra | null = null) => {
    window.history.pushState({ view: newView, obraId: obra?.id }, '', '');
    if (obra) setSelectedObra(obra);
    setView(newView);
  };

  useEffect(() => {
    const handlePopState = (event: PopStateEvent) => {
      if (event.state && event.state.view) {
        if (event.state.obraId) {
          const obra = obras.find(o => o.id === event.state.obraId);
          if (obra) setSelectedObra(obra);
        }
        setView(event.state.view);
      } else {
        setView('form');
      }
    };


    window.addEventListener('popstate', handlePopState);

    if (!window.history.state) {
      window.history.replaceState({ view: 'form' }, '', '');
    }

    return () => window.removeEventListener('popstate', handlePopState);
  }, [obras]);

  useEffect(() => {
    if (view === 'detail' && selectedObra && shouldPrint) {
      requestAnimationFrame(() => {
        window.print();
        setShouldPrint(false);
      });
    }
  }, [view, selectedObra, shouldPrint]);

  const [historyNav, setHistoryNav] = useState<{ areaEjecutora: string | null; programa: string | null }>({ areaEjecutora: null, programa: null });
  const [loading, setLoading] = useState(false);

  const [catalogo, setCatalogo] = useState<any[]>([]);
  const [dgs, setDgs] = useState<any[]>([]);
  const [ejes, setEjes] = useState<any[]>([]);
  const [programas, setProgramas] = useState<any[]>([]);
  const [alcaldias, setAlcaldias] = useState<any[]>([]);
  const [coloniasMap, setColoniasMap] = useState<Record<string, any[]>>({});
  const [directorio, setDirectorio] = useState<any[]>([]);

  const [filters, setFilters] = useState({
    areaEjecutora: '',
    programa: '',
    alcaldia: '',
    colonia: '',
    tipoProyecto: '',
    anio: ''
  });

  // --- Form State ---
  const [formData, setFormData] = useState<ProgramaObra>({
    infoGeneral: {
      areaEjecutora: '',
      ejeEstrategico: '',
      programa: '',
      obra: '',
      tipoProyecto: '',
      tipoEjercicio: 'Anual',
      tipoUbicacion: '',
      ubicaciones: [{ alcaldia: '', colonia: '', coloniaNombre: '' }],
      avanceAnio1: '',
      avanceAnio2: '',
    },
    contratos: [],
  });

  const [geoRef, setGeoRef] = useState<any>(null);

  useEffect(() => {
    if (view === 'history') {
      fetchHistorico();
    }
  }, [view]);

  useEffect(() => {
    if (filters.alcaldia) {
      cargarColonias(filters.alcaldia);
    }
  }, [filters.alcaldia]);

const cargarDirectorio = async (idDG: string) => {
  if (!idDG) return;

  try {
    const data = await listarDirectorio(idDG);

    const lista = Array.isArray(data)
      ? data
      : data?.data || [];

    setDirectorio(lista);

  } catch (error) {
    console.error("❌ Error directorio:", error);
  }
};

  const fetchHistorico = async () => {

    setLoading(true);

    try {

      const data = await listarObras();

      console.log("🔥 OBRAS RAW BACKEND:", data);
      console.log("🔥 OBRAS RAW BACKEND (ARRAY):", data?.obras);

      if (data?.status === "ok") {
        setObras(
          (data.obras || []).map((o: any) => ({
            id: String(o.id),
            idInstitucional: o.id_institucional,
            fechaCreacion: o.fecha_creacion,

            infoGeneral: {
              areaEjecutora: o.id_dg || "",
              ejeEstrategico: o.id_eje || "",
              programa: o.id_programa || "",
              programaNombre: o.nombre_programa || "", // 🔥 FIX
              obra: o.nombre_obra,
              tipoProyecto: o.tipo_proyecto,
              tipoEjercicio: o.tipo_ejercicio,
              tipoUbicacion: o.tipo_ubicacion || "",
              ubicaciones: (o.ubicaciones || []).map((u: any) => ({
                alcaldia: u.id_alcaldia,
                colonia: u.id_colonia,

                // 🔥 FIX CLAVE
                coloniaNombre: u.nombre_colonia || "",

                calle: u.calle,
                numero: u.numero,
                entreCalle: u.entre_calle_1,
                iniciaCalle: u.inicia_en_calle,
                finalizaCalle: u.finaliza_en_calle,
                nombrePoligono: u.nombre_poligono
              })),
              avanceAnio1: o.avance_anio_1,
              avanceAnio2: o.avance_anio_2
            },

            contratos: o.contratos || []
          }))
        );
      }
    } catch (error) {

      console.error("Error cargando histórico", error);

    } finally {

      setLoading(false);

    }

  };

  useEffect(() => {

    const cargarCatalogos = async () => {

      try {

        const data = await getCatalogoCompleto();

        const catalogoData =
          Array.isArray(data?.data) ? data.data :
            Array.isArray(data?.catalogo) ? data.catalogo :
              Array.isArray(data) ? data :
                [];

        console.log("🔥 CATALOGO FINAL:", catalogoData);
        console.log("DGs:", catalogoData.length);
        console.log("Primer DG:", catalogoData[0]);
        console.log("EJES:", catalogoData[0]?.ejes);
        setCatalogo(catalogoData);

        // DGs
        setDgs(catalogoData.map((dg: any) => ({
          id_dg: dg.id_dg,
          nombre_dg: dg.nombre_dg
        })));

        // Ejes y Programas
        const ejesTemp: any[] = [];
        const progTemp: any[] = [];

        catalogoData.forEach((dg: any) => {

          (dg.ejes || []).forEach((e: any) => {

            ejesTemp.push({
              id: e.id_eje,
              nombre_eje: e.nombre_eje,
              id_dg: dg.id_dg
            });

            (e.programas || []).forEach((p: any) => {
              progTemp.push({
                id: p.id_programa,
                nombre_programa: p.nombre_programa,
                tipo_ubicacion: p.tipo,
                id_dg: dg.id_dg,
                id_eje: e.id_eje
              });
            });

          });

        });

        setEjes(ejesTemp);
        setProgramas(progTemp);

        const alcaldiaData = await listarAlcaldias();

        const alcaldiasFinal = Array.isArray(alcaldiaData)
          ? alcaldiaData
          : Array.isArray(alcaldiaData?.data)
            ? alcaldiaData.data
            : [];

        setAlcaldias(alcaldiasFinal);

        // ✅ DEBUG (solo en dev)
        if (import.meta.env.DEV) {
          console.log("CATALOGO COMPLETO:", catalogoData);
          console.log("DGS:", catalogoData.map((dg: any) => dg.nombre_dg));
          console.log("EJES:", ejesTemp);
          console.log("PROGRAMAS:", progTemp);
          console.log("FILTRO PROGRAMA:", filters.programa);
          console.log("DATA API:", data);
          console.log("📦 RESPONSE BACKEND:", data);
        }

      } catch (error) {

        console.error("Error cargando catálogo:", error);

      }

    };

    cargarCatalogos();

  }, []);


  const buildPayload = () => {

    return {

      id_dg: formData.infoGeneral.areaEjecutora,
      id_eje: formData.infoGeneral.ejeEstrategico,
      id_programa: formData.infoGeneral.programa,

      nombre_obra: formData.infoGeneral.obra,
      tipo_proyecto: formData.infoGeneral.tipoProyecto,
      tipo_ejercicio: formData.infoGeneral.tipoEjercicio,
      tipo_ubicacion: formData.infoGeneral.tipoUbicacion,
      geojson: geoRef || null,
      avance_anio_1: formData.infoGeneral.avanceAnio1 || null,
      avance_anio_2: formData.infoGeneral.avanceAnio2 || null,


      ubicaciones: formData.infoGeneral.ubicaciones.map(u => ({
        tipo_ubicacion: formData.infoGeneral.tipoUbicacion, // 🔥 CLAVE
        id_alcaldia: u.alcaldia,
        id_colonia: u.colonia,
        calle: u.calle || null, // 🔥 FALTABA
        numero: u.numero || null, // 🔥 NUEVO
        entre_calle_1: u.entreCalle || null,
        entre_calle_2: null,

        inicia_en_calle: u.iniciaCalle || null,
        finaliza_en_calle: u.finalizaCalle || null,

        nombre_poligono: u.nombrePoligono || null
      })),

      contratos: formData.contratos.map(c => ({
        tipo_contrato: c.tipo,
        objeto_contrato: c.objeto || null, // 🔥 NUEVO
        numero_contrato: c.numero,
        empresa: c.empresa,
        monto: c.monto
          ? Number(c.monto.replace(/[^0-9.]/g, ""))
          : 0,
        fecha_inicio: c.fecha_inicio,
        fecha_fin: c.fecha_fin,
        responsable: c.responsable,
        supervisor: c.supervisor,
        residente: c.residente
      }))

    };

  };


  const handleSave = async (e: React.FormEvent) => {

    e.preventDefault();

    if (loading) return;

    // 🔥 VALIDACIONES MÍNIMAS
    if (formData.contratos.length === 0) {
      alert("Debe agregar al menos un contrato");
      return;
    }

    for (const c of formData.contratos) {

      if (!c.objeto || c.objeto.trim() === "") {
  alert("Debe capturar el objeto del contrato");
  return;
}
      if (new Date(c.fecha_fin) < new Date(c.fecha_inicio)) {
        alert("La fecha de fin no puede ser menor a la de inicio");
        return;
      }
    }

    for (const u of formData.infoGeneral.ubicaciones) {

      if (!u.alcaldia || !u.colonia) {
        alert("Debe seleccionar alcaldía y colonia");
        return;
      }

      if (formData.infoGeneral.tipoUbicacion === 'PREDIO') {
        if (!u.calle || !u.entreCalle || !u.numero) {
          alert("Debe capturar calle, entre calle y número");
          return;
        }
      }

      if (formData.infoGeneral.tipoUbicacion === 'MOVILIDAD') {
        if (!u.iniciaCalle || !u.finalizaCalle) {
          alert("Debe capturar inicio y fin de calle");
          return;
        }
      }

      if (formData.infoGeneral.tipoUbicacion === 'POLIGONO') {
        if (!u.nombrePoligono) {
          alert("Debe capturar el nombre del polígono");
          return;
        }
      }

    }
    setLoading(true);

    try {

      console.log("🚀 PAYLOAD FINAL:", buildPayload());
      const response = await guardarObra(buildPayload());

      if (response?.status === "ok") {

        alert(`Ficha guardada correctamente
ID: ${response.id_institucional}`);

        await fetchHistorico();

        navigateTo('history');

      } else {

        alert("Error al guardar: " + response.detalle);

      }

    } catch (error) {

      alert("Error de conexión con servidor");

    } finally {

      setLoading(false);

    }

  };

  const cargarColonias = async (idAlcaldia: string) => {

    if (!idAlcaldia || idAlcaldia === "") {
      console.warn("⛔ No se envió alcaldía");
      return;
    }

    // evitar recarga innecesaria
    if (idAlcaldia in coloniasMap) return;

    try {

      console.log("📡 Cargando colonias para:", idAlcaldia);

      const data = await listarColonias(idAlcaldia);

      const colonias = Array.isArray(data)
        ? data
        : Array.isArray(data?.data)
          ? data.data
          : [];

      setColoniasMap(prev => ({
        ...prev,
        [idAlcaldia]: colonias
      }));

    } catch (error) {

      console.error("❌ Error cargando colonias:", error);

    }

  };

  // --- Dynamic Handlers ---
  const addUbicacion = () => {
    setFormData({
      ...formData,
      infoGeneral: {
        ...formData.infoGeneral,
        ubicaciones: [
          ...formData.infoGeneral.ubicaciones,
          { alcaldia: '', colonia: '', coloniaNombre: '' }
        ]
      }
    });
  };

  const removeUbicacion = (idx: number) => {
    const newUbicaciones = formData.infoGeneral.ubicaciones.filter((_, i) => i !== idx);
    setFormData({
      ...formData,
      infoGeneral: {
        ...formData.infoGeneral,
        ubicaciones: newUbicaciones
      }
    });
  };

  const addContrato = () => {
    setFormData({
      ...formData,
      contratos: [...formData.contratos, {
        tipo: 'Ejecución de obra',
        objeto: '', // 🔥 NUEVO
        numero: '',
        empresa: '',
        monto: '',
        fecha_inicio: '',
        fecha_fin: '',
        responsable: '',
        supervisor: '',
        residente: ''
      }]
    });
  };

  const removeContrato = (cIdx: number) => {
    const newContratos = formData.contratos.filter((_, i) => i !== cIdx);
    setFormData({ ...formData, contratos: newContratos });
  };

  // --- Renderers ---
  const renderForm = () => {
    const filteredEjes = ejes.filter(
      (e: any) => String(e.id_dg) === String(formData.infoGeneral.areaEjecutora)
    );

    console.log("AREA:", formData.infoGeneral.areaEjecutora);
    console.log("EJE:", formData.infoGeneral.ejeEstrategico);
    console.log("PROGRAMAS RAW:", programas.map(p => ({
      id_dg: p.id_dg,
      id_eje: p.id_eje
    })));


    const filteredProgramas =
      (!formData.infoGeneral.areaEjecutora || !formData.infoGeneral.ejeEstrategico)
        ? []
        : (programas || []).filter(
          (p: any) =>
            normalizeId(p.id_dg) === normalizeId(formData.infoGeneral.areaEjecutora) &&
            normalizeId(p.id_eje) === normalizeId(formData.infoGeneral.ejeEstrategico)
        );

    console.log("🎯 FILTRADOS PROGRAMAS:", filteredProgramas);

    console.log("FORM DATA:", formData.infoGeneral);
    console.log("PROGRAMAS:", programas);
    console.log("FILTRADOS:", filteredProgramas);

    const formatMonto = (val: string) => {
      const numeric = val.replace(/[^0-9.]/g, '');
      const parts = numeric.split('.');
      if (parts.length > 2) return val;
      parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ",");
      return parts.join('.');
    };

    return (
      <form onSubmit={handleSave} className="space-y-8 max-w-5xl mx-auto pb-20">
        {/* 01 INFORMACIÓN GENERAL */}
        <div className="bg-white p-8 rounded-xl shadow-sm border-l-4 border-[#691C32] relative overflow-hidden">
          <div className="absolute top-0 right-0 p-4 opacity-5">
            <HardHat size={80} />
          </div>
          <h2 className="text-lg font-black text-[#691C32] mb-8 flex items-center gap-3">
            <span className="font-mono text-[#BC955C] opacity-50">01/</span>
            INFORMACIÓN GENERAL
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            <div>
              <label className="data-label">Área ejecutora</label>
              <select
                required
                className="input-technical"
                value={formData.infoGeneral.areaEjecutora}
onChange={(e) => {
  const dg = e.target.value;

  cargarDirectorio(dg); // 🔥 CARGA RESPONSABLES / SUPERVISORES

  setFormData({
    ...formData,
    infoGeneral: {
      ...formData.infoGeneral,
      areaEjecutora: dg,
      ejeEstrategico: '',
      programa: '',
      tipoUbicacion: ''
    }
  });
}}
              >
                <option value="">Seleccione Área</option>
                {dgs.map((dg: any) => (
                  <option key={dg.id_dg} value={dg.id_dg}>
                    {dg.nombre_dg}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="data-label">Eje Estratégico</label>
              <select
                required
                className="input-technical"
                value={formData.infoGeneral.ejeEstrategico}
                onChange={(e) => setFormData({
                  ...formData,
                  infoGeneral: {
                    ...formData.infoGeneral,
                    ejeEstrategico: e.target.value,
                    programa: '',
                    tipoUbicacion: ''
                  }
                })}
                disabled={!formData.infoGeneral.areaEjecutora}
              >
                <option value="">Seleccione Eje</option>
                {filteredEjes.map((e: any) => (
                  <option key={e.id} value={e.id}>
                    {e.nombre_eje}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="data-label">Programa</label>
              <select
                required
                className="input-technical"
                value={formData.infoGeneral.programa}
                onChange={(e) => {

                  const programaId = e.target.value;

                  const prog = programas.find((p: any) =>
                    normalizeId(p.id) === normalizeId(programaId) &&
                    normalizeId(p.id_dg) === normalizeId(formData.infoGeneral.areaEjecutora) &&
                    normalizeId(p.id_eje) === normalizeId(formData.infoGeneral.ejeEstrategico)
                  );

                  setFormData({
                    ...formData,
                    infoGeneral: {
                      ...formData.infoGeneral,
                      programa: String(programaId),
                      tipoUbicacion: prog?.tipo_ubicacion || prog?.tipo || ''
                    }
                  });

                }}
                disabled={!formData.infoGeneral.ejeEstrategico}
              >
                <option value="">Seleccione Programa</option>
                {filteredProgramas.map((p: any) => (
                  <option key={p.id} value={p.id}>
                    {p.nombre_programa}
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-2">
              <label className="data-label">Nombre de la Obra</label>
              <input
                required
                type="text"
                className="input-technical"
                placeholder="NOMBRE DE LA OBRA"
                value={formData.infoGeneral.obra}
                onChange={(e) => setFormData({
                  ...formData,
                  infoGeneral: { ...formData.infoGeneral, obra: cleanString(e.target.value) }
                })}
              />
            </div>

            <div>
              <label className="data-label">Tipo de Proyecto</label>
              <select
                required
                className="input-technical"
                value={formData.infoGeneral.tipoProyecto}
                onChange={(e) => setFormData({
                  ...formData,
                  infoGeneral: { ...formData.infoGeneral, tipoProyecto: e.target.value }
                })}
              >
                <option value="">Seleccione Tipo</option>

                <option value="NUEVA_OBRA">Nueva obra</option>
                <option value="REHABILITACION">Rehabilitación</option>
                <option value="MANTENIMIENTO">Mantenimiento</option>
                <option value="INFRAESTRUCTURA">Infraestructura</option>
                <option value="EQUIPAMIENTO">Equipamiento</option>

              </select>
            </div>

            <div>
              <label className="data-label">Tipo de Ejercicio</label>
              <select
                required
                className="input-technical"
                value={formData.infoGeneral.tipoEjercicio}
                onChange={(e) => setFormData({
                  ...formData,
                  infoGeneral: {
                    ...formData.infoGeneral,
                    tipoEjercicio: e.target.value as 'Anual' | 'Multianual',
                    avanceAnio1: e.target.value === 'Anual' ? '' : formData.infoGeneral.avanceAnio1,
                    avanceAnio2: e.target.value === 'Anual' ? '' : formData.infoGeneral.avanceAnio2
                  }
                })}
              >
                <option value="Anual">Anual</option>
                <option value="Multianual">Multianual</option>
              </select>
            </div>

            {formData.infoGeneral.tipoEjercicio === 'Multianual' && (
              <>
                <motion.div initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }}>
                  <label className="data-label text-[#235B4E]">Porcentaje de avance Año 1</label>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    className="input-technical border-[#235B4E]/30 focus:border-[#235B4E]"
                    placeholder="0-100"
                    value={formData.infoGeneral.avanceAnio1}
                    onChange={(e) => setFormData({
                      ...formData,
                      infoGeneral: { ...formData.infoGeneral, avanceAnio1: e.target.value }
                    })}
                  />
                </motion.div>
                <motion.div initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }}>
                  <label className="data-label text-[#235B4E]">Porcentaje de avance Año 2</label>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    className="input-technical border-[#235B4E]/30 focus:border-[#235B4E]"
                    placeholder="0-100"
                    value={formData.infoGeneral.avanceAnio2}
                    onChange={(e) => setFormData({
                      ...formData,
                      infoGeneral: { ...formData.infoGeneral, avanceAnio2: e.target.value }
                    })}
                  />
                </motion.div>
              </>
            )}

            <div className="md:col-span-3 space-y-6">
              <div className="flex justify-between items-center">
                <h3 className="text-sm font-black text-slate-400 uppercase tracking-widest">Ubicaciones</h3>
                <button
                  type="button"
                  onClick={addUbicacion}
                  className="text-[10px] font-black text-[#691C32] hover:underline flex items-center gap-1"
                >
                  <Plus size={12} /> AGREGAR ALCALDÍA
                </button>
              </div>
<div className="mt-8">
  <h3 className="text-sm font-black text-slate-400 uppercase tracking-widest mb-2">
    Referencia Geográfica
  </h3>

  <MapaGeo onChange={setGeoRef} />
</div>
              {formData.infoGeneral.ubicaciones.map((u, uIdx) => (
                <div key={uIdx} className="grid grid-cols-1 md:grid-cols-2 gap-6 p-6 bg-slate-50 rounded-2xl relative group">
                  {formData.infoGeneral.ubicaciones.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeUbicacion(uIdx)}
                      className="absolute -top-2 -right-2 w-6 h-6 bg-red-500 text-white rounded-full flex items-center justify-center shadow-md opacity-0 group-hover:opacity-100 transition-opacity"
                    >
                      <Trash2 size={12} />
                    </button>
                  )}
                  <div>
                    <label className="data-label">Alcaldía</label>
                    <select
                      required
                      className="input-technical"
                      value={u.alcaldia}
                      onChange={(e) => {
                        const newUbicaciones = [...formData.infoGeneral.ubicaciones];
                        const alcaldiaId = e.target.value;

                        console.log("🏙️ ALCALDIA SELECCIONADA:", alcaldiaId);

                        newUbicaciones[uIdx].alcaldia = alcaldiaId;
                        newUbicaciones[uIdx].colonia = '';

                        cargarColonias(alcaldiaId);
                        setFormData({
                          ...formData,
                          infoGeneral: { ...formData.infoGeneral, ubicaciones: newUbicaciones }
                        });
                      }}
                    >
                      <option value="">Seleccione Alcaldía</option>
                      {alcaldias.map((a: any) => (
                        <option key={a.id_alcaldia} value={a.id_alcaldia}>
                          {a.nombre_alcaldia}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="data-label">Colonia</label>
                    <select
                      required
                      className="input-technical"
                      value={u.colonia}
                      onChange={(e) => {
                        const newUbicaciones = [...formData.infoGeneral.ubicaciones];
                        const coloniaId = e.target.value;

                        const coloniaObj = (coloniasMap[u.alcaldia] || []).find(
                          (c: any) => String(c.id_colonia) === String(coloniaId)
                        );

                        newUbicaciones[uIdx].colonia = coloniaId;
                        newUbicaciones[uIdx].coloniaNombre = coloniaObj?.nombre_colonia || "";

                        setFormData({
                          ...formData,
                          infoGeneral: { ...formData.infoGeneral, ubicaciones: newUbicaciones }
                        });
                      }}
                      disabled={!u.alcaldia}
                    >
                      <option value="">Seleccione Colonia</option>
                      {u.alcaldia &&
                        (coloniasMap[u.alcaldia] || []).map((c: any) => (
                          <option key={c.id_colonia} value={c.id_colonia}>
                            {c.nombre_colonia}
                          </option>
                        ))
                      }
                    </select>
                  </div>

                  {/* Dynamic Fields based on tipoUbicacion */}
                  {formData.infoGeneral.tipoUbicacion === 'PREDIO' && (
                    <>
                      <div>
                        <label className="data-label">Calle</label>
                        <input
                          required
                          type="text"
                          className="input-technical"
                          value={u.calle || ''}
                          onChange={(e) => {
                            const newUbicaciones = [...formData.infoGeneral.ubicaciones];
                            newUbicaciones[uIdx].calle = e.target.value.toUpperCase();
                            setFormData({ ...formData, infoGeneral: { ...formData.infoGeneral, ubicaciones: newUbicaciones } });
                          }}
                        />
                      </div>
                      <div>
                        <label className="data-label">Número</label>
                        <input
                          required
                          type="text"
                          className="input-technical"
                          value={u.numero || ''}
                          onChange={(e) => {
                            const newUbicaciones = [...formData.infoGeneral.ubicaciones];
                            newUbicaciones[uIdx].numero = e.target.value.toUpperCase();
                            setFormData({
                              ...formData,
                              infoGeneral: {
                                ...formData.infoGeneral,
                                ubicaciones: newUbicaciones
                              }
                            });
                          }}
                        />
                      </div>
                      <div>
                        <label className="data-label">Entre calle</label>
                        <input
                          required
                          type="text"
                          className="input-technical"
                          value={u.entreCalle || ''}
                          onChange={(e) => {
                            const newUbicaciones = [...formData.infoGeneral.ubicaciones];
                            newUbicaciones[uIdx].entreCalle = e.target.value.toUpperCase();
                            setFormData({ ...formData, infoGeneral: { ...formData.infoGeneral, ubicaciones: newUbicaciones } });
                          }}
                        />
                      </div>
                    </>
                  )}

                  {formData.infoGeneral.tipoUbicacion === 'MOVILIDAD' && (
                    <>
                      <div>
                        <label className="data-label">ORIGEN</label>
                        <input
                          required
                          type="text"
                          className="input-technical"
                          value={u.iniciaCalle || ''}
                          onChange={(e) => {
                            const newUbicaciones = [...formData.infoGeneral.ubicaciones];
                            newUbicaciones[uIdx].iniciaCalle = e.target.value.toUpperCase();
                            setFormData({ ...formData, infoGeneral: { ...formData.infoGeneral, ubicaciones: newUbicaciones } });
                          }}
                        />
                      </div>
                      <div>
                        <label className="data-label">DESTINO</label>
                        <input
                          required
                          type="text"
                          className="input-technical"
                          value={u.finalizaCalle || ''}
                          onChange={(e) => {
                            const newUbicaciones = [...formData.infoGeneral.ubicaciones];
                            newUbicaciones[uIdx].finalizaCalle = e.target.value.toUpperCase();
                            setFormData({ ...formData, infoGeneral: { ...formData.infoGeneral, ubicaciones: newUbicaciones } });
                          }}
                        />
                      </div>
                    </>
                  )}

                  {formData.infoGeneral.tipoUbicacion === 'POLIGONO' && (
                    <div className="md:col-span-2">
                      <label className="data-label">Nombre del polígono</label>
                      <input
                        required
                        type="text"
                        className="input-technical"
                        value={u.nombrePoligono || ''}
                        onChange={(e) => {
                          const newUbicaciones = [...formData.infoGeneral.ubicaciones];
                          newUbicaciones[uIdx].nombrePoligono = e.target.value.toUpperCase();
                          setFormData({ ...formData, infoGeneral: { ...formData.infoGeneral, ubicaciones: newUbicaciones } });
                        }}
                      />
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>


        {/* 02 CONTRATOS */}
        <div className="bg-white p-8 rounded-xl shadow-sm border-l-4 border-slate-800 relative overflow-hidden">
          <div className="flex justify-between items-center mb-8">
            <div className="space-y-1">
              <h2 className="text-lg font-black text-slate-800 flex items-center gap-3">
                <span className="font-mono text-[#BC955C] opacity-50">02/</span>
                CONTRATOS
              </h2>
              <p className="text-[10px] font-black text-[#BC955C] uppercase tracking-widest">Capítulo presupuestal 6000 — Inversión Pública</p>
            </div>
            <button
              type="button"
              onClick={addContrato}
              className="px-4 py-2 bg-slate-800 text-white rounded-lg font-black text-[10px] hover:opacity-90 transition-all flex items-center gap-2 tracking-widest shadow-sm"
            >
              <Plus size={14} /> AGREGAR CONTRATO
            </button>
          </div>

          <div className="space-y-6">
            {formData.contratos.map((c, cIdx) => (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                key={cIdx}
                className="p-8 border border-slate-100 bg-slate-50/50 rounded-2xl relative group"
              >
                {formData.contratos.length > 1 && (
                  <button
                    type="button"
                    onClick={() => removeContrato(cIdx)}
                    className="absolute top-4 right-4 text-slate-400 hover:text-red-500 transition-colors"
                  >
                    <Trash2 size={20} />
                  </button>
                )}

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  <div className="md:col-span-2 grid grid-cols-1 md:grid-cols-2 gap-6">

                    {/* Tipo */}
                    <div>
                      <label className="data-label">Tipo de Contrato</label>
                      <select
                        className="input-technical"
                        value={c.tipo}
                        onChange={(e) => {
                          const newContratos = [...formData.contratos];
                          newContratos[cIdx].tipo = e.target.value;
                          setFormData({ ...formData, contratos: newContratos });
                        }}
                      >
                        <option value="Ejecución de obra">Ejecución de obra</option>
                        <option value="Supervisión">Supervisión de obra</option>
                      </select>
                    </div>

                    {/* 🔥 NUEVO: Objeto del contrato */}
                    <div>
                      <label className="data-label">Objeto del contrato</label>
                      <input
                        required
                        type="text"
                        className="input-technical"
                        placeholder="DESCRIPCIÓN DEL OBJETO DEL CONTRATO"
                        value={c.objeto || ''}
                        onChange={(e) => {
                          const newContratos = [...formData.contratos];
                          newContratos[cIdx].objeto = e.target.value.toUpperCase();
                          setFormData({ ...formData, contratos: newContratos });
                        }}
                      />
                    </div>

                  </div>



                  <div>
                    <label className="data-label">Número de Contrato</label>
                    <input
                      required
                      type="text"
                      className="input-technical"
                      placeholder="NÚMERO DE CONTRATO"
                      value={c.numero}
                      onChange={(e) => {
                        const newContratos = [...formData.contratos];
                        newContratos[cIdx].numero = cleanString(e.target.value);
                        setFormData({ ...formData, contratos: newContratos });
                      }}
                    />
                  </div>
                  <div>
                    <label className="data-label">Empresa Responsable</label>
                    <input
                      required
                      type="text"
                      className="input-technical"
                      placeholder="NOMBRE DE LA EMPRESA"
                      value={c.empresa}
                      onChange={(e) => {
                        const newContratos = [...formData.contratos];
                        newContratos[cIdx].empresa = cleanString(e.target.value);
                        setFormData({ ...formData, contratos: newContratos });
                      }}
                    />
                  </div>
                  <div>
                    <label className="data-label">Monto con IVA</label>
                    <input
                      required
                      type="text"
                      className="input-technical font-mono"
                      placeholder="$ 0.00"
                      value={c.monto}
                      onChange={(e) => {
                        const newContratos = [...formData.contratos];
                        newContratos[cIdx].monto = formatMonto(e.target.value);
                        setFormData({ ...formData, contratos: newContratos });
                      }}
                    />
                  </div>
                  <div>
                    <label className="data-label">Fecha de Inicio</label>
                    <input
                      required
                      type="date"
                      className="input-technical"
                      value={c.fecha_inicio}
                      onChange={(e) => {
                        const newContratos = [...formData.contratos];
                        newContratos[cIdx].fecha_inicio = e.target.value;
                        setFormData({ ...formData, contratos: newContratos });
                      }}
                    />
                  </div>
                  <div>
                    <label className="data-label">Fecha de Conclusión</label>
                    <input
                      required
                      type="date"
                      className="input-technical"
                      value={c.fecha_fin}
                      onChange={(e) => {
                        const newContratos = [...formData.contratos];
                        newContratos[cIdx].fecha_fin = e.target.value;
                        setFormData({ ...formData, contratos: newContratos });
                      }}
                    />
                  </div>
                  <div>
                    <label className="data-label">Responsable</label>
<select
  required
  className="input-technical"
  value={c.responsable || ""}
  onChange={(e) => {
    const newContratos = [...formData.contratos];
    newContratos[cIdx].responsable = e.target.value;
    setFormData({ ...formData, contratos: newContratos });
  }}
  disabled={!formData.infoGeneral.areaEjecutora} // 🔥 clave
>
  <option value="">Seleccione Responsable</option>

  {directorio.map((d: any) => (
    <option key={d.id_directorio} value={d.nombre}>
      {d.nombre} ({d.area})
    </option>
  ))}
</select>
                  </div>
                  <div>
                    <label className="data-label">Supervisor</label>
                    <select
  required
  className="input-technical"
  value={c.supervisor || ""}
  onChange={(e) => {
    const newContratos = [...formData.contratos];
    newContratos[cIdx].supervisor = e.target.value;
    setFormData({ ...formData, contratos: newContratos });
  }}
  disabled={!formData.infoGeneral.areaEjecutora} // 🔥 importante
>
  <option value="">Seleccione Supervisor</option>

  {directorio.map((d: any) => (
    <option key={d.id_directorio} value={d.nombre}>
      {d.nombre} ({d.area})
    </option>
  ))}
</select>
                  </div>
                  <div>
                    <label className="data-label">Residente</label>
                    <input
                      required
                      type="text"
                      className="input-technical"
                      placeholder="NOMBRE DEL RESIDENTE"
                      value={c.residente}
                      onChange={(e) => {
                        const newContratos = [...formData.contratos];
                        newContratos[cIdx].residente = cleanString(e.target.value);
                        setFormData({ ...formData, contratos: newContratos });
                      }}
                    />
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        </div>

        {/* Submit */}
        <div className="flex justify-center pt-10">
          <button
            type="submit"
            disabled={loading}
            className="group relative px-16 py-5 bg-[#691C32] text-white rounded-full font-black text-[10px] tracking-[0.3em] shadow-2xl hover:scale-105 transition-all disabled:opacity-50 disabled:scale-100 overflow-hidden border-2 border-[#BC955C]"
          >
            <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-1000"></div>
            <div className="flex items-center gap-4 relative z-10">
              <Save size={18} className="text-[#BC955C]" />
              {loading ? 'PROCESANDO...' : 'GUARDAR REPORTE SICOPS'}
            </div>
          </button>
        </div>
      </form>
    );
  };
  const renderHistory = () => {
    const currentArea = historyNav.areaEjecutora || filters.areaEjecutora || null;

    const filteredProgramas = currentArea
      ? programas.filter(
        (p: any) => normalizeId(p.id_dg) === normalizeId(currentArea)
      )
      : programas;

    const programasInArea = currentArea
      ? programas.filter(
        (p: any) => normalizeId(p.id_dg) === normalizeId(currentArea)
      )
      : [];

    const filteredObras = obras.filter(o => {
      if (!o || !o.infoGeneral) return false;

      const matchArea = !filters.areaEjecutora ||
        normalizeId(o.infoGeneral.areaEjecutora) === normalizeId(filters.areaEjecutora);

      const matchProg = !filters.programa ||
        normalizeId(o.infoGeneral.programa) === normalizeId(filters.programa);

      const matchAlc = !filters.alcaldia ||
        o.infoGeneral.ubicaciones?.some(
          u => normalizeId(u.alcaldia) === normalizeId(filters.alcaldia)
        );

      const matchCol = !filters.colonia ||
        o.infoGeneral.ubicaciones?.some(
          u => normalizeId(u.colonia) === normalizeId(filters.colonia)
        );

      const matchTipo = !filters.tipoProyecto ||
        normalize(o.infoGeneral.tipoProyecto) === normalize(filters.tipoProyecto);

      const matchAnio = !filters.anio ||
        (o.fechaCreacion &&
          String(new Date(o.fechaCreacion).getFullYear()) === String(filters.anio));

      return matchArea && matchProg && matchAlc && matchCol && matchTipo && matchAnio;
    });

    const areas = dgs;

    const filteredByArea = historyNav.areaEjecutora
      ? obras.filter(
        o => normalizeId(o.infoGeneral.areaEjecutora) === normalizeId(historyNav.areaEjecutora)
      )
      : obras;

    let dgObras = obras.filter(
      o => normalizeId(o.infoGeneral.areaEjecutora) === normalizeId(currentArea)
    );

    const filteredByProg = historyNav.programa
      ? filteredByArea.filter(
        o =>
          normalizeId(o.infoGeneral.programa) ===
          normalizeId(historyNav.programa)
      )
      : filteredByArea;

    return (
      <div className="max-w-6xl mx-auto space-y-8 pb-20">
        {/* Filtros Estratégicos */}
        <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-100 mb-8 print:hidden">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-[#691C32]/10 rounded-lg">
                <Search size={18} className="text-[#691C32]" />
              </div>
              <div>
                <h3 className="text-xs font-black text-slate-800 uppercase tracking-widest">Explorador de Registros</h3>
                <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">Filtrado inteligente multivariable</p>
              </div>
            </div>
            <button
              onClick={() => {
                setFilters({ areaEjecutora: '', programa: '', alcaldia: '', colonia: '', tipoProyecto: '', anio: '' });
                setHistoryNav({ areaEjecutora: null, programa: null });
              }}
              className="text-[9px] font-black text-[#691C32] uppercase hover:bg-[#691C32]/5 px-4 py-2 rounded-full transition-all"
            >
              Reiniciar Navegación
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-4">
            <div className="space-y-1">
              <label className="text-[8px] font-black text-slate-400 uppercase tracking-widest ml-2">Ubicación Geográfica</label>
              <div className="grid grid-cols-2 gap-2">
                <select
                  className="input-technical text-[9px] h-10"
                  value={filters.alcaldia}
                  onChange={(e) => {
                    const alcaldiaId = e.target.value;

                    console.log("🏙️ FILTRO ALCALDIA:", alcaldiaId);

                    setFilters({ ...filters, alcaldia: alcaldiaId, colonia: '' });

                    cargarColonias(alcaldiaId); // 🔥 ESTE ERA EL FALTANTE
                  }}
                >
                  <option value="">ALCALDÍA</option>
                  {alcaldias.map((a: any) => (
                    <option key={a.id_alcaldia} value={a.id_alcaldia}>
                      {a.nombre_alcaldia}
                    </option>
                  ))}
                </select>
                <select
                  className="input-technical text-[9px] h-10"
                  value={filters.colonia}
                  onChange={(e) => setFilters({ ...filters, colonia: e.target.value })}
                  disabled={!filters.alcaldia}
                >
                  <option value="">COLONIA</option>

                  {filters.alcaldia &&
                    (coloniasMap[filters.alcaldia] || [])
                      .map((c: any) => (
                        <option key={c.id_colonia} value={c.id_colonia}>
                          {c.nombre_colonia}
                        </option>
                      ))
                  }
                </select>
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-[8px] font-black text-slate-400 uppercase tracking-widest ml-2">Clasificación Técnica</label>
              <select
                className="input-technical text-[9px] h-10"
                value={filters.tipoProyecto}
                onChange={(e) => setFilters({
                  ...filters,
                  tipoProyecto: e.target.value
                })}
              >
                <option value="">TIPO DE PROYECTO</option>

                <option value="NUEVA_OBRA">Nueva obra</option>
                <option value="REHABILITACION">Rehabilitación</option>
                <option value="MANTENIMIENTO">Mantenimiento</option>
                <option value="INFRAESTRUCTURA">Infraestructura</option>
                <option value="EQUIPAMIENTO">Equipamiento</option>

              </select>
            </div>

            <div className="space-y-1">
              <label className="text-[8px] font-black text-slate-400 uppercase tracking-widest ml-2">Temporalidad</label>
              <select
                className="input-technical text-[9px] h-10"
                value={filters.anio}
                onChange={(e) => setFilters({ ...filters, anio: e.target.value })}
              >
                <option value="">AÑO DE REGISTRO</option>

                {Array.from({ length: 5 }, (_, i) => {
                  const year = new Date().getFullYear() - i;
                  return (
                    <option key={year} value={year.toString()}>
                      {year}
                    </option>
                  );
                })}

              </select>
            </div>

            <div className="md:col-span-2 space-y-1">
              <label className="text-[8px] font-black text-slate-400 uppercase tracking-widest ml-2">Búsqueda Directa</label>
              <div className="grid grid-cols-2 gap-2">
                <select
                  className="input-technical text-[9px] h-10"
                  value={filters.areaEjecutora}
                  onChange={(e) => {
                    setFilters({ ...filters, areaEjecutora: e.target.value, programa: '' });
                    setHistoryNav({ areaEjecutora: e.target.value || null, programa: null });
                  }}
                >
                  <option value="">FILTRAR POR ÁREA</option>
                  {dgs.map((dg: any) => (
                    <option key={dg.id_dg} value={dg.id_dg}>
                      {dg.nombre_dg}
                    </option>
                  ))}
                </select>
                <select
                  className="input-technical text-[9px] h-10"
                  value={filters.programa}
                  onChange={(e) => {
                    setFilters({ ...filters, programa: e.target.value });
                    if (e.target.value) {
                      setHistoryNav({ ...historyNav, programa: e.target.value });
                    }
                  }}
                  disabled={!filters.areaEjecutora && !historyNav.areaEjecutora}
                >
                  <option value="">FILTRAR POR PROGRAMA</option>
                  {filteredProgramas.map((p: any) => (
                    <option key={p.id} value={p.id}>
                      {p.nombre_programa}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>
        </div>

        {/* Breadcrumbs Dinámicos */}
        <div className="flex items-center gap-2 text-[10px] font-black tracking-widest uppercase text-slate-400 mb-8 print:hidden bg-slate-100/50 p-4 rounded-2xl border border-slate-200/50">
          <button
            onClick={() => {
              setHistoryNav({ areaEjecutora: null, programa: null });
              setFilters({ ...filters, areaEjecutora: '', programa: '' });
            }}
            className={`flex items-center gap-2 px-3 py-1 rounded-lg transition-all ${!historyNav.areaEjecutora ? 'bg-white text-[#691C32] shadow-sm' : 'hover:text-[#691C32]'}`}
          >
            <History size={12} /> ÁREAS EJECUTORAS
          </button>
          {historyNav.areaEjecutora && (
            <>
              <span className="text-slate-300">/</span>
              <button
                onClick={() => {
                  setHistoryNav({ ...historyNav, programa: null });
                  setFilters({ ...filters, programa: '' });
                }}
                className={`px-3 py-1 rounded-lg transition-all ${historyNav.areaEjecutora && !historyNav.programa ? 'bg-white text-[#691C32] shadow-sm' : 'hover:text-[#691C32]'}`}
              >
                {getDGNombre(historyNav.areaEjecutora, dgs)}
              </button>
            </>
          )}
          {historyNav.programa && (
            <>
              <span className="text-slate-300">/</span>
              <span className="px-3 py-1 bg-white text-[#691C32] rounded-lg shadow-sm">
                {getProgramaNombre(historyNav.programa, programas)}
              </span>
            </>
          )}
        </div>

        {/* Level 1: Áreas Ejecutoras */}
        {!historyNav.areaEjecutora && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
{areas.map(area => {

  const count = obras.filter(
    o => normalizeId(o.infoGeneral.areaEjecutora) === normalizeId(area.id_dg)
  ).length;

  return (
    <motion.div
                whileHover={{ y: -5 }}
                key={area.id_dg}
                className="bg-white p-8 rounded-3xl shadow-sm border border-slate-100 text-left group hover:border-[#691C32] transition-all relative overflow-hidden"
              >
                <div className="absolute top-0 right-0 p-4 opacity-5 group-hover:opacity-10 transition-opacity">
                  <FileText size={80} />
                </div>
                <div className="relative z-10">
                  <div className="w-12 h-12 bg-[#691C32]/5 rounded-2xl flex items-center justify-center text-[#691C32] mb-6 group-hover:bg-[#691C32] group-hover:text-white transition-all">
                    <HardHat size={24} />
                  </div>
                  <h3 className="text-sm font-black text-[#691C32] uppercase leading-tight mb-4 pr-10">
                    {area.nombre_dg}
                  </h3>
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{count} OBRAS REGISTRADAS</span>
                  </div>

                  <div className="mt-8 pt-6 border-t border-slate-100 flex gap-3">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        navigateTo('summary');
                      }}
                      className="flex-1 flex items-center justify-center gap-2 py-3 bg-[#691C32] text-white rounded-xl font-black text-[9px] tracking-widest hover:bg-[#4a1322] transition-all shadow-sm"
                    >
                      <Printer size={14} /> REPORTE
                    </button>
                    <button
                      onClick={() => {
                        setHistoryNav({ areaEjecutora: area.id_dg, programa: null });
                        setFilters({ ...filters, areaEjecutora: area.id_dg });
                      }}
                      className="flex-1 flex items-center justify-center gap-2 py-3 bg-slate-100 text-slate-600 rounded-xl font-black text-[9px] tracking-widest hover:bg-slate-200 transition-all"
                    >
                      EXPLORAR <ArrowLeft size={14} className="rotate-180" />
                    </button>
                  </div>
                </div>
              </motion.div>
              );
            })}
          </div>
        )}

        {/* Level 2: Programas */}

        {historyNav.areaEjecutora && !historyNav.programa && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">

            {programasInArea.map((prog: any) => {

              const count = obras.filter(o => {
                return (
                  normalizeId(o.infoGeneral.areaEjecutora) === normalizeId(historyNav.areaEjecutora) &&
                  normalizeId(o.infoGeneral.programa) === normalizeId(prog.id)
                );
              }).length;
              return (
                <motion.div
                  whileHover={{ y: -5 }}
                  key={String(prog.id)}
                  className="bg-white p-8 rounded-3xl shadow-sm border border-slate-100 text-left group hover:border-[#235B4E] transition-all relative overflow-hidden"
                >
                  <div className="absolute top-0 right-0 p-4 opacity-5 group-hover:opacity-10 transition-opacity">
                    <Package size={80} />
                  </div>

                  <div className="relative z-10">
                    <div className="w-12 h-12 bg-[#235B4E]/5 rounded-2xl flex items-center justify-center text-[#235B4E] mb-6 group-hover:bg-[#235B4E] group-hover:text-white transition-all">
                      <Package size={24} />
                    </div>

                    <h3 className="text-xs font-black text-[#235B4E] uppercase leading-tight mb-2 pr-10">
                      {prog.nombre_programa}
                    </h3>

                    <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">
                      {count} OBRAS REGISTRADAS
                    </span>

                    <div className="mt-8 pt-6 border-t border-slate-100 flex gap-3">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setFilters({
                            ...filters,
                            areaEjecutora: historyNav.areaEjecutora!,
                            programa: String(prog.id)
                          });
                          setSelectedDG(historyNav.areaEjecutora);
                          navigateTo('summary');
                        }}
                        className="flex-1 flex items-center justify-center gap-2 py-3 bg-[#235B4E] text-white rounded-xl font-black text-[9px] tracking-widest hover:bg-[#1a443a] transition-all shadow-sm"
                      >
                        <Printer size={14} /> REPORTE
                      </button>

                      <button
                        onClick={() => {
                          setHistoryNav({ ...historyNav, programa: String(prog.id) });
                          setFilters({ ...filters, programa: String(prog.id) });
                        }}
                        className="flex-1 flex items-center justify-center gap-2 py-3 bg-slate-100 text-slate-600 rounded-xl font-black text-[9px] tracking-widest hover:bg-slate-200 transition-all"
                      >
                        EXPLORAR <ArrowLeft size={14} className="rotate-180" />
                      </button>
                    </div>
                  </div>
                </motion.div>
              );

            })}

            {programasInArea.length === 0 && (
              <div className="col-span-full py-20 text-center bg-white rounded-3xl border border-dashed border-slate-200">
                <div className="flex flex-col items-center gap-4 opacity-30">
                  <Package size={48} />
                  <p className="text-xs font-black uppercase tracking-widest">
                    No hay programas registrados para esta área
                  </p>
                </div>
              </div>
            )}

          </div>
        )}
        {/* Level 3: Obras */}
        {historyNav.programa && (
          <div className="space-y-4">
            <div className="flex justify-between items-center mb-4 px-4">
              <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Listado de Obras — {getProgramaNombre(historyNav.programa, programas)}</h3>
              <span className="text-[10px] font-black text-[#691C32] bg-[#691C32]/5 px-4 py-1.5 rounded-full border border-[#691C32]/10">{filteredByProg.length} RESULTADOS</span>
            </div>
            {filteredByProg.map((o, idx) => (
              <motion.div
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: idx * 0.05 }}
                key={o.id}
                className="bg-white p-6 rounded-3xl shadow-sm border border-slate-100 flex items-center justify-between hover:shadow-md transition-all group hover:border-[#BC955C]/30"
              >
                <div className="flex-1 min-w-0 pr-10">
                  <div className="flex items-center gap-3 mb-2">
                    <span className="text-[9px] font-black bg-[#BC955C]/10 text-[#BC955C] px-3 py-1 rounded-lg tracking-tighter border border-[#BC955C]/20">
                      {o.idInstitucional}
                    </span>
                    <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest">
                      EJERCICIO {new Date(o.fechaCreacion || "").getFullYear()}
                    </span>
                  </div>
                  <h4 className="text-sm font-black text-slate-800 uppercase truncate group-hover:text-[#691C32] transition-colors">{o.infoGeneral.obra}</h4>
                  <div className="flex gap-4 mt-2">
                    <div className="flex items-center gap-1.5">
                      <Truck size={12} className="text-slate-300" />
                      <p className="text-[10px] text-slate-400 font-bold uppercase">
                        {getAlcaldiaNombre(o.infoGeneral.ubicaciones?.[0]?.alcaldia || "", alcaldias)}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <FileText size={12} className="text-slate-300" />
                      <p className="text-[10px] text-slate-400 font-bold uppercase">{o.infoGeneral.tipoProyecto}</p>
                    </div>
                    <div className={`flex items-center gap-1.5 px-2 py-0.5 rounded-md ${o.infoGeneral.tipoEjercicio === 'Multianual' ? 'bg-[#235B4E]/5 text-[#235B4E]' : 'bg-slate-50 text-slate-400'}`}>
                      <Clock size={10} />
                      <p className="text-[9px] font-black uppercase">{o.infoGeneral.tipoEjercicio}</p>
                    </div>
                  </div>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => { navigateTo('detail', o); }}
                    className="flex items-center gap-2 px-6 py-3 bg-[#691C32] text-white rounded-xl font-black text-[10px] tracking-widest hover:bg-[#4a1322] transition-all shadow-sm active:scale-95"
                  >
                    <FileText size={14} /> VER FICHA
                  </button>
                  <button
                    onClick={() => {
                      setSelectedObra(o);
                      setShouldPrint(true);
                      navigateTo('detail', o);
                    }}
                    className="p-3 text-slate-400 hover:text-[#691C32] hover:bg-[#691C32]/5 rounded-xl transition-all active:scale-95"
                    title="Imprimir"
                  >
                    <Printer size={20} />
                  </button>
                </div>
              </motion.div>
            ))}
            {filteredByProg.length === 0 && (
              <div className="py-20 text-center bg-white rounded-3xl border border-dashed border-slate-200">
                <div className="flex flex-col items-center gap-4 opacity-30">
                  <Search size={48} />
                  <p className="text-xs font-black uppercase tracking-widest">No hay obras registradas para este programa</p>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    );
  };

  const renderSummaryReport = () => {
    if (!selectedDG && !filters.areaEjecutora) return null;
    const currentDG = selectedDG || filters.areaEjecutora || "";

let dgObras = obras.filter(
  o => normalizeId(o.infoGeneral.areaEjecutora) === normalizeId(currentDG)
);

    if (filters.programa) {
      dgObras = dgObras.filter(
        o =>
normalizeId(o.infoGeneral.programa) ===
normalizeId(filters.programa)
      );
    }
    const totalObras = dgObras.length;
    const currentYear = new Date().getFullYear().toString();

    const anios = [...new Set(
      dgObras.map(o => {
        if (!o.fechaCreacion) return "-";
        const d = new Date(o.fechaCreacion);
        return isNaN(d.getTime()) ? "-" : d.getFullYear();
      })
    )];

    // Agrupar por programa
    const obrasPorPrograma = dgObras.reduce((acc, o) => {
      const prog = normalize(
        getProgramaNombre(o.infoGeneral.programa, programas)
      );

      if (!acc[prog]) acc[prog] = [];
      acc[prog].push(o);

      return acc;
    }, {} as Record<string, ProgramaObra[]>);

    return (
      <div className="max-w-5xl mx-auto bg-white p-12 rounded-[48px] shadow-2xl border border-slate-200 print:shadow-none print:border-none print:p-0 relative overflow-hidden">
        <div className="absolute top-0 left-0 w-full h-3 bg-gradient-to-r from-[#691C32] via-[#BC955C] to-[#235B4E]"></div>

        {/* Header Compacto */}
        <div className="flex justify-between items-center mb-10 border-b border-slate-100 pb-8">
          <div className="flex items-center gap-6">
            <img src="/web/assets/img/corazon-snfondo.png" alt="Logo" className="h-14 w-auto" referrerPolicy="no-referrer" />
            <div>
              <h1 className="text-3xl font-black text-[#691C32] tracking-tighter leading-none">SICOPS</h1>
              <p className="text-[9px] font-black text-slate-400 uppercase tracking-[0.2em] mt-1">Reporte Ejecutivo de Obra Pública</p>
            </div>
          </div>
          <div className="text-right">
            <p className="text-[9px] font-black text-[#BC955C] uppercase tracking-widest mb-1">ÁREA EJECUTORA</p>
            <p className="text-lg font-black text-[#691C32] uppercase">{getDGNombre(currentDG, dgs)}</p>
            {filters.programa && (
              <p className="text-[10px] font-black text-[#235B4E] uppercase tracking-tighter mt-1">
                {getProgramaNombre(filters.programa, programas)}
              </p>
            )}
          </div>
        </div>

        {/* Resumen Ejecutivo */}
        <div className="grid grid-cols-4 gap-4 mb-10">
          <div className="bg-slate-50 p-6 rounded-3xl border border-slate-100">
            <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest mb-1">TOTAL OBRAS</p>
            <p className="text-2xl font-black text-[#691C32]">{totalObras}</p>
          </div>
          <div className="bg-slate-50 p-6 rounded-3xl border border-slate-100">
            <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest mb-1">EJERCICIOS</p>
            <p className="text-sm font-black text-slate-800">{anios.join(', ')}</p>
          </div>
          <div className="bg-slate-50 p-6 rounded-3xl border border-slate-100">
            <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest mb-1">FECHA REPORTE</p>
            <p className="text-sm font-black text-slate-800">{new Date().toLocaleDateString()}</p>
          </div>
          <div className="bg-[#235B4E]/5 p-6 rounded-3xl border border-[#235B4E]/10 flex items-center justify-center">
            <span className="text-[9px] font-black text-[#235B4E] uppercase tracking-widest">SISTEMA VALIDADO</span>
          </div>
        </div>

        {/* Listado por Programa */}
        <div className="space-y-10">
          {Object.entries(obrasPorPrograma).map(([prog, items], pIdx) => (
            <div key={pIdx} className="break-inside-avoid">
              <div className="flex items-center gap-4 mb-4">
                <div className="h-px flex-1 bg-slate-100"></div>
                <h3 className="text-[10px] font-black text-[#BC955C] uppercase tracking-[0.3em]">
                  {prog}

                </h3>
                <div className="h-px flex-1 bg-slate-100"></div>
              </div>

              <div className="overflow-hidden rounded-2xl border border-slate-100">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-100">
                      <th className="px-4 py-3 text-[8px] font-black text-slate-500 uppercase tracking-widest">ID</th>
                      <th className="px-4 py-3 text-[8px] font-black text-slate-500 uppercase tracking-widest">OBRA</th>
                      <th className="px-4 py-3 text-[8px] font-black text-slate-500 uppercase tracking-widest">UBICACIÓN</th>
                      <th className="px-4 py-3 text-[8px] font-black text-slate-500 uppercase tracking-widest">AÑO</th>
                      <th className="px-4 py-3 text-[8px] font-black text-slate-500 uppercase tracking-widest text-right">TIPO</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(items as ProgramaObra[]).map((o, oIdx) => (
                      <tr key={oIdx} className="border-b border-slate-50 last:border-0 hover:bg-slate-50/50 transition-colors">
                        <td className="px-4 py-3 font-mono text-[9px] font-bold text-[#BC955C]">{o.idInstitucional}</td>
                        <td className="px-4 py-3 text-[10px] font-bold text-slate-800 uppercase leading-tight max-w-xs">{o.infoGeneral.obra}</td>
                        <td className="px-4 py-3 text-[9px] text-slate-500 uppercase font-medium">
                          {getAlcaldiaNombre(o.infoGeneral.ubicaciones?.[0]?.alcaldia || "", alcaldias)}
                          {" - "}
                          {o.infoGeneral.ubicaciones?.[0]?.coloniaNombre ||
                            getColoniaNombre(o.infoGeneral.ubicaciones?.[0]?.colonia || "", coloniasMap)}
                        </td>
                        <td className="px-4 py-3 text-[10px] font-black text-slate-400">
                          {o.fechaCreacion
                            ? new Date(o.fechaCreacion).getFullYear()
                            : "-"}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <span className={`text-[7px] font-black px-2 py-0.5 rounded-full uppercase tracking-tighter ${o.infoGeneral.tipoEjercicio === 'Multianual'
                            ? 'bg-[#235B4E]/10 text-[#235B4E]'
                            : 'bg-slate-100 text-slate-500'
                            }`}>
                            {o.infoGeneral.tipoEjercicio}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ))}
          {dgObras.length === 0 && (
            <div className="py-20 text-center opacity-20">
              <p className="text-xs font-black uppercase tracking-widest">
                No hay obras que coincidan con los criterios del reporte
              </p>
            </div>
          )}
        </div>

        {/* Footer Reporte */}
        <div className="mt-16 pt-8 border-t border-slate-100 flex justify-between items-center opacity-40">
          <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest">
            SICOPS - SISTEMA INTEGRAL DE CONTROL DE OBRA PÚBLICA
          </p>
          <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest">
            PÁGINA 1 DE 1
          </p>
        </div>

        {/* Footer Actions */}
        <div className="mt-20 pt-12 border-t-2 border-slate-100 flex justify-between items-center print:hidden relative z-10">
          <button
            onClick={() => navigateTo('history')}
            className="group flex items-center gap-4 text-slate-400 font-black text-[11px] tracking-[0.3em] hover:text-[#691C32] transition-all uppercase"
          >
            <div className="p-3 bg-slate-50 rounded-2xl group-hover:bg-[#691C32]/5 transition-colors">
              <ArrowLeft size={20} />
            </div>
            VOLVER AL HISTÓRICO
          </button>

          <button
            onClick={() => window.print()}
            className="px-10 py-5 bg-slate-900 text-white rounded-[24px] font-black text-[11px] tracking-[0.3em] hover:bg-slate-800 transition-all flex items-center gap-4 shadow-2xl hover:scale-[1.02] active:scale-[0.98]"
          >
            <Printer size={20} /> IMPRIMIR REPORTE ÁREA
          </button>
        </div>

        {/* Print Footer */}
        <div className="hidden print:flex flex-col items-center mt-32">
          <div className="grid grid-cols-2 gap-40 w-full px-20">
            <div className="text-center">
              <div className="w-full h-px bg-slate-300 mb-4"></div>
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Validó</p>
              <p className="text-[11px] font-black text-slate-800 mt-2 uppercase">
                Titular de la Dirección General
              </p>
            </div>
            <div className="text-center">
              <div className="w-full h-px bg-slate-300 mb-4"></div>
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Recibió</p>
              <p className="text-[11px] font-black text-slate-800 mt-2 uppercase">
                Control de Gestión SICOPS
              </p>
            </div>
          </div>
          <p className="text-[8px] text-slate-300 mt-20 font-mono">
            SICOPS v1.0.0 | REPORTE_DG | EMISIÓN: {new Date().toLocaleString()}
          </p>
        </div>
      </div>
    );
  };

  const renderDetail = () => {
    if (!selectedObra) return null;
    const o = selectedObra;

    return (
      <div className="max-w-5xl mx-auto bg-white p-16 rounded-[48px] shadow-2xl border border-slate-200 print:shadow-none print:border-none print:p-0 relative overflow-hidden">

        {/* Header Section */}
        <div className="flex justify-between items-start mb-16 border-b-2 border-slate-100 pb-12 relative z-10">
          <div className="flex items-center gap-10">
            <div>
              <h1 className="text-7xl font-black text-[#691C32] tracking-tighter leading-none">
                SICOPS
              </h1>
            </div>
          </div>

          <div className="text-right">
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">
              Año de Registro
            </p>
            <p className="text-lg font-black text-slate-800">
              {new Date(o.fechaCreacion || "").getFullYear()}
            </p>
          </div>
        </div>

        {/* Main Content Grid */}
        <div className="grid grid-cols-12 gap-12 relative z-10">
          {/* Left Column - Main Info */}
          <div className="col-span-8 space-y-12">
            <section>
              <div className="flex items-center gap-4 mb-8">
                <div className="p-2 bg-[#691C32]/10 rounded-xl">
                  <FileText size={20} className="text-[#691C32]" />
                </div>
                <h3 className="text-[#691C32] font-black text-[12px] uppercase tracking-[0.3em]">Identificación del Proyecto</h3>
              </div>

              <div className="bg-slate-50/30 p-10 rounded-[40px] border border-slate-100 backdrop-blur-sm space-y-10">
                <div>
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3">Denominación Oficial</p>
                  <p className="text-3xl font-black text-slate-900 uppercase leading-[1.1] tracking-tight">{o.infoGeneral.obra}</p>
                </div>

                <div className="grid grid-cols-2 gap-10 pt-10 border-t border-slate-200/50">
                  <div>
                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Área Ejecutora</p>
                    <p className="text-sm font-black text-slate-700 uppercase leading-snug">{getDGNombre(o.infoGeneral.areaEjecutora, dgs)}</p>
                  </div>
                  <div>
                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Eje Estratégico</p>
                    <p className="text-sm font-black text-slate-700 uppercase leading-snug">{getEjeNombre(o.infoGeneral.ejeEstrategico, ejes)}</p>
                  </div>
                  <div>
                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Programa</p>
                    <p className="text-sm font-black text-slate-700 uppercase leading-snug">{o.infoGeneral.programaNombre || getProgramaNombre(o.infoGeneral.programa, programas)}</p>
                  </div>
                  <div>
                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Tipo de Proyecto</p>
                    <p className="text-sm font-black text-slate-700 uppercase leading-snug">{o.infoGeneral.tipoProyecto}</p>
                  </div>
                </div>
              </div>
            </section>

            <section>
              <div className="flex items-center gap-4 mb-8">
                <div className="p-2 bg-[#235B4E]/10 rounded-xl">
                  <Truck size={20} className="text-[#235B4E]" />
                </div>
                <h3 className="text-[#235B4E] font-black text-[12px] uppercase tracking-[0.3em]">Ubicaciones</h3>
              </div>

              <div className="space-y-6">
                {o.infoGeneral.ubicaciones.map((u, idx) => (
                  <div key={idx} className="bg-slate-50/30 p-10 rounded-[40px] border border-slate-100 backdrop-blur-sm">
                    <div className="grid grid-cols-2 gap-6">
                      <div>
                        <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Alcaldía</p>
                        <p className="text-sm font-black text-slate-700 uppercase leading-snug">
                          {getAlcaldiaNombre(u.alcaldia, alcaldias)}
                        </p>
                      </div>
                      <div>
                        <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Colonia</p>
                        <p className="text-sm font-black text-slate-700 uppercase leading-snug">
                          {u.coloniaNombre || getColoniaNombre(u.colonia, coloniasMap)}
                        </p>
                      </div>
                      {o.infoGeneral.tipoUbicacion === 'PREDIO' && (
                        <>
                          <div>
                            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Calle</p>
                            <p className="text-sm font-black text-slate-700 uppercase leading-snug">{u.calle}</p>
                          </div>
                          <div>
                            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Número</p>
                            <p className="text-sm font-black text-slate-700 uppercase leading-snug">
                              {u.numero}
                            </p>
                          </div>
                          <div>
                            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Entre calle</p>
                            <p className="text-sm font-black text-slate-700 uppercase leading-snug">{u.entreCalle}</p>
                          </div>
                        </>
                      )}
                      {o.infoGeneral.tipoUbicacion === 'MOVILIDAD' && (
                        <>
                          <div>
                            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">ORIGEN</p>
                            <p className="text-sm font-black text-slate-700 uppercase leading-snug">{u.iniciaCalle}</p>
                          </div>
                          <div>
                            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">DESTINO</p>
                            <p className="text-sm font-black text-slate-700 uppercase leading-snug">{u.finalizaCalle}</p>
                          </div>
                        </>
                      )}
                      {o.infoGeneral.tipoUbicacion === 'POLIGONO' && (
                        <div className="col-span-2">
                          <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Nombre del polígono</p>
                          <p className="text-sm font-black text-slate-700 uppercase leading-snug">{u.nombrePoligono}</p>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {o.infoGeneral.tipoEjercicio === 'Multianual' && (
              <section>
                <div className="flex items-center gap-4 mb-8">
                  <div className="p-2 bg-[#BC955C]/10 rounded-xl">
                    <Clock size={20} className="text-[#BC955C]" />
                  </div>
                  <h3 className="text-[#BC955C] font-black text-[12px] uppercase tracking-[0.3em]">Seguimiento Multianual</h3>
                </div>

                <div className="grid grid-cols-2 gap-8">
                  <div className="bg-gradient-to-br from-slate-800 to-slate-900 p-8 rounded-[32px] text-white shadow-xl relative overflow-hidden group">
                    <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:scale-110 transition-transform">
                      <CheckCircle2 size={60} />
                    </div>
                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-4">Avance Esperado Año 1</p>
                    <div className="flex items-baseline gap-2">
                      <p className="text-5xl font-black tracking-tighter">{o.infoGeneral.avanceAnio1 || '0'}</p>
                      <span className="text-xl font-black text-[#BC955C]">%</span>
                    </div>
                    <div className="mt-6 h-2 bg-white/10 rounded-full overflow-hidden">
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${o.infoGeneral.avanceAnio1 || 0}%` }}
                        className="h-full bg-[#BC955C]"
                      />
                    </div>
                  </div>

                  <div className="bg-gradient-to-br from-slate-800 to-slate-900 p-8 rounded-[32px] text-white shadow-xl relative overflow-hidden group">
                    <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:scale-110 transition-transform">
                      <CheckCircle2 size={60} />
                    </div>
                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-4">Avance Esperado Año 2</p>
                    <div className="flex items-baseline gap-2">
                      <p className="text-5xl font-black tracking-tighter">{o.infoGeneral.avanceAnio2 || '0'}</p>
                      <span className="text-xl font-black text-[#235B4E]">%</span>
                    </div>
                    <div className="mt-6 h-2 bg-white/10 rounded-full overflow-hidden">
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${o.infoGeneral.avanceAnio2 || 0}%` }}
                        className="h-full bg-[#235B4E]"
                      />
                    </div>
                  </div>
                </div>
              </section>
            )}
          </div>

          {/* Right Column - Contracts */}
          <div className="col-span-4 space-y-10">
            <section>
              <div className="flex items-center gap-4 mb-8">
                <div className="p-2 bg-slate-100 rounded-xl">
                  <FileText size={20} className="text-slate-600" />
                </div>
                <h3 className="text-slate-800 font-black text-[12px] uppercase tracking-[0.3em]">Contratos</h3>
              </div>

              <div className="space-y-6">
                {o.contratos.map((c, idx) => (
                  <div key={idx} className="bg-white p-8 rounded-[32px] border border-slate-100 shadow-lg hover:shadow-xl transition-all relative group">
                    <div className="absolute top-0 right-0 w-2 h-full bg-[#235B4E] rounded-r-[32px] opacity-0 group-hover:opacity-100 transition-opacity"></div>

                    <div className="flex items-center gap-3 mb-4">
                      <div className="w-8 h-8 bg-[#235B4E]/10 rounded-xl flex items-center justify-center text-[#235B4E] font-black text-xs">
                        {idx + 1}
                      </div>
                      <h4 className="text-sm font-black text-slate-800 uppercase leading-tight">{c.numero}</h4>
                    </div>
                    <div>
                      <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest mb-1">Objeto del contrato</p>
                      <p className="text-[10px] font-bold text-slate-700 leading-tight uppercase">
                        {c.objeto}
                      </p>
                    </div>
                    <div className="space-y-4">
                      <div>
                        <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest mb-1">Empresa</p>
                        <p className="text-[10px] font-bold text-slate-700 leading-tight uppercase">{c.empresa}</p>
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest mb-1">Tipo</p>
                          <p className="text-[9px] font-black text-[#691C32] uppercase">{c.tipo}</p>
                        </div>
                      </div>
                      <div>
                        <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest mb-1">Monto</p>
                        <p className="text-[10px] font-black text-slate-800">{Number(c.monto).toLocaleString()}</p>
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest mb-1">Inicio</p>
                          <p className="text-[9px] font-bold text-slate-600">{c.fecha_inicio}</p>
                        </div>
                        <div>
                          <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest mb-1">Fin</p>
                          <p className="text-[9px] font-bold text-slate-600">{c.fecha_fin}</p>
                        </div>
                      </div>
                      <div>
                        <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest mb-1">Responsable</p>
                        <p className="text-[9px] font-bold text-slate-600 uppercase">{c.responsable}</p>
                      </div>
                      <div>
                        <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest mb-1">Supervisor</p>
                        <p className="text-[9px] font-bold text-slate-600 uppercase">{c.supervisor}</p>
                      </div>
                      <div>
                        <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest mb-1">Residente</p>
                        <p className="text-[9px] font-bold text-slate-600 uppercase">{c.residente}</p>
                      </div>
                    </div>
                  </div>
                ))}
                {o.contratos.length === 0 && (
                  <p className="text-[10px] text-slate-400 font-bold uppercase text-center py-10">No hay contratos registrados</p>
                )}
              </div>
            </section>
          </div>
        </div>

        {/* Action Footer */}
        <div className="mt-20 pt-12 border-t-2 border-slate-100 flex justify-between items-center print:hidden relative z-10">
          <button
            onClick={() => {
              setHistoryNav({ areaEjecutora: null, programa: null });
              navigateTo('history');
            }}
            className="group flex items-center gap-4 text-slate-400 font-black text-[11px] tracking-[0.3em] hover:text-[#691C32] transition-all uppercase"
          >
            <div className="p-3 bg-slate-50 rounded-2xl group-hover:bg-[#691C32]/5 transition-colors">
              <ArrowLeft size={20} />
            </div>
            VOLVER AL HISTÓRICO
          </button>

          <div className="flex gap-6">
            <button
              onClick={() => window.print()}
              className="px-10 py-5 bg-slate-900 text-white rounded-[24px] font-black text-[11px] tracking-[0.3em] hover:bg-slate-800 transition-all flex items-center gap-4 shadow-2xl hover:scale-[1.02] active:scale-[0.98]"
            >
              <Printer size={20} /> GENERAR REPORTE OFICIAL PDF
            </button>
          </div>
        </div>

        {/* Print Footer */}
        <div className="hidden print:flex flex-col items-center mt-32">
          <div className="grid grid-cols-2 gap-40 w-full px-20">
            <div className="text-center">
              <div className="w-full h-px bg-slate-300 mb-4"></div>
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Elaboró</p>
              <p className="text-[11px] font-black text-slate-800 mt-2 uppercase">Responsable Técnico de Obra</p>
            </div>
            <div className="text-center">
              <div className="w-full h-px bg-slate-300 mb-4"></div>
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Autorizó</p>
              <p className="text-[11px] font-black text-slate-800 mt-2 uppercase">Área Ejecutora</p>
            </div>
          </div>
          <p className="text-[8px] text-slate-300 mt-20 font-mono">
            SICOPS v2.0.0 | HASH_ID: {String(o.id || "").substring(0, 8)} | EMISIÓN: {new Date().toLocaleString()}
          </p>
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-[#F4F1ED] text-slate-900 font-sans selection:bg-[#BC955C]/30 selection:text-[#691C32]">
      {/* Navigation */}
      <nav className="bg-white/90 backdrop-blur-md border-b border-[#BC955C]/20 sticky top-0 z-50 print:hidden shadow-sm">
        <div className="flex h-24">
          {/* Main Header Content */}
          <div className="flex-1 flex items-center justify-between px-10">
            <div className="flex items-center gap-10">
              <div className="flex items-center gap-5">
                <img src="/web/assets/img/corazon-snfondo.png" alt="Logo" className="h-14 w-auto drop-shadow-sm" referrerPolicy="no-referrer" />
                <div className="w-px h-10 bg-slate-200"></div>
                <img src="/web/assets/img/ajosobse.png" alt="Mascota" className="h-14 w-auto drop-shadow-sm" referrerPolicy="no-referrer" />
              </div>

              <div className="flex flex-col">
                <h1 className="text-4xl font-black tracking-tighter text-[#691C32] leading-none flex items-baseline gap-2">
                  CENTRO DE CAPTURA SICOPS
                </h1>
                <p className="text-[10px] font-black text-[#BC955C] uppercase tracking-[0.2em] mt-1">
                  Sistema Integral de Control de Obra Pública SOBSE
                </p>
              </div>
            </div>

            <div className="flex gap-3">
              <button
                onClick={() => navigateTo('form')}
                className={`px-6 py-2.5 rounded-lg font-black text-[10px] transition-all flex items-center gap-2 border-2 tracking-widest ${view === 'form' ? 'bg-[#691C32] text-white border-[#691C32] shadow-md' : 'bg-white text-[#691C32] border-slate-200 hover:border-[#691C32]'}`}
              >
                <Plus size={14} /> CAPTURA
              </button>
              <button
                onClick={() => {
                  setHistoryNav({ areaEjecutora: null, programa: null });
                  navigateTo('history');
                }}
                className={`px-6 py-2.5 rounded-lg font-black text-[10px] transition-all flex items-center gap-2 border-2 tracking-widest ${view === 'history' || view === 'detail' ? 'bg-[#691C32] text-white border-[#691C32] shadow-md' : 'bg-white text-[#691C32] border-slate-200 hover:border-[#691C32]'}`}
              >
                <History size={14} /> REGISTROS
              </button>
            </div>
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 py-12">
        <AnimatePresence mode="wait">
          <motion.div
            key={view}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            transition={{ duration: 0.2 }}
          >
            {view === 'form' && renderForm()}
            {view === 'history' && renderHistory()}
            {view === 'detail' && renderDetail()}
            {view === 'summary' && renderSummaryReport()}
          </motion.div>
        </AnimatePresence>
      </main>

      {/* Footer */}
      <footer className="py-12 border-t border-slate-200 text-center print:hidden">
        <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">
          © {new Date().getFullYear()} SICOPS - SISTEMA DE CONTROL DE OBRA PÚBLICA SOBSE
        </p>
      </footer>
    </div>
  );
}
