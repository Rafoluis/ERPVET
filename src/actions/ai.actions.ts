"use server";

import OpenAI from "openai";

// 1. Configuración para GROQ
const groq = new OpenAI({
  apiKey: process.env.GROQ_API_KEY,
  baseURL: "https://api.groq.com/openai/v1", // 👈 ESTO ES CLAVE
});

interface DatosHistoria {
  mascota: string;
  dueño: string;
  diagnostico: string;
  tratamiento: string;
  notas: string;
}

export const generarReporteIA = async (datos: DatosHistoria) => {
  try {
    // 2. El Prompt (Instrucciones para la IA)
    const prompt = `
      Eres un asistente veterinario experto y muy empático.
      Escribe un correo electrónico para el dueño de una mascota resumiendo la consulta de hoy.
      
      DATOS TÉCNICOS:
      - Paciente: ${datos.mascota}
      - Dueño: ${datos.dueño}
      - Diagnóstico: ${datos.diagnostico}
      - Tratamiento: ${datos.tratamiento}
      - Notas: ${datos.notas}

      REGLAS DE REDACCIÓN:
      1. Usa un tono cálido, tranquilizador y claro.
      2. Traduce la jerga médica a lenguaje común (ej: "Gastroenteritis" -> "Inflamación de panza").
      3. Enfócate en los cuidados que debe tener en casa.
      4. Sé breve (máximo 150 palabras).
      5. No pongas "Asunto:", solo el cuerpo del mensaje.
      6. Saluda por el nombre y firma como "El equipo de Veterinaria".
    `;

    // 3. Llamada a Groq (Usamos Llama-3, que es buenísimo y rápido)
    const completion = await groq.chat.completions.create({
      model: "llama-3.3-70b-versatile", 
      messages: [{ role: "user", content: prompt }],
      temperature: 0.6, // Creatividad controlada
    });

    const reporte = completion.choices[0].message.content;
    return { success: true, text: reporte };

  } catch (error) {
    console.error("Error Groq:", error);
    return { success: false, error: "Error al conectar con la IA de Groq." };
  }
};