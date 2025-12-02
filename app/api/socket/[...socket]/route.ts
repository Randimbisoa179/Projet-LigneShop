// app/api/socket/[...socket]/route.ts
import { NextRequest } from 'next/server';
import { initSocketServer } from '@/lib/socket-server';

// Cette route est utilisée pour l'upgrade WebSocket
export async function GET(req: NextRequest) {
  // Initialiser le serveur Socket.io
  const io = initSocketServer();
  
  // Cette route est juste un placeholder pour l'upgrade WebSocket
  // La vraie connexion se fait via le serveur Socket.io séparé
  return new Response('Socket.io endpoint', { status: 200 });
}
