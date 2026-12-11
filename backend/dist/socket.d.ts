import { Server } from 'socket.io';
import type { Server as HttpServer } from 'http';
export declare function setupSocket(httpServer: HttpServer): Server<import("socket.io").DefaultEventsMap, import("socket.io").DefaultEventsMap, import("socket.io").DefaultEventsMap, any>;
export declare function revokeWorkspaceAccess(workspaceId: string, userId: string): Promise<void>;
export declare function broadcastWorkspace(workspaceId: string, event: string, data: unknown): void;
