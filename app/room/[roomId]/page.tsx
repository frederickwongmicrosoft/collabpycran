import { Suspense } from "react";
import CodeEditor from "@/components/CodeEditor";

async function RoomContent({ params }: { params: Promise<{ roomId: string }> }) {
  const resolvedParams = await params;
  const roomId = resolvedParams.roomId;

  return <CodeEditor roomId={roomId} />;
}

export default async function RoomPage({
  params,
}: {
  params: Promise<{ roomId: string }>;
}) {
  return (
    <main className="min-h-screen bg-zinc-950 text-white p-4 md:p-8">
      <Suspense fallback={<div className="text-zinc-400 animate-pulse">Memuat room kolaborasi...</div>}>
        <RoomContent params={params} />
      </Suspense>
    </main>
  );
}