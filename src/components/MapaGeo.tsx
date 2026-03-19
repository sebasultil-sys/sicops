import { MapContainer, TileLayer, FeatureGroup } from "react-leaflet";
import { EditControl } from "react-leaflet-draw";
import { useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import "leaflet-draw/dist/leaflet.draw.css";

interface Props {
  onChange: (geojson: any) => void;
}

export default function MapaGeo({ onChange }: Props) {
  const featureGroupRef = useRef<L.FeatureGroup>(null);

  // 🔥 Función para convertir a FeatureCollection
  const toFeatureCollection = (layer: any) => {
    const geo = layer.toGeoJSON();

    return {
      type: "FeatureCollection",
      features: [geo]
    };
  };

  return (
    <MapContainer
      center={[19.4326, -99.1332]}
      zoom={12}
      className="sicops-map"
      style={{ height: "400px", width: "100%", borderRadius: "12px" }}
    >
      {/* 🔥 Tile más limpio */}
      <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />

      <FeatureGroup ref={featureGroupRef}>
        <EditControl
          position="topright"

          draw={{
            rectangle: false,
            circle: false,
            circlemarker: false,
          }}

          // 🔥 CUANDO CREAS
          onCreated={(e: any) => {
            const layer = e.layer;

            // 🧹 Limpiar anteriores (solo 1 geometría activa)
            featureGroupRef.current?.clearLayers();
            featureGroupRef.current?.addLayer(layer);

            const geojson = toFeatureCollection(layer);

            console.log("🗺 GEOJSON CREATED:", geojson);

            onChange(geojson);
          }}

          // 🔥 CUANDO EDITAS
          onEdited={(e: any) => {
            const layers = e.layers.getLayers();

            if (layers.length > 0) {
              const geojson = {
                type: "FeatureCollection",
                features: layers.map((l: any) => l.toGeoJSON())
              };

              console.log("✏️ GEOJSON EDITED:", geojson);

              onChange(geojson);
            }
          }}

          // 🔥 CUANDO BORRAS
          onDeleted={() => {
            console.log("🧹 GEOJSON DELETED");
            onChange(null);
          }}
        />
      </FeatureGroup>
    </MapContainer>
  );
}
