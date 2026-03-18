import express from "express";
import { createServer as createViteServer } from "vite";
import fs from "fs";
import path from "path";

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // Ensure data directories exist
  const dataDir = path.join(process.cwd(), "data");
  const fichasDir = path.join(dataDir, "fichas");
  if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir);
  if (!fs.existsSync(fichasDir)) fs.mkdirSync(fichasDir);

  const contadorPath = path.join(dataDir, "contador.json");
  if (!fs.existsSync(contadorPath)) {
    fs.writeFileSync(contadorPath, JSON.stringify({ total: 0, series: {} }));
  }

  // API Routes
  app.get("/api/historico", (req, res) => {
    try {
      const allFichas: any[] = [];
      const years = fs.readdirSync(fichasDir);
      
      years.forEach(year => {
        const yearPath = path.join(fichasDir, year);
        if (fs.lstatSync(yearPath).isDirectory()) {
          const files = fs.readdirSync(yearPath);
          files.forEach(file => {
            if (file.endsWith(".json")) {
              const content = JSON.parse(fs.readFileSync(path.join(yearPath, file), "utf-8"));
              allFichas.push(content);
            }
          });
        }
      });
      
      res.json(allFichas);
    } catch (error) {
      res.status(500).json({ error: "Error al leer histórico" });
    }
  });

  app.get("/api/ficha/:id", (req, res) => {
    try {
      const id = req.params.id;
      const parts = id.split("|");
      const year = parts[3];
      const fileName = `${id.replace(/\|/g, "_")}.json`;
      const filePath = path.join(fichasDir, year, fileName);
      
      if (fs.existsSync(filePath)) {
        const content = JSON.parse(fs.readFileSync(filePath, "utf-8"));
        res.json(content);
      } else {
        res.status(404).json({ error: "Ficha no encontrada" });
      }
    } catch (error) {
      res.status(500).json({ error: "Error al leer ficha" });
    }
  });

  app.post("/api/guardar", (req, res) => {
    try {
      const data = req.body;
      const year = data.programa.anio || new Date().getFullYear().toString();
      const yearDir = path.join(fichasDir, year);
      
      if (!fs.existsSync(yearDir)) fs.mkdirSync(yearDir);

      // Get next counter
      const contador = JSON.parse(fs.readFileSync(contadorPath, "utf-8"));
      const serieKey = `${data.programa.dg}_${data.programa.eje}_${year}`;
      const currentCount = (contador.series[serieKey] || 0) + 1;
      contador.series[serieKey] = currentCount;
      contador.total += 1;
      fs.writeFileSync(contadorPath, JSON.stringify(contador));

      // Generate ID
      const padCount = currentCount.toString().padStart(4, "0");
      const primeraObra = data.obras[0]?.nombre || "OBRA";
      const primeraAlcaldia = data.obras[0]?.alcaldia || "CDMX";
      
      const clean = (str: string) => str.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^A-Z0-9]/gi, "").toUpperCase();
      
      const id = `${clean(data.programa.dg)}|${clean(data.programa.eje || "NA")}|${clean(data.programa.nombre)}|${year}|${clean(primeraAlcaldia)}|${clean(primeraObra)}|${padCount}`;
      
      data.id = id;
      data.fechaCreacion = new Date().toISOString();

      const fileName = `${id.replace(/\|/g, "_")}.json`;
      fs.writeFileSync(path.join(yearDir, fileName), JSON.stringify(data, null, 2));

      res.json({ success: true, id });
    } catch (error) {
      console.error(error);
      res.status(500).json({ error: "Error al guardar ficha" });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.join(process.cwd(), "dist")));
    app.get("*", (req, res) => {
      res.sendFile(path.join(process.cwd(), "dist", "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
