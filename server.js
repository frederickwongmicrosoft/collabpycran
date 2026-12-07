const { createServer } = require("http");
const { parse } = require("url");
const next = require("next");
const { Server } = require("socket.io");
const { spawn } = require("child_process");

const dev = process.env.NODE_ENV !== "production";
const app = next({ dev });
const handle = app.getRequestHandler();

const activeProcesses = {};
const activeTimers = {}; // Menyimpan timer timeout per room

app.prepare().then(() => {
  const server = createServer((req, res) => {
    const parsedUrl = parse(req.url, true);
    handle(req, res, parsedUrl);
  });

  const io = new Server(server);

  io.on("connection", (socket) => {
    console.log("A user connected:", socket.id);

    socket.on("join-room", (roomId) => {
      socket.join(roomId);
      console.log(`User ${socket.id} joined room: ${roomId}`);
    });

    socket.on("run-code", ({ roomId, code }) => {
      // Hentikan proses lama jika masih berjalan
      if (activeProcesses[roomId]) {
        activeProcesses[roomId].kill();
        delete activeProcesses[roomId];
      }
      // Hentikan timer lama jika ada
      if (activeTimers[roomId]) {
        clearTimeout(activeTimers[roomId]);
        delete activeTimers[roomId];
      }

      io.to(roomId).emit("terminal-clear");
      io.to(roomId).emit("terminal-output", "Running Python code...\n\n");

      try {
        const pythonProcess = spawn("python", ["-c", code]);
        activeProcesses[roomId] = pythonProcess;

        // FITUR TIMEOUT 10 DETIK
        activeTimers[roomId] = setTimeout(() => {
          if (activeProcesses[roomId]) {
            activeProcesses[roomId].kill();
            delete activeProcesses[roomId];
            delete activeTimers[roomId];
            io.to(roomId).emit(
              "terminal-output",
              "\n[Error: Execution stopped. Program exceeded the 10-second time limit (Infinite Loop?)]\n"
            );
          }
        }, 10000); // 10000 milidetik = 10 detik

        pythonProcess.stdout.on("data", (data) => {
          io.to(roomId).emit("terminal-output", data.toString());
        });

        pythonProcess.stderr.on("data", (data) => {
          io.to(roomId).emit("terminal-output", `Error: ${data.toString()}`);
        });

        pythonProcess.on("close", (code) => {
          // Bersihkan timer jika program selesai sebelum 10 detik
          if (activeTimers[roomId]) {
            clearTimeout(activeTimers[roomId]);
            delete activeTimers[roomId];
          }

          io.to(roomId).emit(
            "terminal-output",
            `\n[Process finished with exit code ${code}]\n`
          );
          delete activeProcesses[roomId];
        });
      } catch (err) {
        io.to(roomId).emit(
          "terminal-output",
          `\nFailed to start process: ${err.message}\n`
        );
      }
    });

    socket.on("stop-code", (roomId) => {
      if (activeProcesses[roomId]) {
        activeProcesses[roomId].kill();
        delete activeProcesses[roomId];
      }
      if (activeTimers[roomId]) {
        clearTimeout(activeTimers[roomId]);
        delete activeTimers[roomId];
      }
      io.to(roomId).emit("terminal-output", "\n[Process stopped by user]\n");
    });

    socket.on("terminal-input", ({ roomId, input }) => {
      const pythonProcess = activeProcesses[roomId];
      if (pythonProcess && pythonProcess.stdin) {
        io.to(roomId).emit("terminal-output", `${input}\n`);
        pythonProcess.stdin.write(input + "\n");
      }
    });

    socket.on("disconnect", () => {
      console.log("User disconnected:", socket.id);
    });
  });

  const PORT = process.env.PORT || 3000;
  server.listen(PORT, (err) => {
    if (err) throw err;
    let localUrl = `http://localhost:${PORT}`;
    console.log(`> Ready on ${localUrl}`);
  });
});