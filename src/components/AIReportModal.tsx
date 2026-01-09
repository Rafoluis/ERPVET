"use client";

import { useState } from "react";
import { generarReporteIA } from "@/actions/ai.actions";
import { enviarReporteDueño } from "@/actions/email.actions";
import { showToast } from "@/lib/toast";

interface Props {
  mascotaNombre: string;
  dueñoNombre: string;
  dueñoEmail: string;
  datosClinicos: {
    diagnostico: string;
    tratamiento: string;
    notas: string;
  };
}

export default function AIReportModal({ mascotaNombre, dueñoNombre, dueñoEmail, datosClinicos }: Props) {
  const [isOpen, setIsOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [reporte, setReporte] = useState("");
  const [sending, setSending] = useState(false);

  // Generar con Groq
  const handleGenerate = async () => {
    setIsOpen(true);
    setLoading(true);
    setReporte(""); // Limpiar anterior

    const res = await generarReporteIA({
      mascota: mascotaNombre,
      dueño: dueñoNombre,
      diagnostico: datosClinicos.diagnostico || "Control de rutina",
      tratamiento: datosClinicos.tratamiento || "Ninguno",
      notas: datosClinicos.notas || "",
    });

    setLoading(false);

    if (res.success && res.text) {
      setReporte(res.text);
    } else {
      showToast("error", "Error: " + res.error);
      setIsOpen(false);
    }
  };

  // Enviar Email
  const handleSend = async () => {
    if (!reporte) return;
    setSending(true);
    
    const res = await enviarReporteDueño(dueñoEmail, mascotaNombre, reporte);
    
    setSending(false);
    
    if (res.success) {
      showToast("success", "¡Reporte enviado!");
      setIsOpen(false);
    } else {
      showToast("error", "Error al enviar");
    }
  };

  return (
    <>
      {/* 1. EL BOTÓN */}
      <button
        onClick={handleGenerate}
        type="button"
        className="mt-4 flex items-center gap-2 bg-indigo-600 text-white px-4 py-2 rounded-lg hover:bg-indigo-700 transition shadow-sm font-medium text-sm"
      >
        <span>✨</span> Crear Resumen IA
      </button>

      {/* 2. EL MODAL */}
      {isOpen && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4 backdrop-blur-sm">
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-lg p-6 flex flex-col gap-4 animate-in fade-in zoom-in duration-200">
            
            <div className="flex justify-between items-center border-b pb-3">
              <h3 className="text-lg font-bold text-gray-800 flex items-center gap-2">
                🤖 Asistente Veterinario (Groq)
              </h3>
              <button onClick={() => setIsOpen(false)} className="text-gray-400 hover:text-gray-600">✕</button>
            </div>

            {loading ? (
              <div className="py-8 text-center">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600 mx-auto mb-3"></div>
                <p className="text-gray-500 text-sm">Leyendo historia clínica...</p>
              </div>
            ) : (
              <div className="flex flex-col gap-2">
                <label className="text-xs text-gray-500 uppercase font-bold">Borrador del correo (Editable):</label>
                <textarea
                  value={reporte}
                  onChange={(e) => setReporte(e.target.value)}
                  className="w-full h-52 p-4 border border-gray-200 rounded-lg bg-gray-50 focus:ring-2 focus:ring-indigo-500 focus:bg-white transition text-sm leading-relaxed resize-none"
                  placeholder="Aquí aparecerá el texto mágico..."
                />
              </div>
            )}

            <div className="flex justify-end gap-3 pt-2 border-t mt-2">
              <button
                onClick={() => setIsOpen(false)}
                className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded-lg text-sm font-medium"
              >
                Cancelar
              </button>
              
              {!loading && (
                <button
                  onClick={handleSend}
                  disabled={sending}
                  className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 text-sm font-medium flex items-center gap-2 disabled:opacity-50"
                >
                  {sending ? "Enviando..." : "📧 Enviar al Dueño"}
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}