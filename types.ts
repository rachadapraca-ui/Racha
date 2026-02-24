
export enum UserRole {
  ADM = 'ADM',
  USER = 'USER',
  ATHLETE_VISITOR = 'ATHLETE_VISITOR'
}

export interface User {
  id: string;
  email: string;
  name: string;
  role: UserRole;
}

export interface CardEvent {
  id: string;
  type: 'YELLOW' | 'RED';
  date: string;
  reason: string;
}

export interface Player {
  id: string;
  name: string;
  nickname?: string;
  photo: string;
  number: number;
  position?: string;
  goals: number;
  yellowCards: number;
  redCards: number;
  isHighlight: boolean;
  lineHighlights: number;
  contribution: number;
  cardHistory?: CardEvent[];
}

export interface Transaction {
  id: string;
  description: string;
  amount: number;
  date: string;
  type: 'INCOME' | 'EXPENSE';
}

export interface AppData {
  players: Player[];
  transactions: Transaction[];
  theme: 'light' | 'dark';
  groupName: string; 
  arenaName: string;
  arenaPhoto: string;
  location: string;
  matchDay: string;
  matchTime: string;
  matchEndTime: string;
  adminName: string;
  adminPhoto: string;
  adminEmail: string;
  adminPassword?: string;
  adminBio?: string;
  adminPhone?: string;
  showPhone?: boolean;
  groupAccessPassword?: string;
  primaryColor?: string;
  backgroundColor?: string;
}
