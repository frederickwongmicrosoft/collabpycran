const { createServer } = require("http");
const { parse } = require("url");
const next = require("next");
const { Server } = require("socket.io");
const { spawn } = require("child_process");

const dev = process.env.NODE_ENV !== "production";
const app = next({ dev });
const handle = app.getRequestHandler();

const roomProcesses = {};

app.prepare().then(() => {
  const httpServer = createServer((req, res) => {
    const parsedUrl = parse(req.url, true);
    handle(req, res, parsedUrl);
  });

  const io = new Server(httpServer);

  io.on("connection", (socket) => {
    socket.on("join-room", (roomId) => {
      socket.join(roomId);
    });

    socket.on("run-code", ({ roomId, code }) => {
      if (roomProcesses[roomId]) {
        roomProcesses[roomId].kill();
      }

      io.to(roomId).emit("terminal-clear");

      const pythonProcess = spawn("python", ["-u", "-c", code]);
      roomProcesses[roomId] = pythonProcess;

      pythonProcess.stdout.on("data", (data) => {
        io.to(roomId).emit("terminal-output", data.toString());
      });

      pythonProcess.stderr.on("data", (data) => {
        io.to(roomId).emit("terminal-output", data.toString());
      });

      pythonProcess.on("close", (exitCode) => {
        io.to(roomId).emit(
          "terminal-output",
          `\n[Program selesai dengan kode: ${exitCode}]\n`
        );
        delete roomProcesses[roomId];
      });
    });

    socket.on("terminal-input", ({ roomId, input }) => {
      const proc = roomProcesses[roomId];
      if (proc && proc.stdin.writable) {
        proc.stdin.write(input + "\n");
        io.to(roomId).emit("terminal-output", input + "\n");
      }
    });

    socket.on("stop-code", (roomId) => {
      if (roomProcesses[roomId]) {
        roomProcesses[roomId].kill();
        delete roomProcesses[roomId];
        io.to(roomId).emit("terminal-output", "\n[Eksekusi dihentikan]\n");
      }
    });
  });

  const PORT = process.env.PORT || 3000;
  httpServer.listen(PORT, () => {
    console.log(`> Server siap di http://localhost:${PORT}`);
  });
});