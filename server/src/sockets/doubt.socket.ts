import { Server as SocketIOServer, Socket } from 'socket.io';
import { getDoubtById, resolveDoubt } from '../services/doubt.service';
import { Doubt } from '../entities/doubt.entity';

interface TypingUser {
  username: string;
  doubtId: string;
}

export class DoubtSocketHandler {
  private static instance: DoubtSocketHandler;
  private io: SocketIOServer;

  private connectedUsers = new Set<string>();
  private typingUsers = new Map<string, TypingUser>();
  private resolveTimeouts = new Map<string, NodeJS.Timeout>();

  private constructor(io: SocketIOServer) {
    this.io = io;
    this.setupSocketEvents();
    this.startUserCountEmitter();
  }

  public static initialize(io: SocketIOServer): DoubtSocketHandler {
    if (!DoubtSocketHandler.instance) {
      DoubtSocketHandler.instance = new DoubtSocketHandler(io);
    }
    return DoubtSocketHandler.instance;
  }

  public static getInstance(): DoubtSocketHandler {
    if (!DoubtSocketHandler.instance) {
      throw new Error("DoubtSocketHandler not initialized. Call initialize() first.");
    }
    return DoubtSocketHandler.instance;
  }

  private setupSocketEvents() {
    this.io.on('connection', (socket: Socket) => {
      console.log('User connected:', socket.id);
      this.connectedUsers.add(socket.id);
      this.emitUserCount();

      socket.on('join:subject', (subject: string) => {
        socket.join(`subject:${subject}`);
      });

      socket.on('join:feed', () => {
        socket.join('doubts:feed');
        console.log(`User ${socket.id} joined general doubts:feed`);
      });

      socket.on('leave:doubt', (doubtId: string) => {
        socket.leave(`doubt:${doubtId}`);
        console.log(`User ${socket.id} left doubt: ${doubtId}`);
      });


      socket.on('doubt:undo-resolve', (doubtId: string) => {
        const timeout = this.resolveTimeouts.get(doubtId);
        if (timeout) {
          clearTimeout(timeout);
          this.resolveTimeouts.delete(doubtId);
          this.io.to(`doubt:${doubtId}`).emit('doubt:resolve-undo', { doubtId });
          console.log(`Undo resolve successful for doubt: ${doubtId}`);
        }
      });

      socket.on('disconnect', () => {
        console.log('User disconnected:', socket.id);
        this.connectedUsers.delete(socket.id);

        if (this.typingUsers.has(socket.id)) {
          const typingData = this.typingUsers.get(socket.id)!;
          this.io.to(`doubt:${typingData.doubtId}`).emit('typing:stop', { username: typingData.username });
          this.typingUsers.delete(socket.id);
        }

        this.emitUserCount();
      });
    });
  }

  private getUsername(socketId: string): string {
    return this.typingUsers.get(socketId)?.username || 'Unknown';
  }

  private startUserCountEmitter() {
    setInterval(() => {
      this.emitUserCount();
    }, 5000);
  }

  private emitUserCount() {
    this.io.emit('user:count', {
      count: this.connectedUsers.size
    });
  }


  async emitDoubtCreated(doubtId: string) {
    try {
      const result = await getDoubtById(doubtId);
      const doubt: Doubt = result.data;

      this.io.to(`subject:${doubt.subject}`).emit('doubt:created', doubt);

      this.io.to('doubts:feed').emit('doubt:created', doubt);

    } catch (error) {
      console.error('Error emitting doubt:created:', error);
    }
  }

  async emitDoubtReplied(doubtId: string, reply: any) {
    try {
      const result = await getDoubtById(doubtId);
      const doubt: Doubt = result.data;

      const payload = { doubt, reply };

      this.io.to(`subject:${doubt.subject}`).emit('doubt:replied', payload);
      this.io.to('doubts:feed').emit('doubt:replied', payload);
      this.io.to(`doubt:${doubtId}`).emit('doubt:replied', payload);

      console.log(`Emitted doubt:replied for doubt: ${doubtId}`);
    } catch (error) {
      console.error('Error emitting doubt:replied:', error);
    }
  }

  async emitDoubtResolved(doubtId: string, resolvedBy: string) {
    try {
      const result = await getDoubtById(doubtId);
      const doubt: Doubt = result.data;

      this.io.to(`doubt:${doubtId}`).emit('doubt:resolve-pending', {
        doubtId,
        resolvedBy,
        undoWindow: 5000
      });

      const timeout = setTimeout(async () => {
        if (!this.resolveTimeouts.has(doubtId)) {
          console.log(`Doubt ${doubtId} resolution was canceled by undo-resolve.`);
          return;
        }

        const resolveResult = await resolveDoubt(doubtId, resolvedBy);
        const updatedDoubt: Doubt = resolveResult.data;

        this.resolveTimeouts.delete(doubtId);

        this.io.to(`subject:${doubt.subject}`).emit('doubt:resolved', updatedDoubt);
        this.io.to(`doubt:${doubtId}`).emit('doubt:resolved', updatedDoubt);

        console.log(`Doubt:resolved event emitted for ${doubtId}`);

      }, 5000);

      this.resolveTimeouts.set(doubtId, timeout);
      console.log(`Doubt:resolve-pending emitted for ${doubtId}`);

    } catch (error) {
      console.error('Error emitting doubt:resolved:', error);
    }
  }
}
