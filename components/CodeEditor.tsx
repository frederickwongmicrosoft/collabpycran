"use client";

import { useEffect, useRef, useState } from "react";
import Editor, { OnMount } from "@monaco-editor/react";
import { io, Socket } from "socket.io-client";
import { supabase } from "../lib/supabase";
import { Play, Square, Share2, Check, Terminal, Download, Users } from "lucide-react";

export default function CodeEditor({ roomId }: { roomId: string }) {
  const editorRef = useRef<any>(null);
  const socketRef = useRef<Socket | null>(null);
  const terminalEndRef = useRef<HTMLDivElement | null>(null);
  const isRemoteChange = useRef(false);

  const [terminalText, setTerminalText] = useState(
    "Ready to run Python code...\n"
  );
  const [currentInput, setCurrentInput] = useState("");
  const [copied, setCopied] = useState(false);
  const [onlineUsers, setOnlineUsers] = useState(1);

  useEffect(() => {
    terminalEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [terminalText]);

  useEffect(() => {
    const socket = io();
    socketRef.current = socket;

    socket.emit("join-room", roomId);

    socket.on("terminal-clear", () => {
      setTerminalText("");
    });

    socket.on("terminal-output", (data: string) => {
      setTerminalText((prev) => prev + data);
    });

    return () => {
      socket.disconnect();
    };
  }, [roomId]);

  const handleEditorDidMount: OnMount = (editor) => {
    editorRef.current = editor;

    const userId = Math.random().toString(36).substring(2, 8);
    const channel = supabase.channel(`room-${roomId}`, {
      config: {
        broadcast: { self: false },
        presence: { key: userId },
      },
    });

    channel
      .on("broadcast", { event: "code-update" }, (payload: any) => {
        if (payload?.payload?.code !== undefined && editorRef.current) {
          const incomingCode = payload.payload.code;
          const currentCode = editorRef.current.getValue();

          if (incomingCode !== currentCode) {
            isRemoteChange.current = true;
            const position = editorRef.current.getPosition();
            editorRef.current.setValue(incomingCode);
            if (position) {
              editorRef.current.setPosition(position);
            }
            isRemoteChange.current = false;
          }
        }
      })
      .on("presence", { event: "sync" }, () => {
        const state = channel.presenceState();
        const count = Object.keys(state).length;
        setOnlineUsers(count > 0 ? count : 1);
      })
      .subscribe(async (status) => {
        if (status === "SUBSCRIBED") {
          await channel.track({ online_at: new Date().toISOString() });
        }
      });

    editor.onDidChangeModelContent(() => {
      if (isRemoteChange.current) return;
      const code = editor.getValue();
      channel.send({
        type: "broadcast",
        event: "code-update",
        payload: { code },
      });
    });
  };

  const handleRunCode = () => {
    if (!editorRef.current || !socketRef.current) return;
    const code = editorRef.current.getValue();
    socketRef.current.emit("run-code", { roomId, code });
  };

  const handleStopCode = () => {
    if (!socketRef.current) return;
    socketRef.current.emit("stop-code", roomId);
  };

  const handleTerminalKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      e.preventDefault();
      if (!socketRef.current) return;
      socketRef.current.emit("terminal-input", {
        roomId,
        input: currentInput,
      });
      setCurrentInput("");
    }
  };

  const handleCopyLink = () => {
    navigator.clipboard.writeText(window.location.href);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownloadCode = () => {
    if (!editorRef.current) return;
    const code = editorRef.current.getValue();
    const blob = new Blob([code], { type: "text/x-python" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `collabpycran-${roomId}.py`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="flex flex-col gap-4 w-full max-w-6xl mx-auto">
      {/* Top Navbar */}
      <div className="flex flex-wrap justify-between items-center gap-3 bg-zinc-900 p-4 rounded-xl border border-zinc-800 shadow-lg">
        <div className="flex items-center gap-3">
          <h1 className="text-xl font-bold tracking-tight text-white">
            CollabPyCran
          </h1>
          <span className="px-2.5 py-1 text-xs font-mono bg-zinc-800 text-zinc-300 rounded-md border border-zinc-700">
            Room: {roomId}
          </span>
          <span className="flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium bg-emerald-950/60 text-emerald-400 rounded-md border border-emerald-800/50">
            <Users className="w-3.5 h-3.5" />
            <span>{onlineUsers} Online</span>
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={handleDownloadCode}
            className="flex items-center gap-2 px-3 py-2 bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-sm font-medium rounded-lg border border-zinc-700 transition cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>Download .py</span>
          </button>

          <button
            onClick={handleCopyLink}
            className="flex items-center gap-2 px-3 py-2 bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-sm font-medium rounded-lg border border-zinc-700 transition cursor-pointer"
          >
            {copied ? (
              <>
                <Check className="w-4 h-4 text-green-400" />
                <span>Link Copied!</span>
              </>
            ) : (
              <>
                <Share2 className="w-4 h-4" />
                <span>Share Link</span>
              </>
            )}
          </button>

          <button
            onClick={handleStopCode}
            className="flex items-center gap-1.5 px-3 py-2 bg-red-600/20 hover:bg-red-600/30 text-red-400 border border-red-600/40 text-sm font-semibold rounded-lg transition cursor-pointer"
          >
            <Square className="w-4 h-4 fill-current" />
            <span>Stop</span>
          </button>

          <button
            onClick={handleRunCode}
            className="flex items-center gap-1.5 px-4 py-2 bg-green-600 hover:bg-green-500 text-white text-sm font-semibold rounded-lg shadow transition cursor-pointer"
          >
            <Play className="w-4 h-4 fill-current" />
            <span>Run</span>
          </button>
        </div>
      </div>

      {/* Main Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 h-[72vh]">
        {/* Editor */}
        <div className="border border-zinc-800 rounded-xl overflow-hidden shadow-2xl flex flex-col bg-[#1e1e1e]">
          <div className="bg-zinc-900 px-4 py-2 border-b border-zinc-800 text-xs text-zinc-400 font-mono">
            main.py
          </div>
          <div className="flex-1">
            <Editor
              height="100%"
              defaultLanguage="python"
              defaultValue={`# Build Together With CollabPyCran\n# Python Compiler ( Interpreter )\nprint("Hello Crodex, Welcome to CollabPyCran!")`}
              theme="vs-dark"
              onMount={handleEditorDidMount}
              options={{
                minimap: { enabled: false },
                fontSize: 15,
                padding: { top: 12 },
              }}
            />
          </div>
        </div>

        {/* Output Terminal */}
        <div className="bg-black border border-zinc-800 rounded-xl flex flex-col overflow-hidden shadow-2xl">
          <div className="bg-zinc-900 px-4 py-2 border-b border-zinc-800 flex items-center gap-2 text-xs text-zinc-400 font-mono">
            <Terminal className="w-3.5 h-3.5 text-green-400" />
            <span>OUTPUT</span>
          </div>

          <div className="flex-1 p-4 font-mono text-sm text-green-400 overflow-y-auto whitespace-pre-wrap">
            {terminalText}
            <div className="flex items-center mt-1">
              <span className="text-zinc-500 mr-2">&gt;</span>
              <input
                type="text"
                value={currentInput}
                onChange={(e) => setCurrentInput(e.target.value)}
                onKeyDown={handleTerminalKeyDown}
                placeholder="Type input here and press Enter..."
                className="bg-transparent text-white focus:outline-none flex-1 font-mono text-sm"
              />
            </div>
            <div ref={terminalEndRef} />
          </div>
        </div>
      </div>
    </div>
  );
}