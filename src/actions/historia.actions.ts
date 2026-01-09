"use server"

import { HistoriaSchema } from "@/lib/formSchema";
import prisma from "@/lib/prisma";
import { revalidatePath } from "next/cache";

type CurrentState = { success: boolean; error: string | null };

// 👇 SOLUCIÓN: Fijar al mediodía UTC
// Esto garantiza que la fecha elegida sea la fecha guardada, sin saltos de día.
const setNoonUTC = (dateInput: Date) => {
  const date = new Date(dateInput);
  date.setUTCHours(12, 0, 0, 0);
  return date;
};

export const createHistoriaClinica = async (
  currentState: CurrentState,
  data: HistoriaSchema
): Promise<CurrentState & { idHistoriaClinica?: number }> => {
  try {
    // Aplicamos el fix del mediodía
    const fechaSafe = data.fechaCreacion
      ? setNoonUTC(data.fechaCreacion)
      : undefined;
    
    const nueva = await prisma.historiaClinica.create({
      data: {
        idMascota: data.idMascota,
        tamaño: data.tamaño,
        color: data.color,
        señalesParticulares: data.señalesParticulares,
        finZootecnico: data.finZootecnico,
        origenProcedencia: data.origenProcedencia,
        enfermedadPrevia: data.enfermedadPrevia,
        alimentacion: data.alimentacion,
        habitad: data.habitad,
        viajesRecientes: data.viajesRecientes,
        convivencia: data.convivencia,
        comportamiento: data.comportamiento,
        partos: data.partos,
        viveConAnimales: data.viveConAnimales,
        // 👇 IMPORTANTE: Agregué esto. Antes calculabas la fecha pero no la guardabas.
        // Si viene fecha en el formulario, usamos la 'Safe', si no, Prisma usará default(now)
        fechaCreacion: fechaSafe, 
      },
    });
    revalidatePath('/mascotas/[id]'); 
    return { success: true, error: null , idHistoriaClinica: nueva.idHistoriaClinica,};
  } catch (err) {
    if (err instanceof Error) {
      console.error(err.stack);
    } else {
      console.error("Error desconocido al crear historia clínica:", err);
    }
    return { success: false, error: "Error al crear historia clínica" };
  }
};

export const updateHistoriaClinica = async (
  currentState: CurrentState,
  data: HistoriaSchema
): Promise<CurrentState> => {
  try {
    const updateData: any = {
        tamaño: data.tamaño,
        color: data.color,
        señalesParticulares: data.señalesParticulares,
        finZootecnico: data.finZootecnico,
        origenProcedencia: data.origenProcedencia,
        enfermedadPrevia: data.enfermedadPrevia,
        alimentacion: data.alimentacion,
        habitad: data.habitad,
        viajesRecientes: data.viajesRecientes,
        convivencia: data.convivencia,
        comportamiento: data.comportamiento,
        partos: data.partos,
        viveConAnimales: data.viveConAnimales
    };

    if (data.fechaCreacion) {
      // 👇 Aplicamos el fix también al actualizar
      updateData.fechaCreacion = setNoonUTC(data.fechaCreacion);
    }

    await prisma.historiaClinica.update({
      where: { idHistoriaClinica: data.idHistoriaClinica! },
      data: updateData,
    });

    return { success: true, error: null };
  } catch (err) {
    if (err instanceof Error) {
      console.error(err.stack);
    } else {
      console.error("Error desconocido al actualizar historia clínica:", err);
    }
    return { success: false, error: "Error al actualizar historia clínica" };
  }
};