"use server"

import { MascotaSchema } from "@/lib/formSchema";
import prisma from "@/lib/prisma";

type CurrentState = { success: boolean; error: string | null };

// 👇 LA SOLUCIÓN: Fijar al mediodía UTC
// Reemplazamos la función vieja 'formatFechaNacimiento' por esta.
const setNoonUTC = (dateInput: Date) => {
    const date = new Date(dateInput);
    // Fijamos: 12 horas, 0 minutos, 0 segundos (UTC)
    date.setUTCHours(12, 0, 0, 0);
    return date;
};

export const createMascota = async (
    currentState: CurrentState,
    data: MascotaSchema
) => {
    try {
        // Aplicamos el fix a la fecha de nacimiento
        const fechaNacimientoSafe = data.fechaNacimiento
            ? setNoonUTC(data.fechaNacimiento)
            : new Date(); // Fallback por si viniera vacía (aunque el schema lo suele impedir)

        await prisma.mascota.create({
            data: {
                nombre: data.nombre,
                especie: data.especie,
                raza: data.raza,
                sexo: data.sexo,
                fechaNacimiento: fechaNacimientoSafe, // Usamos la fecha segura
                peso: data.peso ?? undefined,
                numeroChip: data.numeroChip ?? undefined,
                esterilizado: data.esterilizado ?? false,
                alergias: data.alergias ?? undefined,
                notasComportamiento: data.notasComportamiento ?? undefined,
                // propietario - data.idPropietario
                idPropietario: data.idPropietario,
                urlfoto: data.img ?? undefined,
            },
        });
        return { success: true, error: null };
    } catch (err) {
        if (err instanceof Error) {
            console.error(err.stack);
        } else {
            console.error("Se produjo un error desconocido:", err);
        }
        return { success: false, error: "Error al crear un paciente" };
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
                // Aplicamos el fix también al actualizar
                fechaNacimiento: data.fechaNacimiento
                    ? setNoonUTC(data.fechaNacimiento)
                    : undefined,
                peso: data.peso ?? undefined,
                numeroChip: data.numeroChip ?? undefined,
                esterilizado: data.esterilizado ?? false,
                alergias: data.alergias ?? undefined,
                notasComportamiento: data.notasComportamiento ?? undefined,
                urlfoto: data.img ?? undefined,
            },
        });
        return { success: true, error: null };
    } catch (err) {
        if (err instanceof Error) {
            console.error(err.stack);
        } else {
            console.error("Se produjo un error desconocido:", err);
        }
        return { success: false, error: "Error al actualizar un paciente" };
    }
};

export const deleteMascota = async (
    currentState: CurrentState,
    data: FormData
) => {
    const id = data.get("id") as string;
    const mascotaId = parseInt(id, 10);
    if (isNaN(mascotaId)) {
        throw new Error("ID de mascota inválido");
    }
    try {
        await prisma.mascota.update({
            where: { idMascota: mascotaId },
            data: { deletedAt: new Date() },
        });
        return { success: true, error: null };
    } catch (err) {
        console.error("Error eliminando mascota:", err);
        return { success: false, error: "Error al eliminar la mascota" };
    }
};