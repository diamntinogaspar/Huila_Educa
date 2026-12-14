import { ArrowRight, ExternalLink, MapPin } from 'lucide-react';
import { useMemo } from 'react';
import { HuilaMap } from '../components/HuilaMap';
import { Course, Institution } from '../types';

interface MapPageProps {
  institutions: Institution[];
  courses: Course[];
  onSelectInstitution: (id: string) => void;
}

export function MapPage({ institutions, courses, onSelectInstitution }: MapPageProps) {
  const courseCounts = useMemo(() => {
    const map = new Map<string, number>();
    for (const c of courses) {
      map.set(c.institutionId, (map.get(c.institutionId) || 0) + 1);
    }
    return map;
  }, [courses]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="border-b border-slate-200 pb-6">
        <p className="text-xs font-semibold uppercase tracking-widest text-[#996D1C]">
          Geolocalização Académica
        </p>
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#0B1F3A] mt-1">
          Mapa das Instituições de Ensino Superior na Huíla
        </h1>
        <p className="text-sm sm:text-base text-slate-600 mt-2 max-w-3xl">
          Explora a localização exacta das universidades, institutos superiores e pólos municipais em Lubango, Matala e Caconda.
        </p>
      </div>

      <HuilaMap
        institutions={institutions}
        courses={courses}
        heightClass="h-[520px]"
        onSelectInstitution={onSelectInstitution}
      />

      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {institutions.map((inst) => (
          <div
            key={inst.id}
            className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col justify-between gap-3"
          >
            <div>
              <p className="text-xs text-slate-500">
                {inst.type} · {inst.municipality} · {courseCounts.get(inst.id) || 0} curso(s)
              </p>
              <h2 className="text-sm font-bold text-[#0B1F3A] mt-1">{inst.name}</h2>
              <p className="text-xs text-slate-600 mt-1 flex items-start gap-1">
                <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
                <span>{inst.address}</span>
              </p>
            </div>
            <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-xs">
              <a
                href={`https://www.openstreetmap.org/directions?to=${inst.coordinates.lat},${inst.coordinates.lng}`}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#1D4ED8] hover:underline inline-flex items-center gap-1 font-medium"
              >
                <span>Direcções</span>
                <ExternalLink className="w-3 h-3" />
              </a>
              <button
                type="button"
                onClick={() => onSelectInstitution(inst.id)}
                className="font-semibold text-[#0B1F3A] inline-flex items-center gap-1 cursor-pointer"
              >
                <span>Ver perfil</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
