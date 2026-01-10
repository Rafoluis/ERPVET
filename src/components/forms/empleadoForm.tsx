"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import InputField from "../inputField";
import { empleadoSchema, EmpleadoSchema } from "@/lib/formSchema";
import { startTransition, useActionState, useEffect } from "react";
import { showToast } from "@/lib/toast";
import { useRouter } from "next/navigation";
import { createEmpleado, updateEmpleado } from "@/actions/empleado.actions";

interface EmpleadoFormProps {
  type: "create" | "update";
  data?: any; // Cambiado a 'any' para manejar la estructura anidada de Prisma sin errores de TS
  setOpen: (open: boolean) => void;
  onSuccess?: (empleado: any) => void;
  relatedData?: any;
}

const EmpleadoForm = ({ type, data, setOpen, onSuccess, relatedData }: EmpleadoFormProps) => {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<EmpleadoSchema>({
    resolver: zodResolver(empleadoSchema),
    // No pasamos defaultValues aquí porque usamos defaultValue en los inputs para manejar la anidación
  });

  const [state, formAction] = useActionState(
    type === "create" ? createEmpleado : updateEmpleado,
    { success: false, error: null }
  );

  const router = useRouter();

  // 👇 HELPER CLAVE: Busca el valor plano o anidado en 'usuario'
  const getVal = (field: string) => {
    if (!data) return "";
    // 1. Si existe dentro de 'usuario' (ej: data.usuario.nombre)
    if (data.usuario && data.usuario[field]) return data.usuario[field];
    // 2. Si existe en el nivel superior (ej: data.especialidad o data.nombre plano)
    if (data[field]) return data[field];
    return "";
  };

  const onSubmit = handleSubmit((formData) => {
    startTransition(async () => {
      try {
        // Incluimos idUsuario oculto si existe, para asegurar el update
        const payloadToSend = {
             ...formData,
             idUsuario: data?.idUsuario || data?.usuario?.idUsuario
        };

        const result = (await formAction(payloadToSend)) as any;
        
        // ... (Tu lógica original de manejo de respuesta se mantiene igual) ...
        let payload: any = null;

        if (result && result.created) {
          payload = result.created;
        } else if (result && (result.idEmpleado || result.id)) {
          payload = result;
        }

        if (!payload) {
          try {
            const stored = sessionStorage.getItem("lastCreatedEmpleado");
            if (stored) payload = JSON.parse(stored);
          } catch (e) {
            console.warn("No se pudo leer lastCreatedEmpleado:", e);
          }
        }

        if (payload && (payload.idEmpleado || payload.id || payload.empleado?.idEmpleado)) {
          const normalized = {
            idEmpleado: payload.idEmpleado ?? payload.id ?? payload.empleado?.idEmpleado,
            nombre: payload.nombre ?? `${payload.nombre ?? ""} ${payload.apellido ?? ""}`.trim(),
            apellido: payload.apellido ?? "",
            email: payload.email ?? "",
            telefono: payload.telefono ?? "",
            ...payload,
          };

          try {
            window.dispatchEvent(new CustomEvent("empleadoCreated", { detail: normalized }));
          } catch (e) { console.warn(e); }

          try {
            sessionStorage.setItem("lastCreatedEmpleado", JSON.stringify(normalized));
          } catch (e) { console.warn(e); }

          if (onSuccess) onSuccess(normalized);
        } else {
          if (onSuccess) onSuccess(formData);
        }
      } catch (err) {
        console.error("Error en formAction empleado:", err);
      }
    });
  });

  useEffect(() => {
    if (state.success) {
      showToast("success", `El empleado fue ${type === "create" ? "creado" : "actualizado"}`);
      router.refresh();
      setOpen(false);
    } else if (state.error) {
      showToast("error", state.error || "Algo salió mal");
    }
  }, [state, router, setOpen, type]);

  return (
    <form
      className="flex flex-col gap-6 p-4"
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit(e as any);
      }}
    >
      <h1 className="text-xl font-semibold">
        {type === "create" ? "Registrar Empleado" : "Actualizar Empleado"}
      </h1>

      {data && (
        <>
            <InputField
            label="ID Empleado"
            name="idEmpleado"
            defaultValue={String(data.idEmpleado)}
            register={register}
            error={errors.idEmpleado as any}
            hidden
            />
            {/* Input oculto para idUsuario (necesario para update) */}
            <input type="hidden" name="idUsuario" value={data.idUsuario || data.usuario?.idUsuario} />
        </>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <InputField
          label="DNI"
          name="dni"
          defaultValue={getVal("dni")} 
          register={register}
          error={errors.dni}
          type="number"
          fullWidth
        />

        <InputField
          label="Nombre"
          name="nombre"
          defaultValue={getVal("nombre")}
          register={register}
          error={errors.nombre}
          fullWidth
        />

        <InputField
          label="Apellido"
          name="apellido"
          defaultValue={getVal("apellido")}
          register={register}
          error={errors.apellido}
          fullWidth
        />

        <div className="flex flex-col gap-2 w-full">
          <label className="text-sm font-medium">Sexo</label>
          <select
            {...register("sexo")}
            defaultValue={getVal("sexo")} // Usamos getVal aquí también
            className="border border-gray-300 p-2 rounded-md text-sm w-full focus:outline-none"
          >
            <option value="" disabled>Seleccione sexo</option>
            <option value="MASCULINO">Masculino</option>
            <option value="FEMENINO">Femenino</option>
          </select>
          {errors.sexo && <p className="text-xs text-red-500">{(errors.sexo as any)?.message}</p>}
        </div>

        <InputField
          label="Correo"
          name="email"
          defaultValue={getVal("email")}
          register={register}
          error={errors.email}
          type="email"
          fullWidth
        />

        <InputField
          label="Teléfono"
          name="telefono"
          defaultValue={getVal("telefono")}
          register={register}
          error={errors.telefono as any}
          fullWidth
        />

        <InputField
          label="Dirección"
          name="direccion"
          defaultValue={getVal("direccion")}
          register={register}
          error={errors.direccion as any}
          fullWidth
        />

        <InputField
          label="Especialidad"
          name="especialidad"
          defaultValue={getVal("especialidad")}
          register={register}
          error={errors.especialidad as any}
          fullWidth
        />

        <InputField
          label={type === "create" ? "Contraseña" : "Contraseña (opcional)"}
          name="password"
          defaultValue={""} // Contraseña siempre vacía por seguridad
          register={register}
          error={errors.password as any}
          type="password"
          fullWidth
        />
      </div>

      <button type="submit" className="bg-backbuttondefault hover:bg-backhoverbutton text-white py-2 rounded-md">
        {type === "create" ? "Crear" : "Actualizar"}
      </button>
    </form>
  );
};

export default EmpleadoForm;