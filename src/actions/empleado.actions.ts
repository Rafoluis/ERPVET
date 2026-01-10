"use server";

import prisma from "@/lib/prisma";
import { EmpleadoSchema } from "@/lib/formSchema";
import { revalidatePath } from "next/cache";
import { hash } from "bcrypt";

type CurrentState = { success: boolean; error: string | null };
type CreateResult = CurrentState & { created?: any };

export const createEmpleado = async (
  currentState: CurrentState,
  data: EmpleadoSchema
): Promise<CreateResult> => {
  try {
    console.time("createEmpleado");
    
    // 1. Hashear la contraseña (seguridad obligatoria)
    // Usamos data.password, y si por alguna razón viene vacío, usamos el dni como fallback
    const passwordToHash = data.password || data.dni;
    const hashedPassword = await hash(passwordToHash, 10);

    const rolNombre = "VETERINARIO";

    // 2. Crear Usuario con Relación Anidada
    const usuario = await prisma.usuario.create({
      data: {
        nombre: data.nombre,
        apellido: data.apellido,
        dni: String(data.dni),
        sexo: data.sexo,
        email: data.email || undefined,
        telefono: data.telefono || undefined,
        direccion: data.direccion || undefined,
        password: hashedPassword, // Guardamos la versión encriptada
        
        // RELACION ROL
        roles: {
          create: {
            rol: {
              connectOrCreate: {
                where: { nombre: rolNombre as any },
                create: { nombre: rolNombre as any },
              },
            },
          },
        },
      },
      include: {
        roles: { include: { rol: true } },
      },
    });

    // 3. Crear Empleado vinculado
    const empleado = await prisma.empleado.create({
      data: {
        idUsuario: usuario.idUsuario,
        especialidad: data.especialidad,
        // ❌ ELIMINADO: fechaContratacion (no existe en tu esquema)
      },
    });

    console.timeEnd("createEmpleado");
    
    // 4. Actualizar la vista de la lista
    revalidatePath("/list/employees");
    
    return { success: true, error: null, created: { usuario, empleado } };

  } catch (err: any) {
    console.error("Error al crear empleado:", err);

    // 🔴 MANEJO DE DUPLICADOS (DNI / EMAIL)
    if (err.code === 'P2002') {
      if (err.meta?.target?.includes('dni')) {
        return { success: false, error: "Ya existe un empleado con ese DNI." };
      }
      if (err.meta?.target?.includes('email')) {
        return { success: false, error: "Ya existe un empleado con ese Email." };
      }
    }

    return { success: false, error: "Error al crear empleado" };
  }
};

export const updateEmpleado = async (
  currentState: CurrentState,
  data: EmpleadoSchema
): Promise<CreateResult> => {
  try {
    // Buscar el ID de usuario si no viene directo
    let idUsuario = data.idUsuario;
    if (!idUsuario && data.idEmpleado) {
      const existing = await prisma.empleado.findUnique({
        where: { idEmpleado: data.idEmpleado },
        select: { idUsuario: true },
      });
      idUsuario = existing?.idUsuario;
    }

    if (!idUsuario) {
      throw new Error("idUsuario no disponible para actualizar");
    }

    // Preparar datos de actualización
    const updateData: any = {
        nombre: data.nombre,
        apellido: data.apellido,
        dni: String(data.dni),
        sexo: data.sexo as any,
        email: data.email || undefined,
        telefono: data.telefono || undefined,
        direccion: data.direccion || undefined,
    };

    // Solo actualizamos password si el usuario escribió una nueva
    if (data.password && data.password.trim() !== "") {
        updateData.password = await hash(data.password, 10);
    }

    await prisma.usuario.update({
      where: { idUsuario },
      data: updateData,
    });

    const empleado = await prisma.empleado.update({
      where: { idEmpleado: data.idEmpleado! },
      data: {
        especialidad: data.especialidad,
      },
    });

    revalidatePath("/list/employees");
    return { success: true, error: null, created: { empleado } };

  } catch (err: any) {
    console.error("Error al actualizar empleado:", err);

    // 🔴 MANEJO DE DUPLICADOS EN UPDATE
    if (err.code === 'P2002') {
        if (err.meta?.target?.includes('dni')) {
          return { success: false, error: "El DNI ingresado ya pertenece a otro usuario." };
        }
        if (err.meta?.target?.includes('email')) {
          return { success: false, error: "El Email ingresado ya pertenece a otro usuario." };
        }
      }

    return { success: false, error: "Error al actualizar empleado" };
  }
};

export const deleteEmpleado = async (
  currentState: CurrentState,
  formData: FormData
): Promise<CurrentState> => {
  const id = formData.get("id") as string;
  const idEmp = parseInt(id, 10);
  
  if (isNaN(idEmp)) {
    return { success: false, error: "ID de empleado inválido" };
  }

  try {
    await prisma.empleado.update({
      where: { idEmpleado: idEmp },
      data: { deletedAt: new Date() },
    });

    revalidatePath("/list/employees");
    return { success: true, error: null };

  } catch (err) {
    console.error("Error al eliminar empleado:", err);
    return { success: false, error: "Error al eliminar empleado" };
  }
};