"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

export default function Home() {
  const router = useRouter();

  useEffect(() => {
    // Generate ID room acak 6 karakter dan arahkan user ke sana
    const randomRoomId = Math.random().toString(36).substring(2, 8);
    router.push(`/room/${randomRoomId}`);
  }, [router]);

  return (
    <div className="min-h-screen bg-zinc-950 text-white flex items-center justify-center">
      <p className="text-zinc-400 animate-pulse">Membuat ruang kolaborasi...</p>
    </div>
  );
}