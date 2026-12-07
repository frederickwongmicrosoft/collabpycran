import { NextResponse } from "next/server";

export async function POST(req: Request) {
  try {
    const { code } = await req.json();

    // Ambil versi Python yang tersedia di Piston API secara otomatis
    const runtimesRes = await fetch("https://emkc.org/api/v2/piston/runtimes");
    const runtimes = await runtimesRes.json();
    const pythonRuntime = runtimes.find((r: any) => r.language === "python");

    const response = await fetch("https://emkc.org/api/v2/piston/execute", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        language: "python",
        version: pythonRuntime ? pythonRuntime.version : "*",
        files: [{ content: code }],
      }),
    });

    const data = await response.json();
    return NextResponse.json(data);
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || "Execution failed" },
      { status: 500 }
    );
  }
}