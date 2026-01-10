import Image from 'next/image';
import prisma from '@/lib/prisma';
import { notFound } from 'next/navigation';
import { Calendar, ScanBarcode, Dog, PawPrint, CheckCircle, Stethoscope } from "lucide-react";
import TimelineSection, { RelatedTimeline, RelatedVacunacion } from '@/components/timeline/timeLineSection';
import HistoriaWrapper from '@/components/historiaWrapper';
import AIReportModal from "@/components/AIReportModal"; 

// Helper para formato de fecha seguro (UTC)
const formatDateDisplay = (date: Date | null | undefined) => {
  if (!date) return "-";
  return date.toLocaleDateString("es-AR", {
      day: "2-digit", 
      month: "2-digit", 
      year: "numeric",
      timeZone: "UTC" 
  });
};

export default async function SingleMascotasPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const resolvedParams = await params;
  const idMascota = Number(resolvedParams.id);
  if (Number.isNaN(idMascota)) return notFound();

  // 1. OBTENER DATOS DE CABECERA (Lo mínimo indispensable)
  const mascota = await prisma.mascota.findUnique({
    where: { idMascota },
    include: { propietario: true }, // Ya no traemos toda la historia aquí para no bloquear
  });

  if (!mascota) return notFound();

  // 2. PARALELISMO REAL (Promise.all)
  // Ejecutamos 5 consultas simultáneas. El tiempo total será el de la más lenta (no la suma de todas).
  const [
    historiaRaw,
    ultimaConsulta,
    totalConsultas,
    ultimaVacuna,
    consultasRecientes,
    vacunasRecientes,
    veterinarios
  ] = await Promise.all([
    
    // A. Historia Clínica (Datos generales)
    prisma.historiaClinica.findFirst({
      where: { idMascota },
      include: {
        previasEnfermedades: true,
        previasCirugias: true,
        tratamientosRecientes: true,
      }
    }),

    // B. Última Consulta (Optimizado con findFirst)
    historiaRaw ? prisma.lineaTiempo.findFirst({
      where: { idHistoriaClinica: historiaRaw?.idHistoriaClinica, deletedAt: null },
      orderBy: { fechaCreacion: 'desc' },
      select: { fechaCreacion: true }
    }) : null,

    // C. Conteo Total de Consultas (Count es ultra rápido)
    historiaRaw ? prisma.lineaTiempo.count({
      where: { idHistoriaClinica: historiaRaw?.idHistoriaClinica, deletedAt: null }
    }) : 0,

    // D. Última Vacuna
    prisma.registroVacunacion.findFirst({
      where: { idMascota, deletedAt: null },
      orderBy: { fechaAdministracion: 'desc' },
      select: { fechaAdministracion: true }
    }),

    // E. Timeline (SOLO LOS ÚLTIMOS 20) - Paginación inicial
    historiaRaw ? prisma.lineaTiempo.findMany({
      where: { idHistoriaClinica: historiaRaw?.idHistoriaClinica, deletedAt: null },
      orderBy: { fechaCreacion: 'desc' }, // Ojo: Descendente para ver lo nuevo primero
      take: 50 
    }) : [],

    // F. Vacunas Recientes (SOLO LAS ÚLTIMAS 10)
    prisma.registroVacunacion.findMany({
      where: { idMascota, deletedAt: null },
      orderBy: { fechaAdministracion: 'desc' },
      take: 10
    }),

    // G. Veterinarios (Para los selectores)
    prisma.empleado.findMany({
      where: { deletedAt: null },
      select: {
        idEmpleado: true,
        usuario: { select: { nombre: true, apellido: true } },
      },
    })
  ]);

  // --- 3. PREPARACIÓN DE DATOS (Mapeo rápido) ---

  // Datos para IA
  const datosClinicosIA = historiaRaw ? {
    diagnostico: historiaRaw.enfermedadPrevia || "Control de Salud",
    tratamiento: historiaRaw.tratamientosRecientes.length > 0 
      ? historiaRaw.tratamientosRecientes.map(t => t.descripcion).join(", ") 
      : "Sin tratamiento",
    notas: `Comportamiento: ${historiaRaw.comportamiento}`
  } : null;

  // Timeline (Adaptamos al formato que pide tu componente)
  const consultasParaCliente = consultasRecientes.map((r) => ({
    id: r.id,
    fecha: r.fechaCreacion.toISOString(),
    titulo: r.titulo,
    ubicacion: r.ubicacion,
    descripcion: r.descripcion,
    detalles: r.detalles,
  })).reverse(); // Revertimos para que el timeline los muestre cronológicamente si es necesario

  const vacunasParaCliente = vacunasRecientes.map((r) => ({
    idRegistroVacuna: r.idRegistroVacuna,
    nombreVacuna: r.nombreVacuna,
    fechaAdministracion: r.fechaAdministracion.toISOString(),
    fechaProxima: r.fechaProxima?.toISOString() ?? "",
    lote: r.lote,
  })).reverse();

  // Helpers para props
  const relatedTimeline: RelatedTimeline = historiaRaw
    ? { historia: [{ idHistoriaClinica: historiaRaw.idHistoriaClinica }] }
    : { historia: [] };

  const relatedVacunacion: RelatedVacunacion = {
    mascotas: [{ idMascota, nombre: mascota.nombre }],
    veterinarios: veterinarios.map((e) => ({
      idEmpleado: e.idEmpleado,
      nombre: e.usuario.nombre,
      apellido: e.usuario.apellido,
    })),
  };

  // Mapeo de Historia Clínica Completa (Prop gigante)
  const historiaProp = historiaRaw ? {
    ...historiaRaw, // Spread operator para ahorrar líneas
    previasEnfermedades: historiaRaw.previasEnfermedades.map(e => ({
      ...e, fecha: e.fecha?.toISOString().slice(0, 10) ?? ""
    })),
    previasCirugias: historiaRaw.previasCirugias.map(c => ({
      ...c, fecha: c.fecha?.toISOString().slice(0, 10) ?? ""
    })),
    tratamientosRecientes: historiaRaw.tratamientosRecientes.map(t => ({
      ...t, 
      fechaInicio: t.fechaInicio?.toISOString().slice(0, 10) ?? "",
      fechaFin: t.fechaFin?.toISOString().slice(0, 10) ?? ""
    })),
  } : null;

  return (
    <div className="flex-1 p-4 flex flex-col gap-4 xl:flex-row">
      <div className="w-full xl:w-2/3">
        {/* --- HEADER --- */}
        <div className="flex flex-col lg:flex-row gap-4">
          <div className="bg-backgrounddefault py-6 px-4 rounded-md flex-1 flex gap-4">
            <div className="w-1/3">
              <Image
                src={mascota.urlfoto || "/noAvatar.png"}
                alt=""
                width={144}
                height={144}
                className="w-36 h-36 rounded-full object-cover"
              />
            </div>
            <div className="w-2/3 flex flex-col justify-between gap-4">
              <div>
                <h1 className="text-xl font-semibold"> {mascota.nombre} </h1>
                <p className="text-sm text-gray-500">
                  Propietario: {mascota.propietario.nombre} {mascota.propietario.apellido} ({mascota.propietario.dni})
                </p>
                {/* Botón IA */}
                {historiaRaw && datosClinicosIA && (
                   <div className="mt-2">
                     <AIReportModal 
                       mascotaNombre={mascota.nombre}
                       dueñoNombre={`${mascota.propietario.nombre} ${mascota.propietario.apellido}`}
                       dueñoEmail={mascota.propietario.correo}
                       datosClinicos={datosClinicosIA}
                     />
                   </div>
                )}
              </div>

              <div className="flex items-center justify-between gap-2 flex-wrap text-xs font-medium">
                <div className="w-full md:w-1/3 lg:w-full 2xl:w-1/3 flex items-center gap-2">
                  <Calendar size={16} />
                  <span>{formatDateDisplay(new Date(mascota.fechaNacimiento))}</span>
                </div>
                <div className="w-full md:w-1/3 lg:w-full 2xl:w-1/3 flex items-center gap-2">
                  <ScanBarcode size={16} />
                  <span>{mascota.numeroChip || "-"}</span>
                </div>
                <div className="w-full md:w-1/3 lg:w-full 2xl:w-1/3 flex items-center gap-2">
                  <Dog size={16} />
                  <span>{mascota.raza || "-"}</span>
                </div>
                <div className="w-full md:w-1/3 lg:w-full 2xl:w-1/3 flex items-center gap-2">
                  <PawPrint size={16} />
                  <span>{mascota.especie}</span>
                </div>
              </div>
            </div>
          </div>
          
          {/* --- STATS CARDS (Datos optimizados) --- */}
          <div className="flex-1 flex gap-4 justify-between flex-wrap">
            <div className="bg-white p-4 rounded-md flex gap-4 w-full md:w-[48%] xl:w-[45%] 2xl:w-[48%]">
              <Calendar size={24} className="text-gray-600" />
              <div>
                <h1 className="text-xl font-semibold">{totalConsultas}</h1>
                <span className="text-sm text-gray-500">Número de consultas</span>
              </div>
            </div>
            <div className="bg-white p-4 rounded-md flex gap-4 w-full md:w-[48%] xl:w-[45%] 2xl:w-[48%]">
              <Stethoscope size={24} className="text-gray-600" />
              <div>
                <h1 className="text-xl font-semibold">{formatDateDisplay(ultimaConsulta?.fechaCreacion)}</h1>
                <span className="text-sm text-gray-500">Última consulta</span>
              </div>
            </div>
            <div className="bg-white p-4 rounded-md flex gap-4 w-full md:w-[48%] xl:w-[45%] 2xl:w-[48%]">
              <CheckCircle size={24} className="text-gray-600" />
              <div>
                <h1 className="text-xl font-semibold">{formatDateDisplay(ultimaVacuna?.fechaAdministracion)}</h1>
                <span className="text-sm text-gray-500">Última vacunación</span>
              </div>
            </div>
          </div>
        </div>

        {/* --- TIMELINE (Solo últimos 20) --- */}
        <div className="mt-4 bg-white rounded-md p-4 h-[550px] overflow-y-auto">
          {historiaRaw ? (
            <TimelineSection
              consultas={consultasParaCliente}
              vacunaciones={vacunasParaCliente}
              historiaId={historiaRaw.idHistoriaClinica}
              mascotaId={mascota.idMascota}
              relatedTimeline={relatedTimeline}
              relatedVacunacion={relatedVacunacion}
            />
          ) : (
            <div className="p-6 text-center text-sm text-gray-600">
              <p>No hay historia clínica todavía.</p>
            </div>
          )}
        </div>
      </div>

      <HistoriaWrapper idMascota={mascota.idMascota} initialHistoria={historiaProp} />
    </div>
  );
}