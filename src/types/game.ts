// types/guest.ts
export interface CreateGuestSessionRequest {
  sessionId: string;
  userId: string;
}

export interface CreateGuestSessionResponse {
  success: boolean;
  sessionId: string;
  userId: string;
  expiresAt: Date;
  message?: string;
}

export interface GuestProgressData {
  userId: string;
  categoryId: string;
  score: number;
  isCorrect: boolean;
  timestamp: Date;
  scenarioId?: string;
  questionId?: string;
}

export interface GuestSessionData {
  userId: string;
  sessionId: string;
  createdAt: Date;
  expiresAt: Date;
  progress: GuestProgressData[];
  currentState?: any;
}