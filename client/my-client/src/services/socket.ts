import { io, Socket } from 'socket.io-client';

class SocketService {
  private socket: Socket | null = null;
  private listeners: Map<string, Function[]> = new Map();

  connect() {
    this.socket = io('http://localhost:5000');

    this.socket.on('connect', () => {
      console.log('Connected to server');
      this.emit('user:connected');
    });

    this.socket.on('disconnect', () => {
      console.log('Disconnected from server');
    });

    this.setupDefaultListeners();
  }

  private setupDefaultListeners() {
    if (!this.socket) return;

    const events = [
      'doubt:created',
      'doubt:replied',
      'doubt:resolved',
      'doubt:resolve-pending',
      'doubt:resolve-undo',
      'user:count',
      'typing:start',
      'typing:stop',
    ];

    events.forEach(event => {
      this.socket!.on(event, (data: any) => {
        this.notifyListeners(event, data);
      });
    });
  }

  on(event: string, callback: Function) {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, []);
    }
    this.listeners.get(event)!.push(callback);
  }

  off(event: string, callback: Function) {
    const eventListeners = this.listeners.get(event);
    if (eventListeners) {
      const index = eventListeners.indexOf(callback);
      if (index > -1) {
        eventListeners.splice(index, 1);
      }
    }
  }

  emit(event: string, data?: any) {
    if (this.socket) {
      this.socket.emit(event, data);
    }
  }

  joinSubject(subject: string) {
    this.emit('join:subject', subject);
  }

  leaveSubject(subject: string) {
    this.emit('leave:subject', subject);
  }

  startTyping(username: string, doubtId: string) {
    this.emit('typing:start', { username, doubtId });
  }

  stopTyping(doubtId: string) {
    this.emit('typing:stop', { doubtId });
  }

  undoResolve(doubtId: string) {
    this.emit('doubt:undo-resolve', doubtId);
  }

  joinGeneralFeed() {
        this.emit('join:feed');
    }

  private notifyListeners(event: string, data: any) {
    const eventListeners = this.listeners.get(event);
    if (eventListeners) {
      eventListeners.forEach(callback => callback(data));
    }
  }

  disconnect() {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
    }
    this.listeners.clear();
  }
}

export const socketService = new SocketService();