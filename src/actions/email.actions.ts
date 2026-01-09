"use server";

import { sendEmail } from "@/lib/mailer";

export const enviarReporteDueño = async (emailDestino: string, mascota: string, contenidoHTML: string) => {
  try {
    if (!emailDestino || !emailDestino.includes("@")) {
      return { success: false, error: "Email inválido o no existe." };
    }

    // Convertimos los saltos de línea en <br> para que se vea bien en el correo
    const htmlFormateado = contenidoHTML.replace(/\n/g, '<br>');

    await sendEmail(
      emailDestino,
      `Resumen de la visita de ${mascota} 🐾`, // Asunto del correo
      `<div style="font-family: Arial, sans-serif; color: #333; line-height: 1.6;">
         ${htmlFormateado}
       </div>`
    );

    return { success: true };
  } catch (error) {
    console.error("Error enviando reporte:", error);
    return { success: false, error: "Falló el envío del correo." };
  }
};