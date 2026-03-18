// 🔥 IMPORTANTE: ruta relativa para producción en subcarpeta
const API_BASE = import.meta.env.VITE_API_BASE || "./api";

/* ===============================
   UTILIDAD BASE (PRO)
================================ */
async function fetchJSON(url: string, options: RequestInit = {}) {
  try {
    const response = await fetch(url, {
      headers: {
        "Content-Type": "application/json",
        ...(options.headers || {})
      },
      ...options
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }

    const data = await response.json();

    if (!data || typeof data !== "object") {
      throw new Error("Respuesta inválida del servidor");
    }

    return data;

  } catch (error) {
    console.error("❌ API error:", error);

    return {
      status: "error",
      detalle: "Error de conexión con el servidor"
    };
  }
}

/* ===============================
   OBRAS
================================ */
export async function listarObras() {
  return await fetchJSON(`${API_BASE}/listar_obras.php`);
}

/* ===============================
   GUARDAR OBRA
================================ */
export async function guardarObra(payload: any) {
  return await fetchJSON(`${API_BASE}/guardar_obra.php`, {
    method: "POST",
    body: JSON.stringify(payload)
  });
}

/* ===============================
   CATÁLOGO COMPLETO
================================ */
export async function getCatalogoCompleto() {
  return await fetchJSON(`${API_BASE}/get_catalogo_completo.php`);
}

/* ===============================
   DIRECTORIO 🔥 (NUEVO)
================================ */
export async function listarDirectorio(idDG: string | number) {
  if (!idDG) return [];

  try {
    const data = await fetchJSON(
      `${API_BASE}/directorio.php?id_dg=${idDG}`
    );

    // 🔥 Tu API devuelve array directo
    if (Array.isArray(data)) return data;

    // fallback por si cambias formato después
    if (data?.status === "ok") return data.data || [];

    return [];

  } catch (error) {
    console.error("❌ Error listarDirectorio:", error);
    return [];
  }
}

/* ===============================
   LEGADO (OPCIONAL)
================================ */
export async function listarDGs() {
  const data = await fetchJSON(`${API_BASE}/get_dgs.php`);
  return data?.status === "ok" ? data.dgs : [];
}

export async function listarEjes(idDG: string) {
  if (!idDG) return [];

  const data = await fetchJSON(
    `${API_BASE}/get_ejes.php?id_dg=${idDG}`
  );

  return data?.status === "ok" ? data.ejes : [];
}

export async function listarProgramas(idDG: string, eje: string) {
  if (!idDG || !eje) return [];

  const data = await fetchJSON(
    `${API_BASE}/get_programas.php?id_dg=${idDG}&eje=${encodeURIComponent(eje)}`
  );

  return data?.status === "ok" ? data.programas : [];
}

/* ===============================
   UBICACIÓN
================================ */
export async function listarAlcaldias() {
  const data = await fetchJSON(`${API_BASE}/get_alcaldias.php`);

  // 🔥 Soporta ambos formatos
  if (Array.isArray(data)) return data;

  return data?.status === "ok" ? data.alcaldias : [];
}

/* ===============================
   🔥 COLONIAS (FIX CRÍTICO)
================================ */
export async function listarColonias(idAlcaldia: string) {
  if (!idAlcaldia) {
    console.warn("⚠️ listarColonias sin idAlcaldia");
    return [];
  }

  try {
    console.log("🚀 API COLONIAS:", idAlcaldia);

    let data = await fetchJSON(
      `${API_BASE}/get_colonias.php?alcaldia=${idAlcaldia}`
    );

    // 🔥 fallback
    if (data?.status === "error") {
      console.warn("⚠️ Probando fallback id_alcaldia...");
      data = await fetchJSON(
        `${API_BASE}/get_colonias.php?id_alcaldia=${idAlcaldia}`
      );
    }

    console.log("✅ RESPUESTA COLONIAS:", data);

    if (Array.isArray(data)) return data;

    if (data?.status === "ok") {
      return data.colonias || [];
    }

    return [];

  } catch (error) {
    console.error("❌ Error listarColonias:", error);
    return [];
  }
}