import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { sendEmail } from "@/lib/mailer";

// Esto fuerza a que la ruta sea dinámica y no se cachee
export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const today = new Date();
    const day = today.getDate();
    const month = today.getMonth() + 1; 

    // SQL Crudo (Raw) corregido según tu schema
    // NOTA: Usamos p."correo" porque ese es el nombre real en tu BD
    const birthdayPets = await prisma.$queryRaw`
      SELECT m."nombre" as mascota, p."nombre" as dueno, p."correo" as email 
      FROM "Mascota" m
      JOIN "Propietario" p ON m."idPropietario" = p."idPropietario"
      WHERE EXTRACT(MONTH FROM m."fechaNacimiento") = ${month}
      AND EXTRACT(DAY FROM m."fechaNacimiento") = ${day}
      AND p."correo" IS NOT NULL
      AND m."deletedAt" IS NULL
    ` as any[];

    if (birthdayPets.length === 0) {
      return NextResponse.json({ message: "Hoy no hay cumpleaños." });
    }

    let sentCount = 0;

    for (const record of birthdayPets) {
      // Validamos que el email tenga formato correcto básico
      if (record.email && record.email.includes('@')) {
        await sendEmail(
          record.email,
          `🎂 ¡Feliz Cumpleaños ${record.mascota}!`,
          `
            <div style="font-family: Arial, sans-serif; color: #333;">
              <h1>¡Hola ${record.dueno}!</h1>
              <p>En la veterinaria sabemos que hoy es un día especial.</p>
              <p>Queremos desearle un muy feliz cumpleaños a <strong>${record.mascota}</strong>.</p>
              <p>¡Pasa por la clínica esta semana para recibir un pequeño regalo!</p>
              <br/>
              <p>Con cariño,<br/>Tu equipo veterinario.</p>
            </div>
          `
        );
        sentCount++;
      }
    }

    return NextResponse.json({ success: true, emailsSent: sentCount });

  } catch (error) {
    console.error("Error en cumpleaños:", error);
    return NextResponse.json({ error: "Error procesando cumpleaños" }, { status: 500 });
  }
}