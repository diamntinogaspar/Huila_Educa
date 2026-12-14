import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { ExternalLink, MapPin, Navigation } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Course, Institution } from '../types';

interface HuilaMapProps {
  institutions: Institution[];
  courses: Course[];
  focusInstitutionId?: string;
  heightClass?: string;
  onSelectInstitution?: (id: string) => void;
}

const MUNICIPALITY_CENTERS: Record<string, { lat: number; lng: number; zoom: number }> = {
  Toda: { lat: -14.55, lng: 14.25, zoom: 8 },
  Lubango: { lat: -14.9172, lng: 13.4925, zoom: 13 },
  Matala: { lat: -14.7394, lng: 15.0342, zoom: 13 },
  Caconda: { lat: -13.7333, lng: 15.0667, zoom: 13 },
};

export function HuilaMap({
  institutions,
  courses,
  focusInstitutionId,
  heightClass = 'h-[440px]',
  onSelectInstitution,
}: HuilaMapProps) {
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const markersRef = useRef<Map<string, L.Marker>>(new Map());

  const [selectedId, setSelectedId] = useState<string>(
    focusInstitutionId || institutions[0]?.id || ''
  );
  const [municipalityFocus, setMunicipalityFocus] = useState<string>('Lubango');

  const selectedInst = useMemo(
    () => institutions.find((i) => i.id === selectedId) || institutions[0],
    [institutions, selectedId]
  );

  const coursesCountByInst = useMemo(() => {
    const map = new Map<string, Course[]>();
    for (const c of courses) {
      const list = map.get(c.institutionId) || [];
      list.push(c);
      map.set(c.institutionId, list);
    }
    return map;
  }, [courses]);

  useEffect(() => {
    if (focusInstitutionId) {
      setSelectedId(focusInstitutionId);
    }
  }, [focusInstitutionId]);

  useEffect(() => {
    if (!mapContainerRef.current || mapInstanceRef.current) return;

    const initialTarget = focusInstitutionId
      ? institutions.find((i) => i.id === focusInstitutionId)
      : null;

    const center: [number, number] = initialTarget
      ? [initialTarget.coordinates.lat, initialTarget.coordinates.lng]
      : [-14.9172, 13.4925];

    const map = L.map(mapContainerRef.current, {
      center,
      zoom: initialTarget ? 14 : 12,
      scrollWheelZoom: false,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 18,
    }).addTo(map);

    mapInstanceRef.current = map;

    return () => {
      map.remove();
      mapInstanceRef.current = null;
      markersRef.current.clear();
    };
  }, []);

  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;

    markersRef.current.forEach((m) => m.remove());
    markersRef.current.clear();

    institutions.forEach((inst) => {
      const isSelected = inst.id === selectedInst?.id;
      const safeAcronym = inst.acronym
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
      const icon = L.divIcon({
        className: 'huila-custom-pin',
        html: `<div style="display:flex;align-items:center;justify-content:center;padding:4px 8px;border-radius:8px;font-family:'Plus Jakarta Sans',sans-serif;font-size:11px;font-weight:700;white-space:nowrap;box-shadow:0 2px 6px rgba(11,31,58,0.28);border:2px solid ${
          isSelected ? '#B48327' : '#ffffff'
        };background:${isSelected ? '#0B1F3A' : inst.type === 'Pública' ? '#1E40AF' : '#334155'};color:#ffffff;">${safeAcronym}</div>`,
        iconSize: [70, 28],
        iconAnchor: [35, 14],
      });

      const marker = L.marker([inst.coordinates.lat, inst.coordinates.lng], { icon }).addTo(map);
      marker.on('click', () => {
        setSelectedId(inst.id);
      });
      markersRef.current.set(inst.id, marker);
    });
  }, [institutions, selectedInst?.id]);

  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map || !selectedInst) return;
    map.setView([selectedInst.coordinates.lat, selectedInst.coordinates.lng], 14, {
      animate: true,
    });
  }, [selectedInst?.id]);

  const handleMunicipalityZoom = (key: string) => {
    setMunicipalityFocus(key);
    const target = MUNICIPALITY_CENTERS[key];
    if (mapInstanceRef.current && target) {
      mapInstanceRef.current.setView([target.lat, target.lng], target.zoom, { animate: true });
    }
  };

  const instCourses = selectedInst ? coursesCountByInst.get(selectedInst.id) || [] : [];

  return (
    <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
      <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-sm font-semibold text-[#0B1F3A]">
          <MapPin className="w-4 h-4 text-[#B48327]" aria-hidden="true" />
          <span>Mapa Geográfico — Província da Huíla</span>
        </div>
        <div className="flex flex-wrap items-center gap-1 bg-white border border-slate-200 rounded-lg p-1">
          {Object.keys(MUNICIPALITY_CENTERS).map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => handleMunicipalityZoom(key)}
              className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                municipalityFocus === key
                  ? 'bg-[#0B1F3A] text-white'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {key === 'Toda' ? 'Toda a Huíla' : key}
            </button>
          ))}
        </div>
      </div>

      <div className="grid lg:grid-cols-12">
        <div className="lg:col-span-8 relative">
          <div ref={mapContainerRef} className={`w-full ${heightClass}`} />
        </div>

        <div className="lg:col-span-4 border-t lg:border-t-0 lg:border-l border-slate-200 flex flex-col justify-between bg-white">
          <div className="p-4 space-y-4">
            <div>
              <p className="text-xs font-medium text-slate-500">
                Instituição seleccionada · {selectedInst?.type}
              </p>
              <h3 className="text-base font-bold text-slate-900 mt-1">
                {selectedInst?.name}
              </h3>
              <p className="text-xs text-slate-600 mt-1">{selectedInst?.address}</p>
            </div>

            <div className="border-t border-slate-100 pt-3 space-y-1.5 text-xs text-slate-700">
              <p>
                <span className="font-semibold text-slate-900">Município:</span>{' '}
                {selectedInst?.municipality}
              </p>
              <p>
                <span className="font-semibold text-slate-900">Coordenadas:</span>{' '}
                <span className="font-mono tabular-nums">
                  {selectedInst?.coordinates.lat.toFixed(4)}, {selectedInst?.coordinates.lng.toFixed(4)}
                </span>
              </p>
              <p>
                <span className="font-semibold text-slate-900">Telefone:</span>{' '}
                {selectedInst?.phone}
              </p>
            </div>

            <div className="border-t border-slate-100 pt-3">
              <p className="text-xs font-semibold text-slate-900 mb-1.5">
                Cursos cadastrados ({instCourses.length})
              </p>
              <ul className="space-y-1 max-h-28 overflow-y-auto text-xs text-slate-600">
                {instCourses.slice(0, 5).map((c) => (
                  <li key={c.id} className="truncate">
                    · {c.name} ({c.degree})
                  </li>
                ))}
                {instCourses.length === 0 && (
                  <li className="text-slate-400">Sem cursos registados no momento.</li>
                )}
              </ul>
            </div>
          </div>

          <div className="p-4 border-t border-slate-100 bg-slate-50 flex flex-wrap items-center gap-2">
            {selectedInst && (
              <a
                href={`https://www.openstreetmap.org/directions?to=${selectedInst.coordinates.lat},${selectedInst.coordinates.lng}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-2 bg-[#0B1F3A] hover:bg-[#132F54] text-white text-xs font-semibold rounded-lg transition-colors whitespace-nowrap"
              >
                <Navigation className="w-3.5 h-3.5" />
                <span>Obter direcções</span>
                <ExternalLink className="w-3 h-3 opacity-80" />
              </a>
            )}
            {onSelectInstitution && selectedInst && (
              <button
                type="button"
                onClick={() => onSelectInstitution(selectedInst.id)}
                className="px-3 py-2 bg-white border border-slate-300 hover:bg-slate-100 text-slate-800 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer"
              >
                Ver instituição
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Institution quick selector strip */}
      <div className="px-4 py-2.5 bg-slate-50 border-t border-slate-200 flex items-center gap-2 overflow-x-auto">
        <span className="text-xs font-medium text-slate-500 whitespace-nowrap">Marcadores:</span>
        {institutions.map((inst) => (
          <button
            key={inst.id}
            type="button"
            onClick={() => setSelectedId(inst.id)}
            className={`px-2.5 py-1 text-xs rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              selectedInst?.id === inst.id
                ? 'bg-[#0B1F3A] text-white font-semibold'
                : 'bg-white border border-slate-200 text-slate-700 hover:border-slate-300'
            }`}
          >
            {inst.acronym}
          </button>
        ))}
      </div>
    </div>
  );
}
