import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { sendEmail } from "@/lib/mailer";

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    // Calcular "Mañana"
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    
    // Rango: Desde las 00:00 hasta las 23:59 de mañana
    const startOfDay = new Date(tomorrow.setHours(0, 0, 0, 0));
    const endOfDay = new Date(tomorrow.setHours(23, 59, 59, 999));

    // CORREGIDO: Modelo exacto "registroVacunacion" y campo "fechaProxima"
    const vaccinesDue = await prisma.registroVacunacion.findMany({
      where: {
        fechaProxima: {
          gte: startOfDay,
          lte: endOfDay,
        },
        deletedAt: null // Ignoramos registros borrados
      },
      include: {
        mascota: {
          include: {
            propietario: true, // Para sacar el correo
          },
        },
      },
    });

    if (vaccinesDue.length === 0) {
      return NextResponse.json({ message: "No hay vacunas para recordar mañana." });
    }

    let emailsSent = 0;

    for (const vac of vaccinesDue) {
      // CORREGIDO: Usamos .correo
      const email = vac.mascota.propietario?.correo;
      const nombreDueño = vac.mascota.propietario?.nombre;
      const nombreMascota = vac.mascota.nombre;
      const nombreVacuna = vac.nombreVacuna;

      if (email && email.includes('@')) {
        await sendEmail(
          email,
          `📅 Recordatorio de Vacuna: ${nombreMascota}`,
          `
            <div style="font-family: Arial, sans-serif;">
              <h1>Hola ${nombreDueño},</h1>
              <p>Te recordamos que a <strong>${nombreMascota}</strong> le toca su refuerzo de la vacuna <strong>${nombreVacuna}</strong> mañana.</p>
              <p>Fecha programada: <strong>${new Date(vac.fechaProxima!).toLocaleDateString()}</strong></p>
              <p>Por favor, acércate a la veterinaria para mantener a tu mascota protegida.</p>
              <br/>
              <p>Atentamente,<br/>Tu Veterinaria de Confianza</p>
            </div>
          `
        );
        emailsSent++;
      }
    }

    return NextResponse.json({ 
      success: true, 
      processed: vaccinesDue.length, 
      emailsSent 
    });

  } catch (error) {
    console.error("Error en vacunas:", error);
    return NextResponse.json({ error: "Error procesando recordatorios" }, { status: 500 });
  }
}