import dotenv from "dotenv";
dotenv.config();

import express, { Request, Response } from "express";
import cors from "cors";
import { createServer } from "http";
import { Server as SocketIOServer } from "socket.io";
import { AppDataSource } from "./data-source";
import { ErrorHandler } from "./middlewares/error.middleware";

import doubtRouter from "./routes/doubt.routes";
import { DoubtSocketHandler } from "./sockets/doubt.socket";

const app = express();
const server = createServer(app);

const io = new SocketIOServer(server, { 
  cors: {
    origin: process.env.CLIENT_URL || "*",
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE"],
    credentials: true,
  }
});

app.use(express.json());
app.use(
  cors({
    origin: process.env.CLIENT_URL || "*", 
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE"],
    credentials: true, 
  })
);

AppDataSource.initialize()
  .then(() => {
    console.log("DB connected successfully");
    
    DoubtSocketHandler.initialize(io); 
    console.log("Socket handlers initialized");
  })
  .catch((err) => {
    console.log("Error connecting to DB: ", err);
  });


const port = process.env.PORT || 5000;

app.get("/ping",  (req, res) => {
    res.json({
        success: true,
        message: "pong"
    });
})

app.use("/api/v1/doubts", doubtRouter);
app.use(ErrorHandler);

server.listen(port, () => {
    console.log(`Server is running on port ${port}`);
});