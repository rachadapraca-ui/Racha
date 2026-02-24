
import { AppData, Player, Transaction } from './types';

const STORAGE_KEY = 'pelada_app_data';

const DEFAULT_DATA: AppData = {
  players: [
    { 
      id: '1', 
      name: 'Neymar da Silva Santos Júnior', 
      nickname: 'Neymar Jr',
      photo: 'https://picsum.photos/seed/ney/200', 
      number: 10, 
      position: 'Atacante',
      goals: 5, 
      yellowCards: 1, 
      redCards: 0, 
      isHighlight: true, 
      lineHighlights: 3, 
      contribution: 50,
      cardHistory: [
        { id: 'c1', type: 'YELLOW', date: '2024-02-10', reason: 'Reclamação com o árbitro' }
      ]
    },
    { 
      id: '2', 
      name: 'Cristiano Ronaldo dos Santos Aveiro', 
      nickname: 'CR7',
      photo: 'https://picsum.photos/seed/cr7/200', 
      number: 7, 
      position: 'Pivô',
      goals: 8, 
      yellowCards: 0, 
      redCards: 0, 
      isHighlight: true, 
      lineHighlights: 4, 
      contribution: 50 
    },
    { 
      id: '3', 
      name: 'Lionel Andrés Messi Cuccittini', 
      nickname: 'Messi',
      photo: 'https://picsum.photos/seed/messi/200', 
      number: 30, 
      position: 'Ala',
      goals: 4, 
      yellowCards: 0, 
      redCards: 0, 
      isHighlight: false, 
      lineHighlights: 2, 
      contribution: 50 
    },
    { 
      id: '4', 
      name: 'Carlos Henrique Casimiro', 
      nickname: 'Casemiro',
      photo: 'https://picsum.photos/seed/case/200', 
      number: 5, 
      position: 'Fixo',
      goals: 0, 
      yellowCards: 2, 
      redCards: 1, 
      isHighlight: false, 
      lineHighlights: 1, 
      contribution: 50,
      cardHistory: [
        { id: 'c2', type: 'YELLOW', date: '2024-01-15', reason: 'Falta tática no meio campo' },
        { id: 'c3', type: 'YELLOW', date: '2024-02-01', reason: 'Entrada temerária' },
        { id: 'c4', type: 'RED', date: '2024-02-01', reason: 'Segundo cartão amarelo' }
      ]
    },
  ],
  transactions: [
    { id: '1', description: 'Mensalidade Janeiro', amount: 500, date: '2024-01-05', type: 'INCOME' },
    { id: '2', description: 'Aluguel do Campo', amount: 200, date: '2024-01-07', type: 'EXPENSE' },
  ],
  theme: 'light',
  groupName: 'Organizados de Pelada',
  arenaName: 'Estádio Municipal das Américas',
  arenaPhoto: 'https://images.unsplash.com/photo-1574629810360-7efbbe195018?auto=format&fit=crop&q=80&w=1200',
  location: 'Rua do Futebol, 123 - Centro, São Paulo',
  matchDay: 'Quarta-feira',
  matchTime: '20:00',
  matchEndTime: '22:00',
  adminName: 'Organizador da Pelada',
  adminPhoto: '',
  adminEmail: '', 
  adminPassword: '', 
  adminBio: 'Apaixonado por futebol e responsável por manter a ordem na pelada de quarta!',
  adminPhone: '(11) 99999-8888',
  showPhone: true,
  groupAccessPassword: '', 
  primaryColor: '#10b981', 
  backgroundColor: '#f8fafc', 
};

export const loadData = (): AppData => {
  const stored = localStorage.getItem(STORAGE_KEY);
  return stored ? JSON.parse(stored) : DEFAULT_DATA;
};

export const saveData = (data: AppData) => {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
};
