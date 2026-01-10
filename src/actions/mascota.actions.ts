"use server";

import { MascotaSchema } from "@/lib/formSchema";
import prisma from "@/lib/prisma";
import { revalidatePath } from "next/cache";

type CurrentState = { success: boolean; error: string | null };

const setNoonUTC = (dateInput: Date) => {
  const date = new Date(dateInput);
  date.setUTCHours(12, 0, 0, 0);
  return date;
};

export const createMascota = async (
  currentState: CurrentState,
  data: MascotaSchema
) => {
  try {
    const fechaNacimientoSafe = data.fechaNacimiento
      ? setNoonUTC(data.fechaNacimiento)
      : new Date();

    const newMascota = await prisma.mascota.create({
      data: {
        nombre: data.nombre,
        especie: data.especie,
        raza: data.raza,
        sexo: data.sexo,
        fechaNacimiento: fechaNacimientoSafe,
        peso: data.peso ?? undefined,
        
        // Convertimos string vacío "" a undefined (null en DB)
        numeroChip: data.numeroChip ? data.numeroChip : undefined,
        
        esterilizado: data.esterilizado ?? false,
        alergias: data.alergias ?? undefined,
        notasComportamiento: data.notasComportamiento ?? undefined,
        idPropietario: data.idPropietario,
        urlfoto: data.img || undefined, 
      },
    });

    revalidatePath("/list/mascotas");
    revalidatePath(`/list/owner/${data.idPropietario}`);

    return { success: true, error: null };
  } catch (err: any) { // 👈 Aquí agregamos : any
    console.error("❌ ERROR CREATE MASCOTA:", err);

    if (err.code === 'P2002' && err.meta?.target?.includes('numeroChip')) {
      return { success: false, error: "Ese número de Chip ya está registrado en otra mascota." };
    }

    return { success: false, error: "Error al crear la mascota. Intenta nuevamente." };
  }
};

export const updateMascota = async (
  currentState: CurrentState,
  data: MascotaSchema
) => {
  try {
    await prisma.mascota.update({
      where: { idMascota: data.idMascota! },
      data: {
        nombre: data.nombre,
        especie: data.especie,
        raza: data.raza,
        sexo: data.sexo,
        fechaNacimiento: data.fechaNacimiento
          ? setNoonUTC(data.fechaNacimiento)
          : undefined,
        peso: data.peso ?? undefined,
        numeroChip: data.numeroChip ? data.numeroChip : undefined,
        esterilizado: data.esterilizado ?? false,
        alergias: data.alergias ?? undefined,
        notasComportamiento: data.notasComportamiento ?? undefined,
        urlfoto: data.img || undefined,
      },
    });

    revalidatePath(`/list/mascotas/${data.idMascota}`);
    revalidatePath("/list/mascotas");

    return { success: true, error: null };
  } catch (err: any) { // 👈 Aquí agregamos : any
    console.error("❌ ERROR UPDATE MASCOTA:", err);

    if (err.code === 'P2002' && err.meta?.target?.includes('numeroChip')) {
       return { success: false, error: "Ese número de Chip ya pertenece a otra mascota." };
    }

    return { success: false, error: "Error al actualizar la mascota" };
  }
};

export const deleteMascota = async (
  currentState: CurrentState,
  data: FormData
) => {
  const id = data.get("id") as string;
  const mascotaId = parseInt(id, 10);

  if (isNaN(mascotaId)) {
    return { success: false, error: "ID inválido" };
  }

  try {
    await prisma.mascota.update({
      where: { idMascota: mascotaId },
      data: { deletedAt: new Date() },
    });

    revalidatePath("/list/mascotas");
    return { success: true, error: null };
  } catch (err: any) { // 👈 Aquí agregamos : any (Este era el que faltaba)
    console.error("Error eliminando mascota:", err);
    return { success: false, error: "Error al eliminar la mascota" };
  }
};