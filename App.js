import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  FlatList,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Share,
  StatusBar,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  Keyboard,
  PanResponder,
  useWindowDimensions,
} from 'react-native';
import { SafeAreaView, SafeAreaProvider } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import * as DocumentPicker from 'expo-document-picker';
import * as Calendar from 'expo-calendar/legacy';

const STORAGE_KEYS = {
  transactions: 'my_transactions_v2',
  categories: 'my_categories_v2',
  recurring: 'my_recurring_v2',
  goals: 'my_goals_v1',
  theme: 'my_theme_v1',
  budgetCategories: 'my_budget_cats_v1',
  fuel: 'my_fuel_v1',
  tips: 'my_tips_v1',
  cards: 'my_cards_v1',
  budgetHistory: 'my_budget_history_v1',
  planTransfers: 'my_plan_transfers_v1',
  debts: 'my_debts_v1',
};

const lightTheme = {
  background: '#F7F7F5',
  surface: '#FFFFFF',
  primary: '#1F4529',
  primaryLight: '#4C7C53',
  expense: '#C25934',    
  income: '#2C5530',     
  wants: '#3B82F6',      
  textPrimary: '#1C1E1D',
  textSecondary: '#6B7270',
  border: '#E8ECE6',
  overlay: 'rgba(28, 30, 29, 0.5)',
};

const darkTheme = {
  background: '#121212',
  surface: '#1E1E1E',
  primary: '#4C7C53',
  primaryLight: '#1F4529',
  expense: '#E57373',    
  income: '#81C784',     
  wants: '#64B5F6',      
  textPrimary: '#FFFFFF',
  textSecondary: '#A0A0A0',
  border: '#333333',
  overlay: 'rgba(0, 0, 0, 0.7)',
};

const EXTRA_BUDGET_COLORS = ['#9C27B0', '#FF9800', '#009688'];

const ICON_OPTIONS = [
  'wallet-outline', 'cash-outline', 'card-outline', 'receipt-outline',
  'trending-up-outline', 'trending-down-outline', 'stats-chart-outline', 'swap-horizontal-outline',
  'pricetag-outline', 'calculator-outline', 'cart-outline', 'basket-outline',
  'bag-handle-outline', 'storefront-outline', 'shirt-outline', 'gift-outline',
  'diamond-outline', 'glasses-outline', 'watch-outline', 'cut-outline',
  'fast-food-outline', 'restaurant-outline', 'pizza-outline', 'cafe-outline',
  'beer-outline', 'wine-outline', 'ice-cream-outline', 'nutrition-outline',
  'fish-outline', 'home-outline', 'bed-outline', 'flash-outline',
  'water-outline', 'wifi-outline', 'bulb-outline', 'flame-outline',
  'thermometer-outline', 'key-outline', 'lock-closed-outline', 'hammer-outline',
  'construct-outline', 'build-outline', 'brush-outline', 'color-palette-outline',
  'car-outline', 'car-sport-outline', 'bus-outline', 'train-outline',
  'subway-outline', 'bicycle-outline', 'walk-outline', 'boat-outline',
  'airplane-outline', 'compass-outline', 'map-outline', 'location-outline',
  'globe-outline', 'game-controller-outline', 'film-outline', 'musical-notes-outline',
  'headset-outline', 'tv-outline', 'camera-outline', 'ticket-outline',
  'balloon-outline', 'sparkles-outline', 'star-outline', 'trophy-outline',
  'bonfire-outline', 'football-outline', 'basketball-outline', 'tennisball-outline',
  'golf-outline', 'barbell-outline', 'fitness-outline', 'footsteps-outline',
  'medkit-outline', 'medical-outline', 'heart-outline', 'happy-outline',
  'body-outline', 'flask-outline', 'shield-checkmark-outline', 'briefcase-outline',
  'business-outline', 'laptop-outline', 'desktop-outline', 'phone-portrait-outline',
  'call-outline', 'mail-outline', 'print-outline', 'school-outline',
  'book-outline', 'library-outline', 'newspaper-outline', 'pencil-outline',
  'bookmark-outline', 'alarm-outline', 'hourglass-outline', 'archive-outline',
  'cloud-outline', 'paw-outline', 'bug-outline', 'leaf-outline',
  'flower-outline', 'rose-outline', 'sunny-outline', 'snow-outline',
  'umbrella-outline', 'earth-outline', 'planet-outline', 'rocket-outline',
  'people-outline',
];

const DEFAULT_CATEGORIES = [
  { id: 'cat-food', name: 'Alimentação', icon: 'fast-food-outline' },
  { id: 'cat-transport', name: 'Transporte', icon: 'car-outline' },
  { id: 'cat-home', name: 'Casa', icon: 'home-outline' },
  { id: 'cat-leisure', name: 'Lazer', icon: 'game-controller-outline' },
  { id: 'cat-salary', name: 'Salário', icon: 'wallet-outline' },
];

const DEFAULT_BUDGET_CATS = [
  { id: 'bcat-needs', name: 'Despesas', percent: 50, themeColorKey: 'expense', isDeletable: false },
  { id: 'bcat-wants', name: 'Desejos', percent: 30, themeColorKey: 'wants', isDeletable: false },
  { id: 'bcat-savings', name: 'Poupança', percent: 20, themeColorKey: 'income', isDeletable: false },
];

const DEFAULT_FUEL = {
  type: 'gasoline',
  price: '',
  initialKm: '',
  initialDate: '',
  refuels: [],
  history: [],
};

// Exemplos que mudam consoante o tipo (despesa/ganho) e a frequência
const TX_PLACEHOLDERS = {
  expense: 'Ex: Café, Supermercado...',
  income: 'Ex: Salário, Venda online...',
};
const REC_PLACEHOLDERS = {
  expense: { weekly: 'Ex: Ginásio, Limpeza...', monthly: 'Ex: Renda, Internet...', yearly: 'Ex: Seguro, Imposto...' },
  income: { weekly: 'Ex: Explicações, Biscates...', monthly: 'Ex: Salário, Subsídio...', yearly: 'Ex: Subsídio de Natal, Reembolso...' },
};

// Dicas mostradas uma única vez, na primeira vez que a pessoa abre cada secção
const TIPS = {
  tx: {
    icon: 'add-circle-outline',
    title: 'Nova transação',
    intro: 'Regista o que gastaste ou recebeste.',
    points: [
      'Escolhe se é despesa ou ganho.',
      'Escreve o valor e escolhe a categoria (ou cria uma nova ali mesmo).',
      'Escolhe o dia em que aconteceu (por defeito, hoje).',
      'Se tiveres cartões, podes indicar a que cartão pertence.',
      'A descrição é opcional.',
    ],
  },
  fixed: {
    icon: 'repeat-outline',
    title: 'Movimentos fixos',
    intro: 'Para tudo o que se repete: renda, salário, subscrições.',
    points: [
      'Escolhe se é despesa ou ganho e a categoria (podes criar uma nova ali mesmo).',
      'Escolhe a frequência (semanal, mensal ou anual) e o dia em que acontece.',
      'Podes pôr uma data final e ver quanto falta pagar.',
      'Escolhe o cartão que precisa de ter saldo e, se for uma dívida, a pessoa a quem deves (ou que te deve).',
      'Tens um empréstimo? Escolhe “Total da dívida” e a app divide o valor pelas prestações.',
    ],
  },
  cards: {
    icon: 'card-outline',
    title: 'Cartões',
    intro: 'Sabe sempre de que cartão sai (ou entra) o dinheiro.',
    points: [
      'Adiciona os teus cartões (nome e cor).',
      'Ao criar um movimento fixo, escolhe o cartão que paga.',
      'Cada cartão mostra quanto precisa de ter em cada mês. Ótimo para repartir o salário.',
    ],
  },
  backup: {
    icon: 'cloud-upload-outline',
    title: 'Cópia de segurança',
    intro: 'Leva os teus dados contigo.',
    points: [
      'Exporta tudo para um ficheiro: movimentos, fixos, prestações, objetivos e categorias.',
      'Noutro telemóvel, importa o ficheiro e fica tudo igual.',
      'Importar substitui os dados que estão na app nesse momento.',
    ],
  },
  fixedList: {
    icon: 'repeat-outline',
    title: 'Os teus fixos',
    intro: 'Tudo o que se repete, num só sítio.',
    points: [
      'Vês quando cada um começou e quando acaba.',
      'Nos que têm fim, vês quantas prestações faltam e quanto falta pagar.',
      'Toca em “+ Novo” para adicionar mais um.',
      'Toca em “+ Lembrar no Calendário” num fixo para criar o aviso no iPhone: na véspera e no dia do débito, até ao fim.',
      'No separador Dívidas vês quem deve a quem. Para valores sem prestações fixas, usa “Dívida”: registas cada pagamento quando acontece e podes pôr um lembrete.',
    ],
  },
  plan: {
    icon: 'pie-chart-outline',
    title: 'Planear rendimento',
    intro: 'Divide o que ganhas por mês em partes.',
    points: [
      'Escolhe o mês (por defeito, o atual) e escreve o rendimento. Podes planear já o mês seguinte.',
      'Ajusta as percentagens (por defeito 50/30/20) e muda o nome das divisões.',
      'Vês cada despesa fixa do mês e o cartão de onde sai. Podes abatê-las antes da divisão.',
      'Escolhe o cartão de cada divisão e, quando transferires, marca ✔ no cartão.',
      'Ao tocar em Concluído, o plano fica guardado no Histórico.',
    ],
  },
  fuel: {
    icon: 'speedometer-outline',
    title: 'Combustível',
    intro: 'Descobre quanto gastas em viagens e no carro.',
    points: [
      'Viagem: indica km, consumo e preço e vês logo o custo.',
      'Mensal: regista cada abastecimento (com os km do carro) e vês logo o gasto até ao momento.',
      'Histórico: guarda os cálculos e mostra a média dos últimos meses.',
      'Marca “Enchi até ao topo” nos abastecimentos para um consumo exato, mesmo sem encher sempre.',
    ],
  },
  goals: {
    icon: 'ribbon-outline',
    title: 'Objetivos',
    intro: 'Define uma meta e quando a queres atingir.',
    points: [
      'Dá-lhe um nome, um valor e um prazo (mês e ano).',
      'A app diz quanto deves pôr de lado por mês.',
      'Podes editar ou apagar quando quiseres.',
    ],
  },
  categories: {
    icon: 'grid-outline',
    title: 'Categorias',
    intro: 'Organiza os teus movimentos à tua maneira.',
    points: [
      'Cria categorias novas com o ícone que quiseres.',
      'Atenção: apagar uma categoria apaga também os movimentos dela.',
    ],
  },
  day: {
    icon: 'calendar-outline',
    title: 'Calendário',
    intro: 'Vê o que se passou em cada dia.',
    points: [
      'Pontos verdes são ganhos, pontos avermelhados são despesas.',
      'Esqueceste-te de registar algo? Escolhe o dia e adiciona um ganho ou uma despesa.',
      'Toca num movimento para ver detalhes, mudar a categoria ou eliminar.',
    ],
  },
};

const GUIDE_ITEMS = [
  { icon: 'add-circle-outline', title: 'Nova', sub: 'Regista despesas e ganhos' },
  { icon: 'repeat-outline', title: 'Fixos', sub: 'Tudo o que se repete e as dívidas: a quem devo e quem me deve' },
  { icon: 'pie-chart-outline', title: 'Planear', sub: 'Divide o rendimento por cartões e guarda o histórico mensal' },
  { icon: 'speedometer-outline', title: 'Combustível', sub: 'Calcula o custo das viagens' },
  { icon: 'ribbon-outline', title: 'Objetivos', sub: 'Metas com valor e prazo' },
  { icon: 'card-outline', title: 'Cartões', sub: 'Vê quanto cada cartão precisa de ter para pagar os fixos' },
  { icon: 'cloud-upload-outline', title: 'Cópia de segurança', sub: 'No fim do ecrã: exporta e importa os teus dados' },
];

const MONTH_NAMES = [
  "Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho", 
  "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"
];

const WEEK_DAYS = ["D", "S", "T", "Q", "Q", "S", "S"];
const WEEK_DAYS_OBJ = [
  { l: 'D', v: 0 }, { l: 'S', v: 1 }, { l: 'T', v: 2 }, { l: 'Q', v: 3 },
  { l: 'Q', v: 4 }, { l: 'S', v: 5 }, { l: 'S', v: 6 }
];

const formatCurrency = (v) => `€ ${v.toFixed(2).replace('.', ',')}`;

const formatFullDate = (ts) => {
  const d = new Date(ts);
  const day = String(d.getDate()).padStart(2, '0');
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const year = d.getFullYear();
  const hours = String(d.getHours()).padStart(2, '0');
  const minutes = String(d.getMinutes()).padStart(2, '0');
  return `${day}/${month}/${year} às ${hours}:${minutes}`;
};

const formatDateOnly = (ts) => {
  const d = new Date(ts);
  return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`;
};

// Máscara automática DD/MM/AAAA enquanto o utilizador escreve
const maskDateInput = (text) => {
  const digits = text.replace(/\D/g, '').slice(0, 8);
  if (digits.length <= 2) return digits;
  if (digits.length <= 4) return `${digits.slice(0, 2)}/${digits.slice(2)}`;
  return `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4)}`;
};

// Devolve { ok, ts } - ts em ms (início do dia) ou null se vazio
const parseDateInput = (text) => {
  const t = (text || '').trim();
  if (!t) return { ok: true, ts: null };
  const m = t.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (!m) return { ok: false, ts: null };
  const day = parseInt(m[1], 10), month = parseInt(m[2], 10), year = parseInt(m[3], 10);
  const d = new Date(year, month - 1, day, 0, 0, 0, 0);
  if (d.getFullYear() !== year || d.getMonth() !== month - 1 || d.getDate() !== day) return { ok: false, ts: null };
  return { ok: true, ts: d.getTime() };
};

// Quanto falta pagar (ou receber) de um movimento fixo com data final:
// conta as ocorrências entre a data inicial e a final que ainda não aconteceram (a partir de amanhã).
const getRemainingInfo = (r) => {
  if (!r || !r.endDate) return null;
  const start = new Date(r.startDate || r.createdAt || 0);
  start.setHours(0, 0, 0, 0);
  const tomorrow = new Date();
  tomorrow.setHours(0, 0, 0, 0);
  tomorrow.setDate(tomorrow.getDate() + 1);
  const from = Math.max(start.getTime(), tomorrow.getTime());
  const endTs = r.endDate;
  if (endTs < from) return { count: 0, total: 0 };
  const freq = r.frequency || 'monthly';
  const fromDate = new Date(from);
  let count = 0;
  let guard = 0;

  if (freq === 'monthly') {
    let y = fromDate.getFullYear(), m = fromDate.getMonth();
    while (new Date(y, m, 1).getTime() <= endTs && guard++ < 6000) {
      const dim = new Date(y, m + 1, 0).getDate();
      const d = new Date(y, m, Math.min(r.day || 1, dim)).getTime();
      if (d >= from && d <= endTs) count++;
      m++; if (m > 11) { m = 0; y++; }
    }
  } else if (freq === 'yearly') {
    for (let y = fromDate.getFullYear(); y <= new Date(endTs).getFullYear() && guard++ < 500; y++) {
      const mm = (r.month || 1) - 1;
      const dim = new Date(y, mm + 1, 0).getDate();
      const d = new Date(y, mm, Math.min(r.day || 1, dim)).getTime();
      if (d >= from && d <= endTs) count++;
    }
  } else if (freq === 'weekly') {
    const d = new Date(from);
    while (d.getDay() !== r.dayOfWeek) d.setDate(d.getDate() + 1);
    while (d.getTime() <= endTs && guard++ < 30000) { count++; d.setDate(d.getDate() + 7); }
  }
  return { count, total: count * r.amount };
};

const WEEKDAY_PLURAL = ['Todos os domingos', 'Todas as segundas', 'Todas as terças', 'Todas as quartas', 'Todas as quintas', 'Todas as sextas', 'Todos os sábados'];

// Nº de ocorrências de um movimento fixo entre duas datas (inclusive)
const countFixedBetween = (r, fromTs, toTs) => {
  if (toTs < fromTs) return 0;
  const freq = r.frequency || 'monthly';
  const fromDate = new Date(fromTs);
  let count = 0;
  let guard = 0;
  if (freq === 'monthly') {
    let y = fromDate.getFullYear(), m = fromDate.getMonth();
    while (new Date(y, m, 1).getTime() <= toTs && guard++ < 6000) {
      const dim = new Date(y, m + 1, 0).getDate();
      const d = new Date(y, m, Math.min(r.day || 1, dim)).getTime();
      if (d >= fromTs && d <= toTs) count++;
      m++; if (m > 11) { m = 0; y++; }
    }
  } else if (freq === 'yearly') {
    for (let y = fromDate.getFullYear(); y <= new Date(toTs).getFullYear() && guard++ < 500; y++) {
      const mm = (r.month || 1) - 1;
      const dim = new Date(y, mm + 1, 0).getDate();
      const d = new Date(y, mm, Math.min(r.day || 1, dim)).getTime();
      if (d >= fromTs && d <= toTs) count++;
    }
  } else if (freq === 'weekly') {
    const d = new Date(fromTs);
    while (d.getDay() !== r.dayOfWeek) d.setDate(d.getDate() + 1);
    while (d.getTime() <= toTs && guard++ < 30000) { count++; d.setDate(d.getDate() + 7); }
  }
  return count;
};

// Valor médio por mês de um movimento fixo
const fixedMonthlyAmount = (r) => {
  const freq = r.frequency || 'monthly';
  if (freq === 'weekly') return r.amount * 4.33;
  if (freq === 'yearly') return r.amount / 12;
  return r.amount;
};

// Estado de um movimento fixo: em curso, ainda não começou ou concluído (+ prestações feitas/em falta)
const getFixedStatus = (r) => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const start = new Date(r.startDate || r.createdAt || 0);
  start.setHours(0, 0, 0, 0);
  const startTs = start.getTime();
  const endTs = r.endDate || null;
  let state = 'active';
  if (startTs > today.getTime()) state = 'upcoming';
  else if (endTs && endTs < today.getTime()) state = 'finished';
  let totalCount = null, doneCount = null, remaining = null;
  if (endTs) {
    totalCount = countFixedBetween(r, startTs, endTs);
    const rem = getRemainingInfo(r);
    remaining = rem ? rem.count : 0;
    doneCount = Math.max(0, totalCount - remaining);
  }
  return { state, startTs, endTs, totalCount, doneCount, remaining, remainingTotal: remaining !== null ? remaining * r.amount : null };
};

// Total que um movimento fixo move num mês concreto (usa as datas reais: começa, acaba, semanas, anos)
const fixedInMonth = (r, year, month) => {
  const mStart = new Date(year, month, 1).getTime();
  const mEnd = new Date(year, month + 1, 0, 23, 59, 59).getTime();
  const st = new Date(r.startDate || r.createdAt || 0);
  st.setHours(0, 0, 0, 0);
  const from = Math.max(mStart, st.getTime());
  const to = r.endDate ? Math.min(mEnd, r.endDate) : mEnd;
  return countFixedBetween(r, from, to) * r.amount;
};

// Dívidas livres (sem prestações): pagos e em falta
const debtPaid = (d) => (d.payments || []).reduce((sum, p) => sum + p.amount, 0);
const debtRemaining = (d) => Math.max(0, d.total - debtPaid(d));

// Frase curta de um fixo com pessoa associada: "Devo € 450 a João" / "Maria deve-me € 200"
const debtSentence = (r, st, perText) => {
  if (!r.person) return null;
  const income = (r.type || 'expense') === 'income';
  const who = r.person;
  if (st.state === 'finished') return income ? `${who} já pagou tudo ✔` : `Já pagaste tudo a ${who} ✔`;
  if (st.endTs) {
    const left = formatCurrency(st.remainingTotal);
    return income ? `${who} deve-me ${left}` : `Devo ${left} a ${who}`;
  }
  const amt = formatCurrency(r.amount);
  return income ? `${who} paga-me ${amt} ${perText}` : `Pago ${amt} ${perText} a ${who}`;
};

// Consumo exato entre o 1.º e o último depósito cheio (método "tanque a tanque"): só conta se houver 2+ cheios com km
const computeFullTankConsumption = (refs) => {
  const fulls = (refs || []).map((r, i) => ({ r, i })).filter((x) => x.r.full && x.r.km);
  if (fulls.length < 2) return null;
  const first = fulls[0], last = fulls[fulls.length - 1];
  if (last.r.km <= first.r.km) return null;
  let liters = 0;
  for (let i = first.i + 1; i <= last.i; i++) liters += refs[i].price > 0 ? refs[i].amount / refs[i].price : 0;
  const km = last.r.km - first.r.km;
  return liters > 0 ? { cons: (liters / km) * 100, km, liters } : null;
};

// Média dos últimos meses guardados: soma litros e km (o nível do depósito entre meses compensa-se)
const computeHistoryAverage = (history, n = 3) => {
  const recs = (history || []).filter((h) => h.mode !== 'trip' && h.km > 0 && h.liters > 0).slice(0, n);
  if (!recs.length) return null;
  const km = recs.reduce((sum, h) => sum + h.km, 0);
  const liters = recs.reduce((sum, h) => sum + h.liters, 0);
  const cost = recs.reduce((sum, h) => sum + h.cost, 0);
  const days = recs.reduce((sum, h) => sum + (h.days || 0), 0);
  const allDays = recs.every((h) => h.days > 0);
  return {
    count: recs.length, km, liters, cost,
    cons: (liters / km) * 100,
    costPerKm: cost / km,
    perMonth: allDays && days > 0 ? (cost / days) * (365 / 12) : cost / recs.length,
  };
};

// Próxima data de débito de um fixo (às 9h), a partir de hoje e respeitando início e fim; null se já não há
const nextFixedDate = (r) => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const st = new Date(r.startDate || r.createdAt || 0);
  st.setHours(0, 0, 0, 0);
  const from = Math.max(today.getTime(), st.getTime());
  const freq = r.frequency || 'monthly';
  let found = null;
  if (freq === 'monthly') {
    const f = new Date(from);
    let y = f.getFullYear(), m = f.getMonth();
    for (let i = 0; i < 600 && !found; i++) {
      const dim = new Date(y, m + 1, 0).getDate();
      const d = new Date(y, m, Math.min(r.day || 1, dim), 9, 0, 0);
      if (d.getTime() >= from) found = d;
      m++; if (m > 11) { m = 0; y++; }
    }
  } else if (freq === 'yearly') {
    let y = new Date(from).getFullYear();
    for (let i = 0; i < 60 && !found; i++, y++) {
      const mm = (r.month || 1) - 1;
      const dim = new Date(y, mm + 1, 0).getDate();
      const d = new Date(y, mm, Math.min(r.day || 1, dim), 9, 0, 0);
      if (d.getTime() >= from) found = d;
    }
  } else if (freq === 'weekly') {
    const d = new Date(from);
    d.setHours(9, 0, 0, 0);
    while (d.getDay() !== r.dayOfWeek) d.setDate(d.getDate() + 1);
    found = d;
  }
  if (found && r.endDate && found.getTime() > r.endDate) return null;
  return found;
};

const BACKUP_VERSION = 1;

// Lê e valida o texto de uma cópia de segurança; devolve os dados já prontos a aplicar
const parseBackup = (text) => {
  let obj;
  try { obj = JSON.parse(text); } catch (e) { return { ok: false, error: 'O ficheiro não é uma cópia de segurança válida' }; }
  if (!obj || obj.app !== 'velyn' || !obj.data || typeof obj.data !== 'object') return { ok: false, error: 'Este ficheiro não é uma cópia de segurança do Velyn' };
  if (typeof obj.version === 'number' && obj.version > BACKUP_VERSION) return { ok: false, error: 'Este ficheiro é de uma versão mais recente da app' };
  const d = obj.data;
  const arr = (v) => (Array.isArray(v) ? v : []);
  const data = {
    transactions: arr(d.transactions).filter((t) => t && typeof t.amount === 'number' && typeof t.createdAt === 'number'),
    categories: arr(d.categories).filter((c) => c && c.id && c.name),
    recurring: arr(d.recurring).filter((r) => r && r.id && typeof r.amount === 'number').map((r) => ({ ...r, calEventId: null, calStartTs: null })),
    goals: arr(d.goals).filter((g) => g && g.id),
    cards: arr(d.cards).filter((c) => c && c.id && c.name),
    budgetHistory: arr(d.budgetHistory).filter((h) => h && h.id && h.monthKey),
    planTransfers: d.planTransfers && typeof d.planTransfers === 'object' && !Array.isArray(d.planTransfers) ? d.planTransfers : {},
    debts: arr(d.debts).filter((x) => x && x.id && typeof x.total === 'number').map((x) => ({ ...x, payments: arr(x.payments).filter((q) => q && q.id && typeof q.amount === 'number') })),
    budgetCats: arr(d.budgetCats).length ? arr(d.budgetCats) : DEFAULT_BUDGET_CATS,
    fuel: d.fuel && typeof d.fuel === 'object' ? d.fuel : {},
    isDarkMode: !!d.isDarkMode,
    seenTips: d.seenTips && typeof d.seenTips === 'object' ? d.seenTips : {},
  };
  if (!data.categories.length) data.categories = DEFAULT_CATEGORIES;
  return { ok: true, data, exportedAt: obj.exportedAt || null };
};

const CARD_COLORS = ['#2E7D5B', '#3F7CAC', '#7E57C2', '#C25934', '#D4A017', '#C2185B', '#00897B', '#546E7A'];

// Saldo acumulado até uma data. txMatch/recMatch permitem filtrar (ex.: só os movimentos de um cartão)
const computeCumulative = (transactions, recurring, endOfMonthDate, txMatch, recMatch) => {
  let accBalance = 0;

  transactions.forEach((t) => {
    if (txMatch(t) && t.createdAt <= endOfMonthDate) accBalance += t.type === 'income' ? t.amount : -t.amount;
  });

  recurring.forEach((r) => {
    if (!recMatch(r)) return;
    // O saldo usa as datas originais do fixo: editar datas no calendário não mexe no saldo.
    const start = new Date(r.balanceStart || r.startDate || r.createdAt || 0);
    start.setHours(0, 0, 0, 0);
    // Não contar prestações anteriores ao mês em que o fixo foi criado na app
    const createdMonthStart = new Date(r.createdAt || 0);
    createdMonthStart.setDate(1);
    createdMonthStart.setHours(0, 0, 0, 0);
    if (start.getTime() < createdMonthStart.getTime()) start.setTime(createdMonthStart.getTime());
    const balEnd = r.balanceEnd !== undefined ? r.balanceEnd : r.endDate;
    const limit = balEnd ? Math.min(endOfMonthDate, balEnd) : endOfMonthDate;
    const freq = r.frequency || 'monthly';

    if (freq === 'monthly') {
      let d = new Date(start.getFullYear(), start.getMonth(), r.day);
      if (d.getTime() < start.getTime()) d.setMonth(d.getMonth() + 1);
      while (d.getTime() <= limit) { accBalance += r.type === 'income' ? r.amount : -r.amount; d.setMonth(d.getMonth() + 1); }
    } else if (freq === 'yearly') {
      let d = new Date(start.getFullYear(), (r.month || 1) - 1, r.day);
      if (d.getTime() < start.getTime()) d.setFullYear(d.getFullYear() + 1);
      while (d.getTime() <= limit) { accBalance += r.type === 'income' ? r.amount : -r.amount; d.setFullYear(d.getFullYear() + 1); }
    } else if (freq === 'weekly') {
      let d = new Date(start);
      while (d.getDay() !== r.dayOfWeek) d.setDate(d.getDate() + 1);
      while (d.getTime() <= limit) { accBalance += r.type === 'income' ? r.amount : -r.amount; d.setDate(d.getDate() + 7); }
    }
  });

  return accBalance;
};

const toNum = (v) => {
  const n = parseFloat(String(v ?? '').replace(',', '.'));
  return isNaN(n) ? null : n;
};

const formatKm = (v) => `${Math.round(v * 10) / 10} km`.replace('.', ',');
const formatLiters = (v) => `${v.toFixed(1).replace('.', ',')} L`;
const formatCurrencyPrecise = (v) => `€ ${v.toFixed(3).replace('.', ',')}`;

const getMonthString = (date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;

const useSwipeDown = (onClose) => {
  return useMemo(() => PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onMoveShouldSetPanResponderCapture: (evt, gestureState) => {
      return Math.abs(gestureState.dy) > 5 && Math.abs(gestureState.dy) > Math.abs(gestureState.dx);
    },
    onPanResponderRelease: (evt, gestureState) => {
      if (gestureState.dy > 40) {
        onClose();
      }
    },
  }).panHandlers, [onClose]);
};

function MainScreen() {
  const [isDarkMode, setIsDarkMode] = useState(false);
  const [transactions, setTransactions] = useState([]);
  const [categories, setCategories] = useState(DEFAULT_CATEGORIES);
  const [recurring, setRecurring] = useState([]);
  const [goals, setGoals] = useState([]);
  const [budgetCats, setBudgetCats] = useState(DEFAULT_BUDGET_CATS);
  
  const [loaded, setLoaded] = useState(false);
  const [currentMonth, setCurrentMonth] = useState(new Date());
  
  const [expandedTxId, setExpandedTxId] = useState(null); 
  const [selectedDay, setSelectedDay] = useState(null);
  
  const [dayModalOpen, setDayModalOpen] = useState(false); 
  const [txModalOpen, setTxModalOpen] = useState(false);
  const [catManageOpen, setCatManageOpen] = useState(false);
  const [recurringModalOpen, setRecurringModalOpen] = useState(false);
  const [goalModalOpen, setGoalModalOpen] = useState(false);
  const [budgetModalOpen, setBudgetModalOpen] = useState(false);
  
  const [percPickerOpen, setPercPickerOpen] = useState(false);
  const [activePercCatId, setActivePercCatId] = useState(null);
  
  const [snackbar, setSnackbar] = useState({ visible: false, message: '', type: 'success' });

  const [txTitle, setTxTitle] = useState('');
  const [txAmount, setTxAmount] = useState('');
  const [txType, setTxType] = useState('');
  const [txCategoryId, setTxCategoryId] = useState('');
  const [txDateStr, setTxDateStr] = useState('');

  const [recTitle, setRecTitle] = useState('');
  const [recAmount, setRecAmount] = useState('');
  const [recType, setRecType] = useState('');
  const [recCategoryId, setRecCategoryId] = useState('');
  const [recFrequency, setRecFrequency] = useState('monthly');
  const [recDay, setRecDay] = useState('1'); 
  const [recMonth, setRecMonth] = useState(''); 
  const [recWeekDay, setRecWeekDay] = useState(1); 
  const [fuelModalOpen, setFuelModalOpen] = useState(false);
  const [fuelTab, setFuelTab] = useState('trip');
  const [fuel, setFuel] = useState(DEFAULT_FUEL);
  const [refuelAmount, setRefuelAmount] = useState('');
  const [refuelKm, setRefuelKm] = useState('');
  const [fuelDetailId, setFuelDetailId] = useState(null);
  const [refuelFull, setRefuelFull] = useState(false);
  const [refuelDetailId, setRefuelDetailId] = useState(null);
  const [refuelDateStr, setRefuelDateStr] = useState('');
  const [fuelEndKm, setFuelEndKm] = useState('');
  const [fuelEndDate, setFuelEndDate] = useState('');
  const [pickerOpen, setPickerOpen] = useState(false);
  const [pickerTarget, setPickerTarget] = useState('initial');
  const [pickerMonth, setPickerMonth] = useState(new Date());
  const [pickerSelected, setPickerSelected] = useState(null);
  const [saveFuelOpen, setSaveFuelOpen] = useState(false);
  const [fuelRecName, setFuelRecName] = useState('');
  const [fuelAddExpense, setFuelAddExpense] = useState(false);
  const [seenTips, setSeenTips] = useState({});
  const [fixedListOpen, setFixedListOpen] = useState(false);
  const [fixedListTab, setFixedListTab] = useState('expense');
  const [fixedDeleteArmed, setFixedDeleteArmed] = useState(null);
  const [recFromList, setRecFromList] = useState(false);
  const [recAmountMode, setRecAmountMode] = useState('installment');
  const [recPerson, setRecPerson] = useState('');
  const [recCalendar, setRecCalendar] = useState(false);
  const [calBusy, setCalBusy] = useState(null);
  const [calRemoveArmed, setCalRemoveArmed] = useState(null);
  const [debts, setDebts] = useState([]);
  const [debtFormOpen, setDebtFormOpen] = useState(false);
  const [debtEditId, setDebtEditId] = useState(null);
  const [debtDir, setDebtDir] = useState('');
  const [debtPerson, setDebtPerson] = useState('');
  const [debtTotal, setDebtTotal] = useState('');
  const [debtDateStr, setDebtDateStr] = useState('');
  const [debtNote, setDebtNote] = useState('');
  const [debtReminderStr, setDebtReminderStr] = useState('');
  const [payDebtId, setPayDebtId] = useState(null);
  const [payAmount, setPayAmount] = useState('');
  const [payDateStr, setPayDateStr] = useState('');
  const [payAsk, setPayAsk] = useState(null);
  const [askCatId, setAskCatId] = useState('');
  const [askCardId, setAskCardId] = useState('');
  const [debtDeleteArmed, setDebtDeleteArmed] = useState(null);
  const [payDeleteArmed, setPayDeleteArmed] = useState(null);
  const [personEdit, setPersonEdit] = useState(null);
  const [personEditText, setPersonEditText] = useState('');
  const [backupOpen, setBackupOpen] = useState(false);
  const [cards, setCards] = useState([]);
  const [cardDetailId, setCardDetailId] = useState(null);
  const [cardFormOpen, setCardFormOpen] = useState(false);
  const [cardEditId, setCardEditId] = useState(null);
  const [cardName, setCardName] = useState('');
  const [cardColor, setCardColor] = useState(CARD_COLORS[0]);
  const [cardDeleteArmed, setCardDeleteArmed] = useState(false);
  const [txCardId, setTxCardId] = useState('');
  const [recCardId, setRecCardId] = useState('');
  const [importPending, setImportPending] = useState(null);
  const [infoTip, setInfoTip] = useState(null);
  const [quickCat, setQuickCat] = useState(null);
  const [quickCatName, setQuickCatName] = useState('');
  const [quickCatIcon, setQuickCatIcon] = useState(ICON_OPTIONS[0]);
  const [guideOpen, setGuideOpen] = useState(false);
  const [activeTip, setActiveTip] = useState(null);
  const [tripKm, setTripKm] = useState('');
  const [tripCons, setTripCons] = useState('');

  const [editTxId, setEditTxId] = useState(null);
  const [editStartStr, setEditStartStr] = useState('');
  const [editEndStr, setEditEndStr] = useState('');

  const [recStartDate, setRecStartDate] = useState('');
  const [recEndDate, setRecEndDate] = useState('');

  const [goalIdToEdit, setGoalIdToEdit] = useState(null);
  const [goalTitle, setGoalTitle] = useState('');
  const [goalAmount, setGoalAmount] = useState('');
  const [goalMonth, setGoalMonth] = useState('');
  const [goalYear, setGoalYear] = useState('');

  const [budgetIncome, setBudgetIncome] = useState('');
  const [budgetHistory, setBudgetHistory] = useState([]);
  const [planTransfers, setPlanTransfers] = useState({});
  const [cardPicker, setCardPicker] = useState(null);
  const [budgetTab, setBudgetTab] = useState('plan');
  const [planYear, setPlanYear] = useState(new Date().getFullYear());
  const [planMonth, setPlanMonth] = useState(new Date().getMonth());
  const [planDeleteArmed, setPlanDeleteArmed] = useState(null);
  const [budgetDeductFixed, setBudgetDeductFixed] = useState(true);

  const [catStep, setCatStep] = useState('list');
  const [newCatName, setNewCatName] = useState('');
  const [newCatIcon, setNewCatIcon] = useState(ICON_OPTIONS[0]);

  const COLORS = isDarkMode ? darkTheme : lightTheme;
  const { height: windowHeight } = useWindowDimensions();
  const styles = useMemo(() => getStyles(COLORS, isDarkMode, windowHeight), [isDarkMode, COLORS, windowHeight]);

  const swipeBudget = useSwipeDown(() => setBudgetModalOpen(false));
  const swipeGoal = useSwipeDown(() => setGoalModalOpen(false));
  const swipeDay = useSwipeDown(() => setDayModalOpen(false));
  const swipeTx = useSwipeDown(() => setTxModalOpen(false));
  const swipeRecurring = useSwipeDown(() => setRecurringModalOpen(false));
  const swipeCat = useSwipeDown(() => setCatManageOpen(false));
  const swipePicker = useSwipeDown(() => setPercPickerOpen(false));
  const swipeFuel = useSwipeDown(() => setFuelModalOpen(false));
  const swipeFixedList = useSwipeDown(() => setFixedListOpen(false));
  const swipeBackup = useSwipeDown(() => setBackupOpen(false));
  const swipeCardForm = useSwipeDown(() => setCardFormOpen(false));
  const swipeCardDetail = useSwipeDown(() => setCardDetailId(null));

  const showSnackbar = (message, type = 'success') => {
    if (type === 'error') Keyboard.dismiss();
    setSnackbar({ visible: true, message, type });
    setTimeout(() => { setSnackbar((prev) => ({ ...prev, visible: false })); }, 3000);
  };

  useEffect(() => {
    (async () => {
      try {
        const tx = await AsyncStorage.getItem(STORAGE_KEYS.transactions);
        const cat = await AsyncStorage.getItem(STORAGE_KEYS.categories);
        const rec = await AsyncStorage.getItem(STORAGE_KEYS.recurring);
        const gl = await AsyncStorage.getItem(STORAGE_KEYS.goals);
        const th = await AsyncStorage.getItem(STORAGE_KEYS.theme);
        const bCats = await AsyncStorage.getItem(STORAGE_KEYS.budgetCategories);
        const fl = await AsyncStorage.getItem(STORAGE_KEYS.fuel);
        const tp = await AsyncStorage.getItem(STORAGE_KEYS.tips);
        const cd = await AsyncStorage.getItem(STORAGE_KEYS.cards);
        const bh = await AsyncStorage.getItem(STORAGE_KEYS.budgetHistory);
        const pt = await AsyncStorage.getItem(STORAGE_KEYS.planTransfers);
        const dbt = await AsyncStorage.getItem(STORAGE_KEYS.debts);
        
        if (tx) setTransactions(JSON.parse(tx));
        if (rec) setRecurring(JSON.parse(rec));
        if (gl) setGoals(JSON.parse(gl));
        if (th === 'dark') setIsDarkMode(true);
        if (bCats) setBudgetCats(JSON.parse(bCats));
        if (fl) setFuel({ ...DEFAULT_FUEL, ...JSON.parse(fl) });
        if (cd) setCards(JSON.parse(cd));
        if (bh) setBudgetHistory(JSON.parse(bh));
        if (pt) setPlanTransfers(JSON.parse(pt));
        if (dbt) setDebts(JSON.parse(dbt));
        const savedTips = tp ? JSON.parse(tp) : {};
        setSeenTips(savedTips);
        if (!savedTips.welcome) setGuideOpen(true);
      
        if (cat) {
          const parsed = JSON.parse(cat);
          if (Array.isArray(parsed) && parsed.length) setCategories(parsed);
        }
      } catch (e) {
        console.log('Erro ao carregar dados:', e);
      }
      setLoaded(true);
    })();
  }, []);

  useEffect(() => {
    if (!loaded) return;
    AsyncStorage.setItem(STORAGE_KEYS.transactions, JSON.stringify(transactions)).catch(() => {});
    AsyncStorage.setItem(STORAGE_KEYS.categories, JSON.stringify(categories)).catch(() => {});
    AsyncStorage.setItem(STORAGE_KEYS.recurring, JSON.stringify(recurring)).catch(() => {});
    AsyncStorage.setItem(STORAGE_KEYS.goals, JSON.stringify(goals)).catch(() => {});
    AsyncStorage.setItem(STORAGE_KEYS.theme, isDarkMode ? 'dark' : 'light').catch(() => {});
    AsyncStorage.setItem(STORAGE_KEYS.budgetCategories, JSON.stringify(budgetCats)).catch(() => {});
    AsyncStorage.setItem(STORAGE_KEYS.fuel, JSON.stringify(fuel)).catch(() => {});
    AsyncStorage.setItem(STORAGE_KEYS.tips, JSON.stringify(seenTips)).catch(() => {});
    AsyncStorage.setItem(STORAGE_KEYS.cards, JSON.stringify(cards)).catch(() => {});
    AsyncStorage.setItem(STORAGE_KEYS.budgetHistory, JSON.stringify(budgetHistory)).catch(() => {});
    AsyncStorage.setItem(STORAGE_KEYS.planTransfers, JSON.stringify(planTransfers)).catch(() => {});
    AsyncStorage.setItem(STORAGE_KEYS.debts, JSON.stringify(debts)).catch(() => {});
  }, [transactions, categories, recurring, goals, isDarkMode, budgetCats, fuel, seenTips, cards, budgetHistory, planTransfers, debts, loaded]);

  const allMonthTransactions = useMemo(() => {
    const monthStr = getMonthString(currentMonth);
    const normalTxs = transactions.filter(t => getMonthString(new Date(t.createdAt)) === monthStr);
    
    const recurringTxs = [];
    const daysInCurrentMonth = new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 0).getDate();
    const endOfCurrentMonth = new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 0, 23, 59, 59);

    recurring.forEach(r => {
      const start = new Date(r.startDate || r.createdAt || 0);
      start.setHours(0, 0, 0, 0);
      if (start.getTime() > endOfCurrentMonth.getTime()) return;
      const endTs = r.endDate || null;
      if (endTs && endTs < new Date(currentMonth.getFullYear(), currentMonth.getMonth(), 1).getTime()) return;
      const withinEnd = (dt) => !endTs || dt.getTime() <= endTs;
      const extra = { isRecurring: true, originalId: r.id, cardId: r.cardId || null, recStart: start.getTime(), recEnd: endTs };

      const freq = r.frequency || 'monthly';
      const label = freq === 'weekly' ? 'Semanal' : freq === 'yearly' ? 'Anual' : 'Mensal';

      if (freq === 'monthly') {
        const d = r.day > daysInCurrentMonth ? daysInCurrentMonth : r.day;
        const recDate = new Date(currentMonth.getFullYear(), currentMonth.getMonth(), d);
        if (recDate >= start && withinEnd(recDate)) {
          recurringTxs.push({ id: `rec-${r.id}-${monthStr}`, title: `${r.title} (${label})`, amount: r.amount, type: r.type || 'expense', categoryId: r.categoryId, createdAt: recDate.getTime(), ...extra });
        }
      } else if (freq === 'yearly') {
        if (currentMonth.getMonth() === (r.month - 1)) {
          const recDate = new Date(currentMonth.getFullYear(), r.month - 1, r.day);
          if (recDate >= start && withinEnd(recDate)) {
            recurringTxs.push({ id: `rec-${r.id}-${currentMonth.getFullYear()}`, title: `${r.title} (${label})`, amount: r.amount, type: r.type || 'expense', categoryId: r.categoryId, createdAt: recDate.getTime(), ...extra });
          }
        }
      } else if (freq === 'weekly') {
        for (let day = 1; day <= daysInCurrentMonth; day++) {
          const checkDate = new Date(currentMonth.getFullYear(), currentMonth.getMonth(), day);
          if (checkDate.getDay() === r.dayOfWeek && checkDate >= start && withinEnd(checkDate)) {
            recurringTxs.push({ id: `rec-${r.id}-${monthStr}-${day}`, title: `${r.title} (${label})`, amount: r.amount, type: r.type || 'expense', categoryId: r.categoryId, createdAt: checkDate.getTime(), ...extra });
          }
        }
      }
    });

    return [...normalTxs, ...recurringTxs].sort((a, b) => b.createdAt - a.createdAt);
  }, [transactions, recurring, currentMonth]);

  const monthlyTotals = useMemo(() => {
    let income = 0, expense = 0;
    for (const t of allMonthTransactions) {
      if (t.type === 'income') income += t.amount; else expense += t.amount;
    }
    return { income, expense };
  }, [allMonthTransactions]);

  const endOfViewedMonth = new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 0, 23, 59, 59).getTime();
  const cumulativeBalance = useMemo(
    () => computeCumulative(transactions, recurring, endOfViewedMonth, () => true, () => true),
    [transactions, recurring, endOfViewedMonth]
  );

  // Quanto cada cartão precisa de ter no mês que estás a ver (soma dos débitos fixos desse mês)
  const cardNeeds = useMemo(() => {
    const map = {};
    cards.forEach((c) => { map[c.id] = 0; });
    allMonthTransactions.forEach((t) => {
      if (t.isRecurring && t.type !== 'income' && t.cardId && map[t.cardId] !== undefined) map[t.cardId] += t.amount;
    });
    return map;
  }, [cards, allMonthTransactions]);
  const cardNeedsTotal = Object.values(cardNeeds).reduce((sum, v) => sum + v, 0);
  const cardById = useMemo(() => Object.fromEntries(cards.map((c) => [c.id, c])), [cards]);

  // Despesas fixas que entram no mês do plano, por cartão (só conta o que realmente acontece nesse mês)
  const fixedByCard = useMemo(() => {
    const map = {};
    const items = [];
    let unassigned = 0, total = 0, count = 0;
    recurring.forEach((r) => {
      if (r.type !== 'expense') return;
      const amt = fixedInMonth(r, planYear, planMonth);
      if (amt <= 0) return;
      total += amt; count++;
      const hasCard = !!(r.cardId && cardById[r.cardId]);
      if (hasCard) map[r.cardId] = (map[r.cardId] || 0) + amt;
      else unassigned += amt;
      const freq = r.frequency || 'monthly';
      const n = Math.round(amt / r.amount);
      items.push({
        id: r.id, title: r.title, amount: amt, cardId: hasCard ? r.cardId : null,
        when: freq === 'weekly' ? `${n}× no mês` : freq === 'yearly' ? `dia ${r.day}/${r.month}` : `dia ${r.day}`,
        sortDay: freq === 'weekly' ? 99 : (r.day || 99),
      });
    });
    return { map, unassigned, total, count, items };
  }, [recurring, cardById, planYear, planMonth]);

  // Dívidas por pessoa: o que devo e o que me devem (fixos com pessoa + dívidas livres)
  const debtsData = useMemo(() => {
    const groups = { owe: {}, owed: {} };
    const ensure = (dir, person) => {
      const key = person.toLowerCase();
      const g = groups[dir][key] || (groups[dir][key] = { name: person, items: [], free: [], remaining: 0, noEnd: 0, settled: true });
      // Se o mesmo nome foi escrito de duas maneiras, fica a versão com maiúscula ("João" em vez de "joão")
      if (g.name[0] === g.name[0].toLowerCase() && person[0] !== person[0].toLowerCase()) g.name = person;
      return g;
    };
    recurring.forEach((r) => {
      const person = (r.person || '').trim();
      if (!person) return;
      const st = getFixedStatus(r);
      const g = ensure((r.type || 'expense') === 'income' ? 'owed' : 'owe', person);
      g.items.push({ r, st });
      if (st.state !== 'finished') {
        g.settled = false;
        if (st.endTs) g.remaining += st.remainingTotal || 0;
        else g.noEnd += fixedMonthlyAmount(r);
      }
    });
    debts.forEach((d) => {
      const person = (d.person || '').trim();
      if (!person) return;
      const g = ensure(d.direction === 'owed' ? 'owed' : 'owe', person);
      g.free.push(d);
      const rem = debtRemaining(d);
      if (rem > 0.004) { g.settled = false; g.remaining += rem; }
    });
    const toList = (obj) => Object.values(obj).sort((a, b) => (Number(a.settled) - Number(b.settled)) || (b.remaining - a.remaining) || a.name.localeCompare(b.name));
    const owe = toList(groups.owe), owed = toList(groups.owed);
    return {
      owe, owed,
      oweTotal: owe.reduce((sum, g) => sum + g.remaining, 0),
      owedTotal: owed.reduce((sum, g) => sum + g.remaining, 0),
      count: new Set([...owe.map((g) => g.name.toLowerCase()), ...owed.map((g) => g.name.toLowerCase())]).size,
    };
  }, [recurring, debts]);

  // Lembretes de dívidas que já chegaram (hoje ou em atraso)
  const endOfToday = new Date(new Date().setHours(23, 59, 59, 999)).getTime();
  const dueReminders = debts.filter((d) => d.reminderTs && d.reminderTs <= endOfToday && debtRemaining(d) > 0.004);

  // Simulação ao vivo: valor total da dívida dividido pelas prestações entre a data inicial e a final
  const recSim = useMemo(() => {
    if (recAmountMode !== 'total') return null;
    const total = toNum(recAmount);
    if (!total || total <= 0) return { hint: 'Escreve o valor total da dívida' };
    let day = 1, month = 1;
    if (recFrequency === 'monthly') {
      day = parseInt(recDay, 10);
      if (isNaN(day) || day < 1 || day > 31) return { hint: 'Indica o dia de ocorrência' };
    } else if (recFrequency === 'yearly') {
      day = parseInt(recDay, 10); month = parseInt(recMonth, 10);
      if (isNaN(day) || day < 1 || day > 31 || isNaN(month) || month < 1 || month > 12) return { hint: 'Indica o dia e o mês' };
    }
    const sp = parseDateInput(recStartDate);
    const ep = parseDateInput(recEndDate);
    if (!sp.ok || !ep.ok) return { hint: 'Data inválida (DD/MM/AAAA)' };
    if (ep.ts === null) return { hint: 'Escolhe a data final para ver a simulação' };
    const startTs = sp.ts ?? new Date(new Date().setHours(0, 0, 0, 0)).getTime();
    const endTs = ep.ts + (24 * 60 * 60 * 1000 - 1000);
    if (endTs < startTs) return { hint: 'A data final tem de ser depois da inicial' };
    const n = countFixedBetween({ frequency: recFrequency, day, month, dayOfWeek: recWeekDay }, startTs, endTs);
    if (n < 1) return { hint: 'Entre estas datas não há nenhuma prestação' };
    return { n, per: total / n, total, startTs, endTs };
  }, [recAmountMode, recAmount, recFrequency, recDay, recMonth, recWeekDay, recStartDate, recEndDate]);

  const fixedListData = useMemo(() => {
    const rank = { active: 0, upcoming: 1, finished: 2 };
    const items = recurring
      .filter((r) => (r.type || 'expense') === fixedListTab)
      .map((r) => ({ r, st: getFixedStatus(r) }));
    items.sort((a, b) => (rank[a.st.state] - rank[b.st.state]) || ((a.st.endTs ?? 9e15) - (b.st.endTs ?? 9e15)) || String(a.r.title).localeCompare(String(b.r.title)));
    const monthly = items.filter((i) => i.st.state === 'active').reduce((sum, i) => sum + fixedMonthlyAmount(i.r), 0);
    const left = items.filter((i) => i.st.state !== 'finished').reduce((sum, i) => sum + (i.st.remainingTotal || 0), 0);
    const hasEnding = items.some((i) => i.st.state !== 'finished' && i.st.endTs);
    return { items, monthly, left, hasEnding };
  }, [recurring, fixedListTab]);

  const transactionsByDay = useMemo(() => {
    const map = {};
    allMonthTransactions.forEach(t => {
      const day = new Date(t.createdAt).getDate();
      if (!map[day]) map[day] = { income: 0, expense: 0 };
      if (t.type === 'income') map[day].income += t.amount;
      else map[day].expense += t.amount;
    });
    return map;
  }, [allMonthTransactions]);

  const dayTransactions = useMemo(() => {
    if (!selectedDay) return [];
    return allMonthTransactions.filter(t => new Date(t.createdAt).getDate() === selectedDay);
  }, [allMonthTransactions, selectedDay]);

  const categoryById = useMemo(() => {
    const m = {};
    for (const c of categories) m[c.id] = c;
    return m;
  }, [categories]);

  const parsedIncome = parseFloat(budgetIncome.replace(',', '.')) || 0;
  const baseForBudget = Math.max(0, budgetDeductFixed ? parsedIncome - fixedByCard.total : parsedIncome);
  const totalPercUsed = budgetCats.reduce((sum, c) => sum + c.percent, 0);
  
  const getBudgetColor = (c) => {
    if (c.themeColorKey && COLORS[c.themeColorKey]) return COLORS[c.themeColorKey];
    return c.customColor || COLORS.primary;
  };

  const addBudgetCategory = () => {
    if (budgetCats.length >= 6) return;
    const customColor = EXTRA_BUDGET_COLORS[(budgetCats.length - 3) % EXTRA_BUDGET_COLORS.length];
    setBudgetCats([...budgetCats, {
      id: `bcat-${Date.now()}`,
      name: `Nova divisão`,
      percent: 0,
      customColor: customColor,
      isDeletable: true
    }]);
  };

  const removeBudgetCategory = (id) => {
    setBudgetCats(budgetCats.filter(c => c.id !== id));
  };

  const updateBudgetCategoryName = (id, newName) => {
    setBudgetCats(budgetCats.map(c => c.id === id ? { ...c, name: newName } : c));
  };

  const planMonthLabel = `${MONTH_NAMES[planMonth]} ${planYear}`;
  const planMonthLower = MONTH_NAMES[planMonth].toLowerCase();
  const planMonthKey = `${planYear}-${String(planMonth + 1).padStart(2, '0')}`;
  const isPlanCurrentMonth = planYear === new Date().getFullYear() && planMonth === new Date().getMonth();
  const shiftPlanMonth = (delta) => {
    const d = new Date(planYear, planMonth + delta, 1);
    setPlanYear(d.getFullYear());
    setPlanMonth(d.getMonth());
  };
  const resetPlanMonth = () => { setPlanYear(new Date().getFullYear()); setPlanMonth(new Date().getMonth()); };

  const setBudgetCardId = (divisionId, cardId) => {
    setBudgetCats(budgetCats.map((c) => (c.id === divisionId ? { ...c, cardId: cardId || null } : c)));
  };

  const greenText = isDarkMode ? COLORS.income : COLORS.primary;

  // Quanto enviar para cada cartão: partes das divisões + (se abatidos) as despesas fixas desse cartão
  const planCardSummary = cards
    .map((c) => {
      const alloc = budgetCats.filter((b) => b.cardId === c.id).reduce((sum, b) => sum + (baseForBudget * b.percent) / 100, 0);
      const need = budgetDeductFixed ? (fixedByCard.map[c.id] || 0) : 0;
      return { id: c.id, name: c.name, color: c.color, alloc, need, total: alloc + need };
    })
    .filter((r) => r.total > 0.004);
  const planUnassigned = planCardSummary.length > 0
    ? budgetCats.filter((b) => !cardById[b.cardId]).reduce((sum, b) => sum + (baseForBudget * b.percent) / 100, 0) + (budgetDeductFixed ? fixedByCard.unassigned : 0)
    : 0;

  // Gráfico: com "abater despesas fixas" ativo, os fixos aparecem como primeiro bloco (dividido por cartão)
  const planFixedShown = budgetDeductFixed && fixedByCard.total > 0 && parsedIncome > 0;
  const planFixedOverIncome = planFixedShown && fixedByCard.total > parsedIncome;
  const planFixedSegs = planFixedShown
    ? [
        ...cards.filter((c) => (fixedByCard.map[c.id] || 0) > 0.004).map((c) => ({ key: c.id, name: c.name, color: c.color, amount: fixedByCard.map[c.id] })),
        ...(fixedByCard.unassigned > 0.004 ? [{ key: 'none', name: 'Sem cartão', color: COLORS.textSecondary, amount: fixedByCard.unassigned }] : []),
      ]
    : [];
  const planDivFlex = (c) => (planFixedShown ? baseForBudget : baseForBudget > 0 ? baseForBudget : 100) * c.percent / 100;

  // "Concluído": guarda o plano no histórico (um por mês; se já existir, é atualizado)
  const concludePlan = () => {
    if (!(parsedIncome > 0)) { showSnackbar('Indica o rendimento mensal para guardar o plano', 'error'); return; }
    Keyboard.dismiss();
    const monthKey = `${planYear}-${String(planMonth + 1).padStart(2, '0')}`;
    const entry = {
      id: `plan-${Date.now()}`, monthKey, monthLabel: planMonthLabel, createdAt: Date.now(),
      income: parsedIncome, deductFixed: budgetDeductFixed, fixedTotal: budgetDeductFixed ? fixedByCard.total : 0, base: baseForBudget,
      divisions: budgetCats.map((c) => {
        const card = cardById[c.cardId];
        return { name: c.name, percent: c.percent, color: getBudgetColor(c), amount: (baseForBudget * c.percent) / 100, cardName: card ? card.name : null, cardColor: card ? card.color : null };
      }),
      cards: planCardSummary.map((r) => ({ id: r.id, name: r.name, color: r.color, alloc: r.alloc, need: r.need, total: r.total })),
    };
    const existed = budgetHistory.some((h) => h.monthKey === monthKey);
    setBudgetHistory((prev) => [entry, ...prev.filter((h) => h.monthKey !== monthKey)].sort((a, b) => b.monthKey.localeCompare(a.monthKey)));
    setBudgetModalOpen(false);
    showSnackbar(existed ? `Plano de ${planMonthLabel} atualizado no histórico!` : `Plano de ${planMonthLabel} guardado no histórico!`);
  };

  // Marca / desmarca "já transferi para este cartão" (guardado por mês)
  const toggleTransfer = (monthKey, key) => {
    setPlanTransfers((prev) => {
      const month = { ...(prev[monthKey] || {}) };
      if (month[key]) delete month[key]; else month[key] = true;
      const next = { ...prev };
      if (Object.keys(month).length) next[monthKey] = month; else delete next[monthKey];
      return next;
    });
  };

  const deletePlan = (id) => {
    // Dois toques: o primeiro pede confirmação
    if (planDeleteArmed !== id) { setPlanDeleteArmed(id); return; }
    setBudgetHistory((prev) => prev.filter((h) => h.id !== id));
    setPlanDeleteArmed(null);
  };

  const openPercentagePicker = (id) => {
    Keyboard.dismiss();
    setTimeout(() => {
      setActivePercCatId(id);
      setPercPickerOpen(true);
    }, 100);
  };

  const selectPercentage = (val) => {
    setBudgetCats(budgetCats.map(c => c.id === activePercCatId ? { ...c, percent: val } : c));
    setPercPickerOpen(false);
  };

  const activePickerMaxAllowed = useMemo(() => {
    if (!activePercCatId) return 100;
    const otherTotal = budgetCats.filter(c => c.id !== activePercCatId).reduce((sum, c) => sum + c.percent, 0);
    return Math.max(0, 100 - otherTotal);
  }, [activePercCatId, budgetCats]);

  const pickerOptions = useMemo(() => {
    return Array.from({ length: activePickerMaxAllowed + 1 }, (_, i) => i);
  }, [activePickerMaxAllowed]);

  const fuelCalc = useMemo(() => {
    const km0 = toNum(fuel.initialKm);
    const refs = fuel.refuels || [];
    const lastRef = [...refs].reverse().find((r) => r.km);
    const lastRefKm = lastRef ? lastRef.km : null;
    const kmEnd = toNum(fuelEndKm) ?? lastRefKm;
    const totalSpent = refs.reduce((sum, r) => sum + r.amount, 0);
    const totalLiters = refs.reduce((sum, r) => sum + (r.price > 0 ? r.amount / r.price : 0), 0);
    const base = { refuelCount: refs.length, totalSpent, totalLiters, lastRefKm };

    if (km0 === null) return { ...base, error: 'Indica os km iniciais do carro.' };
    if (!refs.length) return { ...base, error: 'Regista pelo menos um abastecimento.' };
    if (kmEnd === null) return { ...base, error: 'Indica os km finais para ver o cálculo.' };
    if (kmEnd <= km0) return { ...base, error: `Os km finais têm de ser superiores a ${km0}.` };

    const km = kmEnd - km0;
    let days = null;
    const sd = parseDateInput(fuel.initialDate), ed = parseDateInput(fuelEndDate);
    if (sd.ok && ed.ok && sd.ts && ed.ts && ed.ts >= sd.ts) {
      days = Math.round((ed.ts - sd.ts) / (24 * 60 * 60 * 1000)) + 1;
    }
    const perDay = days ? totalSpent / days : null;
    return {
      ...base, km, km0, kmEnd, days, perDay,
      cost: totalSpent,
      liters: totalLiters,
      consumption: (totalLiters / km) * 100,
      costPerKm: totalSpent / km,
      avgPrice: totalLiters > 0 ? totalSpent / totalLiters : null,
      kmDay: days ? km / days : null,
      perMonth: perDay !== null ? perDay * (365 / 12) : null,
    };
  }, [fuel, fuelEndKm, fuelEndDate]);

  const fuelCalcValid = !!fuelCalc && !fuelCalc.error;

  // Consumo exato dos depósitos cheios e média dos últimos meses
  const fullTank = useMemo(() => computeFullTankConsumption(fuel.refuels), [fuel.refuels]);
  const histAvg = useMemo(() => computeHistoryAverage(fuel.history, 3), [fuel.history]);
  const fmt1 = (v) => v.toFixed(1).replace('.', ',');
  // Consumo de referência: primeiro o dos depósitos cheios, depois a média do histórico
  const fuelRefCons = fullTank ? { cons: fullTank.cons, source: 'full' } : histAvg ? { cons: histAvg.cons, source: 'hist' } : null;
  let fuelEst = null, fuelWarn = null;
  if (fuelCalcValid && fuelRefCons) {
    const avgP = fuelCalc.avgPrice || toNum(fuel.price);
    if (avgP) fuelEst = { cost: (fuelCalc.km * fuelRefCons.cons / 100) * avgP, avgP };
    const dev = (fuelCalc.consumption - fuelRefCons.cons) / fuelRefCons.cons;
    if (Math.abs(dev) > 0.15) {
      fuelWarn = `O consumo deste mês (${fmt1(fuelCalc.consumption)} L/100 km) está ${Math.round(Math.abs(dev) * 100)}% ${dev > 0 ? 'acima' : 'abaixo'} do normal (${fmt1(fuelRefCons.cons)}). Pode estar influenciado pelo nível do depósito no início ou no fim do mês.`;
    }
  }

  // Prévia ao vivo: gastos feitos até agora (antes de concluir o mês)
  const fuelSoFar = useMemo(() => {
    const refs = fuel.refuels || [];
    if (!refs.length) return null;
    const spent = refs.reduce((sum, r) => sum + r.amount, 0);
    const liters = refs.reduce((sum, r) => sum + (r.price > 0 ? r.amount / r.price : 0), 0);
    const km0 = toNum(fuel.initialKm);
    const lastRef = [...refs].reverse().find((r) => r.km);
    const kmLast = toNum(fuelEndKm) ?? (lastRef ? lastRef.km : null);
    let km = null, consumption = null, costPerKm = null;
    if (km0 !== null && kmLast !== null && kmLast > km0) { km = kmLast - km0; consumption = (liters / km) * 100; costPerKm = spent / km; }
    const sd = parseDateInput(fuel.initialDate);
    let days = null, perDay = null, projection = null;
    if (sd.ok && sd.ts) {
      days = Math.max(1, Math.round((Date.now() - sd.ts) / (24 * 60 * 60 * 1000)) + 1);
      perDay = spent / days;
      if (days >= 7) projection = perDay * (365 / 12);
    }
    return { count: refs.length, spent, liters, avgPrice: liters > 0 ? spent / liters : null, km, consumption, costPerKm, days, perDay, projection };
  }, [fuel, fuelEndKm]);

  // Para cada abastecimento: km feitos desde o anterior e consumo entre os dois
  const fuelRefuelRows = useMemo(() => {
    let lastKm = toNum(fuel.initialKm);
    let cum = 0;
    return (fuel.refuels || []).map((r, i) => {
      const liters = r.price > 0 ? r.amount / r.price : 0;
      const prevKm = lastKm;
      let dist = null, cons = null;
      if (r.km && lastKm !== null && r.km > lastKm) { dist = r.km - lastKm; cons = (liters / dist) * 100; }
      if (r.km) lastKm = r.km;
      cum += r.amount;
      return { ...r, liters, dist, cons, prevKm, cum, index: i + 1 };
    });
  }, [fuel.refuels, fuel.initialKm]);

  // Viagem rápida: só 3 dados (km, L/100km do computador de bordo, €/L)
  const tripCalc = useMemo(() => {
    const km = toNum(tripKm), cons = toNum(tripCons), price = toNum(fuel.price);
    if (!km || km <= 0 || !cons || cons <= 0 || !price || price <= 0) return null;
    const liters = (km * cons) / 100;
    const cost = liters * price;
    return { km, consumption: cons, price, liters, cost, costPerKm: cost / km };
  }, [tripKm, tripCons, fuel.price]);

  const activeFuel = fuelTab === 'trip' ? tripCalc : (fuelCalcValid ? fuelCalc : null);

  const openFuelModal = () => {
    setRefuelAmount('');
    setRefuelKm('');
    setRefuelFull(false);
    setRefuelDateStr(formatDateOnly(Date.now()));
    setFuelEndKm('');
    setTripKm('');
    setTripCons('');
    setFuelEndDate(formatDateOnly(Date.now()));
    setFuelModalOpen(true);
  };
  const updateFuel = (patch) => setFuel((prev) => ({ ...prev, ...patch }));
  const onInitialKmChange = (v) => setFuel((prev) => ({ ...prev, initialKm: v, initialDate: prev.initialDate || (v.trim() ? formatDateOnly(Date.now()) : '') }));

  const addRefuel = () => {
    Keyboard.dismiss();
    const amount = toNum(refuelAmount);
    const price = toNum(fuel.price);
    if (!amount || amount <= 0) { showSnackbar('Indica o valor pago', 'error'); return; }
    if (!price || price <= 0) { showSnackbar('Indica o preço por litro', 'error'); return; }
    let km = null;
    if (refuelKm.trim() !== '') {
      km = toNum(refuelKm);
      if (!km || km <= 0) { showSnackbar('Indica os km do carro (só números)', 'error'); return; }
      const known = Math.max(toNum(fuel.initialKm) || 0, ...(fuel.refuels || []).map((r) => r.km || 0));
      if (known > 0 && km <= known) { showSnackbar(`Os km têm de ser superiores a ${formatKm(known)}`, 'error'); return; }
    }
    const day = parseDateInput(refuelDateStr);
    if (!day.ok || !day.ts) { showSnackbar('Escolhe o dia do abastecimento', 'error'); return; }
    const chosen = new Date(day.ts);
    const today = new Date();
    const isToday = chosen.getFullYear() === today.getFullYear() && chosen.getMonth() === today.getMonth() && chosen.getDate() === today.getDate();
    const dateTs = isToday ? Date.now() : new Date(chosen.getFullYear(), chosen.getMonth(), chosen.getDate(), 12, 0, 0).getTime();
    const rec = { id: `fuel-${Date.now()}`, date: dateTs, dateOnly: !isToday, amount, price, km, full: refuelFull };
    setFuel((prev) => ({ ...prev, refuels: [...prev.refuels, rec].sort((x, y) => x.date - y.date) }));
    setRefuelAmount('');
    setRefuelKm('');
    setRefuelFull(false);
    setRefuelDateStr(formatDateOnly(Date.now()));
    showSnackbar('Abastecimento registado!');
  };

  const removeRefuel = (id) => { setFuel((prev) => ({ ...prev, refuels: prev.refuels.filter((r) => r.id !== id) })); showSnackbar('Abastecimento removido.', 'error'); };
  const removeFuelRecord = (id) => { setFuel((prev) => ({ ...prev, history: (prev.history || []).filter((h) => h.id !== id) })); showSnackbar('Registo removido.', 'error'); };

  const getPickerValue = (target) => {
    switch (target) {
      case 'initial': return fuel.initialDate;
      case 'end': return fuelEndDate;
      case 'editStart': return editStartStr;
      case 'editEnd': return editEndStr;
      case 'recStart': return recStartDate;
      case 'recEnd': return recEndDate;
      case 'txDate': return txDateStr;
      case 'refuel': return refuelDateStr;
      case 'debtDate': return debtDateStr;
      case 'debtReminder': return debtReminderStr;
      case 'payDate': return payDateStr;
      default: return '';
    }
  };

  const openDatePicker = (target) => {
    Keyboard.dismiss();
    const current = parseDateInput(getPickerValue(target));
    const base = current.ok && current.ts ? new Date(current.ts) : new Date();
    setPickerTarget(target);
    setPickerSelected(current.ok && current.ts ? current.ts : null);
    setPickerMonth(new Date(base.getFullYear(), base.getMonth(), 1));
    setPickerOpen(true);
  };

  const applyPickedDate = (ts) => {
    const str = ts === null ? '' : formatDateOnly(ts);
    switch (pickerTarget) {
      case 'initial': updateFuel({ initialDate: str }); break;
      case 'end': setFuelEndDate(str); break;
      case 'editStart': setEditStartStr(str); break;
      case 'editEnd': setEditEndStr(str); break;
      case 'recStart': setRecStartDate(str); break;
      case 'recEnd': setRecEndDate(str); break;
      case 'txDate': setTxDateStr(str); break;
      case 'refuel': if (str) setRefuelDateStr(str); break;
      case 'debtDate': if (str) setDebtDateStr(str); break;
      case 'debtReminder': setDebtReminderStr(str); break;
      case 'payDate': if (str) setPayDateStr(str); break;
    }
    setPickerOpen(false);
  };

  const handleFuelDone = () => {
    Keyboard.dismiss();
    if (fuelTab !== 'history' && activeFuel) {
      setFuelRecName('');
      setFuelAddExpense(false);
      setSaveFuelOpen(true);
    } else {
      setFuelModalOpen(false);
    }
  };

  const saveFuelRecord = () => {
    if (!activeFuel) return;
    const c = activeFuel;
    const isTrip = fuelTab === 'trip';
    const name = fuelRecName.trim() || (isTrip ? 'Viagem' : 'Gasto mensal');
    if (isTrip) {
      const record = {
        id: `fuelrec-${Date.now()}`, name, mode: 'trip', createdAt: Date.now(),
        km: c.km, liters: c.liters, cost: c.cost, consumption: c.consumption, costPerKm: c.costPerKm, price: c.price,
      };
      setFuel((prev) => ({ ...prev, history: [record, ...(prev.history || [])] }));
      setTripKm('');
      setTripCons('');
    } else {
      const record = {
        id: `fuelrec-${Date.now()}`, name, mode: fuelTab, createdAt: Date.now(), fuelType: fuel.type,
        startKm: c.km0, endKm: c.kmEnd, startDate: fuel.initialDate, endDate: fuelEndDate,
        km: c.km, liters: c.liters, cost: c.cost, consumption: c.consumption, costPerKm: c.costPerKm,
        days: c.days, perDay: c.perDay, perMonth: c.perMonth, refuelCount: c.refuelCount,
        price: c.liters > 0 ? c.cost / c.liters : null,
        fullCons: fullTank ? fullTank.cons : null,
        refuels: (fuel.refuels || []).map((r) => ({ id: r.id, date: r.date, dateOnly: !!r.dateOnly, amount: r.amount, price: r.price, km: r.km || null, full: !!r.full })),
      };
      setFuel((prev) => ({ ...prev, history: [record, ...(prev.history || [])], refuels: [], initialKm: String(c.kmEnd), initialDate: fuelEndDate || prev.initialDate }));
      setFuelEndKm('');
    }
    if (fuelAddExpense) {
      const cat = categoryById['cat-transport'] ?? categories[0];
      setTransactions((prev) => [{ id: `tx-${Date.now()}`, title: name, amount: c.cost, type: 'expense', categoryId: cat?.id ?? '', createdAt: Date.now() }, ...prev]);
    }
    setSaveFuelOpen(false);
    setFuelModalOpen(false);
    showSnackbar('Registo guardado no histórico!');
  };

  const startEditDates = (t) => {
    setEditTxId(t.id);
    setEditStartStr(t.recStart ? formatDateOnly(t.recStart) : '');
    setEditEndStr(t.recEnd ? formatDateOnly(t.recEnd) : '');
  };

  const saveEditedDates = (t) => {
    Keyboard.dismiss();
    const sp = parseDateInput(editStartStr);
    const ep = parseDateInput(editEndStr);
    if (!sp.ok || !sp.ts) { showSnackbar('Data inicial inválida (DD/MM/AAAA)', 'error'); return; }
    if (!ep.ok) { showSnackbar('Data final inválida (DD/MM/AAAA)', 'error'); return; }
    const endTs = ep.ts !== null ? ep.ts + (24 * 60 * 60 * 1000 - 1000) : null;
    if (endTs !== null && endTs < sp.ts) { showSnackbar('A data final tem de ser depois da inicial', 'error'); return; }
    // Congela as datas originais para o saldo antes de alterar (só na primeira edição)
    setRecurring((prev) => prev.map((r) => r.id === t.originalId ? {
      ...r,
      balanceStart: r.balanceStart ?? (r.startDate || r.createdAt || 0),
      balanceEnd: r.balanceEnd !== undefined ? r.balanceEnd : (r.endDate ?? null),
      startDate: sp.ts,
      endDate: endTs,
    } : r));
    setEditTxId(null);
    showSnackbar('Datas atualizadas!');
  };

  // Mostra a dica da secção só na primeira vez; depois abre a secção normalmente
  const withTip = (key, action) => {
    if (seenTips[key]) { action(); return; }
    setActiveTip({ key, action });
  };
  const dismissTip = () => {
    if (!activeTip) return;
    const { key, action } = activeTip;
    setSeenTips((prev) => ({ ...prev, [key]: true }));
    setActiveTip(null);
    if (action) action();
  };
  const dismissGuide = () => {
    setGuideOpen(false);
    setSeenTips((prev) => ({ ...prev, welcome: true }));
  };

  const changeMonth = (offset) => setCurrentMonth(prev => new Date(prev.getFullYear(), prev.getMonth() + offset, 1));

  const openAddTx = (dateTs, type) => {
    const now = new Date();
    const viewingCurrent = now.getMonth() === currentMonth.getMonth() && now.getFullYear() === currentMonth.getFullYear();
    const defaultTs = typeof dateTs === 'number' ? dateTs : (viewingCurrent ? now.getTime() : currentMonth.getTime());
    setTxTitle(''); setTxAmount(''); setTxType(type === 'income' || type === 'expense' ? type : '');
    setTxCategoryId('');
    setTxDateStr(formatDateOnly(defaultTs));
    setTxCardId('');
    setTxModalOpen(true);
  };

  const openQuickCat = (target, extra = {}) => {
    Keyboard.dismiss();
    setQuickCatName('');
    setQuickCatIcon(ICON_OPTIONS[0]);
    setQuickCat({ target, ...extra });
  };

  const createQuickCat = () => {
    Keyboard.dismiss();
    const name = quickCatName.trim();
    if (!name) { showSnackbar('Dá um nome à categoria', 'error'); return; }
    if (categories.some((c) => c.name.trim().toLowerCase() === name.toLowerCase())) { showSnackbar('Já existe uma categoria com esse nome', 'error'); return; }
    const id = `cat-${Date.now()}`;
    setCategories((prev) => [...prev, { id, name, icon: quickCatIcon }]);
    if (quickCat?.target === 'tx') setTxCategoryId(id);
    else if (quickCat?.target === 'rec') setRecCategoryId(id);
    else if (quickCat?.target === 'edit') updateTransactionCategory(quickCat.txId, id, quickCat.isRecurring, quickCat.originalId);
    setQuickCat(null);
    showSnackbar('Categoria criada!');
  };

  // A partir de um dia do calendário: abre o formulário já com esse dia (e o tipo escolhido)
  const addTxForDay = (type) => {
    if (!selectedDay) return;
    const ts = new Date(currentMonth.getFullYear(), currentMonth.getMonth(), selectedDay, 12, 0, 0).getTime();
    setDayModalOpen(false);
    setTimeout(() => openAddTx(ts, type), 350);
  };
  const openAddRecurring = (fromList) => { setRecAmountMode('installment'); setRecPerson(''); setRecCalendar(false); setRecFromList(fromList === true); setRecTitle(''); setRecAmount(''); setRecDay('1'); setRecMonth(''); setRecWeekDay(1); setRecStartDate(formatDateOnly(Date.now())); setRecEndDate(''); setRecType(''); setRecFrequency('monthly'); setRecCategoryId(''); setRecCardId(''); setRecurringModalOpen(true); };
  const openAddGoal = () => { setGoalIdToEdit(null); setGoalTitle(''); setGoalAmount(''); setGoalMonth(''); setGoalYear(''); setGoalModalOpen(true); };
  const openEditGoal = (g) => { setGoalIdToEdit(g.id); setGoalTitle(g.title); setGoalAmount(g.targetAmount.toString().replace('.', ',')); setGoalMonth(g.targetMonth.toString()); setGoalYear(g.targetYear.toString()); setGoalModalOpen(true); };
  const openDayDetails = (day) => { setSelectedDay(day); setDayModalOpen(true); };

  const saveTransaction = () => {
    Keyboard.dismiss();
    if (!txType) { showSnackbar('Escolhe se é despesa ou ganho', 'error'); return; }
    const amountNum = parseFloat(txAmount.replace(',', '.'));
    if (isNaN(amountNum) || amountNum <= 0) { showSnackbar('Indica um valor válido', 'error'); return; }
    if (!txCategoryId) { showSnackbar('Escolhe uma categoria', 'error'); return; }
    const finalTitle = txTitle.trim() || categoryById[txCategoryId]?.name || 'Movimento';
    const parsedDay = parseDateInput(txDateStr);
    if (!parsedDay.ok || !parsedDay.ts) { showSnackbar('Escolhe o dia do movimento', 'error'); return; }
    const chosen = new Date(parsedDay.ts);
    const today = new Date();
    const isToday = chosen.getFullYear() === today.getFullYear() && chosen.getMonth() === today.getMonth() && chosen.getDate() === today.getDate();
    // Hoje guarda a hora real; outro dia fica só com a data (sem hora)
    const txDate = isToday ? Date.now() : new Date(chosen.getFullYear(), chosen.getMonth(), chosen.getDate(), 12, 0, 0).getTime();
    setTransactions((prev) => [{ id: `tx-${Date.now()}`, title: finalTitle, amount: amountNum, type: txType, categoryId: txCategoryId, createdAt: txDate, dateOnly: !isToday, cardId: txCardId || null }, ...prev]);
    if (chosen.getFullYear() !== currentMonth.getFullYear() || chosen.getMonth() !== currentMonth.getMonth()) {
      setCurrentMonth(new Date(chosen.getFullYear(), chosen.getMonth(), 1));
    }
    setTxModalOpen(false);
    showSnackbar(`${txType === 'income' ? 'Ganho registado' : 'Despesa registada'} em ${formatDateOnly(txDate).slice(0, 5)}!`);
  };

  const saveRecurring = () => {
    Keyboard.dismiss();
    if (!recType) { showSnackbar('Escolhe se é despesa ou ganho', 'error'); return; }
    if (!recCategoryId) { showSnackbar('Escolhe uma categoria', 'error'); return; }
    if (!recTitle.trim()) { showSnackbar('Indica uma descrição', 'error'); return; }
    let amountNum = parseFloat(recAmount.replace(',', '.'));
    if (isNaN(amountNum) || amountNum <= 0) { showSnackbar(recAmountMode === 'total' ? 'Indica o valor total da dívida' : 'Indica um valor válido', 'error'); return; }
    let finalDay = 1, finalMonth = 1, finalWeekDay = 1;
    if (recFrequency === 'monthly') { finalDay = parseInt(recDay, 10); if (isNaN(finalDay) || finalDay < 1 || finalDay > 31) { showSnackbar('Dia inválido', 'error'); return; } }
    else if (recFrequency === 'yearly') { finalDay = parseInt(recDay, 10); finalMonth = parseInt(recMonth, 10); if (isNaN(finalDay) || finalDay < 1 || finalDay > 31 || isNaN(finalMonth) || finalMonth < 1 || finalMonth > 12) { showSnackbar('Data inválida', 'error'); return; } }
    else if (recFrequency === 'weekly') { finalWeekDay = recWeekDay; }
    const startParsed = parseDateInput(recStartDate);
    const endParsed = parseDateInput(recEndDate);
    if (!startParsed.ok) { showSnackbar('Data inicial inválida (DD/MM/AAAA)', 'error'); return; }
    if (!endParsed.ok) { showSnackbar('Data final inválida (DD/MM/AAAA)', 'error'); return; }
    const startTs = startParsed.ts ?? new Date(new Date().setHours(0, 0, 0, 0)).getTime();
    const endTs = endParsed.ts !== null ? endParsed.ts + (24 * 60 * 60 * 1000 - 1000) : null;
    if (endTs !== null && endTs < startTs) { showSnackbar('A data final tem de ser depois da inicial', 'error'); return; }
    // Modo "total da dívida": divide o valor total pelo nº de prestações entre as duas datas
    let totalDebt = null, installments = null;
    if (recAmountMode === 'total') {
      if (endTs === null) { showSnackbar('Escolhe a data final para dividir o valor', 'error'); return; }
      const n = countFixedBetween({ frequency: recFrequency, day: finalDay, month: finalMonth, dayOfWeek: finalWeekDay }, startTs, endTs);
      if (n < 1) { showSnackbar('Entre as datas escolhidas não há nenhuma prestação', 'error'); return; }
      totalDebt = amountNum; installments = n; amountNum = totalDebt / n;
    }
    const newRec = { id: `rec-${Date.now()}`, title: recTitle.trim(), amount: amountNum, categoryId: recCategoryId, frequency: recFrequency, day: finalDay, month: finalMonth, dayOfWeek: finalWeekDay, type: recType, createdAt: Date.now(), startDate: startTs, endDate: endTs, balanceStart: startTs, balanceEnd: endTs, cardId: recCardId || null, person: recPerson.trim() || null, ...(totalDebt !== null ? { totalDebt, installments } : {}) };
    setRecurring((prev) => [newRec, ...prev]);
    setRecurringModalOpen(false); showSnackbar(totalDebt !== null ? `${installments} prestações de ${formatCurrency(amountNum)} guardadas!` : 'Movimento fixo guardado!');
    if (recCalendar) setTimeout(() => addFixedToCalendar(newRec), 700);
    if (recFromList) { setRecFromList(false); const savedType = recType; setTimeout(() => { setFixedListTab(savedType); setFixedListOpen(true); }, 400); }
  };

  // No iPhone, a partilha / seletor de ficheiros só abre depois do modal estar totalmente fechado.
  // Por isso a ação fica guardada e corre quando o modal termina de fechar (onDismiss), com um temporizador de segurança.
  const afterBackupCloseRef = useRef(null);
  const flushAfterBackupClose = () => {
    const fn = afterBackupCloseRef.current;
    afterBackupCloseRef.current = null;
    if (fn) setTimeout(fn, 150);
  };
  const runAfterBackupClose = (fn) => {
    afterBackupCloseRef.current = fn;
    setBackupOpen(false);
    setTimeout(flushAfterBackupClose, 900);
  };

  const doExport = async () => {
    const backup = { app: 'velyn', version: BACKUP_VERSION, exportedAt: new Date().toISOString(), data: { transactions, categories, recurring, goals, budgetCats, cards, budgetHistory, planTransfers, debts, fuel, isDarkMode, seenTips } };
    const json = JSON.stringify(backup, null, 2);
    const now = new Date();
    const name = `velyn-backup-${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}.json`;
    try {
      const uri = `${FileSystem.cacheDirectory}${name}`;
      await FileSystem.writeAsStringAsync(uri, json);
      if (Platform.OS === 'ios') {
        // No iPhone a partilha nativa do React Native aceita o ficheiro e abre sempre o menu (Guardar em Ficheiros, AirDrop...)
        const res = await Share.share({ url: uri, title: name });
        if (res && res.action === Share.sharedAction) showSnackbar('Cópia de segurança exportada!');
      } else if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(uri, { mimeType: 'application/json', dialogTitle: 'Guardar cópia de segurança do Velyn' });
      } else {
        await Share.share({ message: json, title: name });
      }
    } catch (e) {
      try { await Share.share({ message: json, title: name }); }
      catch (e2) { showSnackbar('Não foi possível exportar os dados', 'error'); }
    }
  };
  const exportBackup = () => runAfterBackupClose(doExport);

  const doImport = async () => {
    try {
      const res = await DocumentPicker.getDocumentAsync({ type: '*/*', copyToCacheDirectory: true, multiple: false });
      if (res.canceled || !res.assets || !res.assets.length) return;
      const text = await FileSystem.readAsStringAsync(res.assets[0].uri);
      const parsed = parseBackup(text);
      if (!parsed.ok) { showSnackbar(parsed.error, 'error'); return; }
      setImportPending(parsed);
    } catch (e) {
      showSnackbar('Não foi possível ler o ficheiro', 'error');
    }
  };
  const importBackup = () => runAfterBackupClose(doImport);

  const confirmImport = () => {
    if (!importPending) return;
    const d = importPending.data;
    setTransactions(d.transactions);
    setCategories(d.categories);
    setRecurring(d.recurring);
    setGoals(d.goals);
    setBudgetCats(d.budgetCats);
    setCards(d.cards);
    setBudgetHistory(d.budgetHistory);
    setPlanTransfers(d.planTransfers);
    setDebts(d.debts);
    setFuel({ ...DEFAULT_FUEL, ...d.fuel });
    setIsDarkMode(d.isDarkMode);
    setSeenTips({ ...d.seenTips, welcome: true });
    setImportPending(null);
    showSnackbar('Dados importados com sucesso!');
  };

  const openAddCard = () => {
    setCardEditId(null); setCardName(''); setCardColor(CARD_COLORS[cards.length % CARD_COLORS.length]); setCardDeleteArmed(false);
    setCardFormOpen(true);
  };
  const openEditCard = (c) => {
    setCardDetailId(null);
    setTimeout(() => {
      setCardEditId(c.id); setCardName(c.name); setCardColor(c.color); setCardDeleteArmed(false);
      setCardFormOpen(true);
    }, 350);
  };
  const saveCard = () => {
    Keyboard.dismiss();
    const name = cardName.trim();
    if (!name) { showSnackbar('Dá um nome ao cartão', 'error'); return; }
    if (cards.some((c) => c.id !== cardEditId && c.name.trim().toLowerCase() === name.toLowerCase())) { showSnackbar('Já tens um cartão com esse nome', 'error'); return; }
    if (cardEditId) setCards((prev) => prev.map((c) => (c.id === cardEditId ? { ...c, name, color: cardColor } : c)));
    else setCards((prev) => [...prev, { id: `card-${Date.now()}`, name, color: cardColor }]);
    setCardFormOpen(false);
    showSnackbar(cardEditId ? 'Cartão atualizado!' : 'Cartão adicionado!');
  };
  const deleteCard = () => {
    // Dois toques: o primeiro pede confirmação. Os movimentos ficam, só deixam de ter cartão.
    if (!cardDeleteArmed) { setCardDeleteArmed(true); return; }
    const id = cardEditId;
    setCards((prev) => prev.filter((c) => c.id !== id));
    setTransactions((prev) => prev.map((t) => (t.cardId === id ? { ...t, cardId: null } : t)));
    setRecurring((prev) => prev.map((r) => (r.cardId === id ? { ...r, cardId: null } : r)));
    setBudgetCats((prev) => prev.map((b) => (b.cardId === id ? { ...b, cardId: null } : b)));
    setCardFormOpen(false);
    showSnackbar('Cartão eliminado.');
  };
  const updateTransactionCard = (id, newCardId, isRecurring, originalId) => {
    const val = newCardId || null;
    if (isRecurring) { setRecurring((prev) => prev.map((r) => (r.id === originalId ? { ...r, cardId: val } : r))); showSnackbar(val ? 'Cartão do movimento fixo atualizado!' : 'Cartão removido do movimento fixo.'); }
    else { setTransactions((prev) => prev.map((t) => (t.id === id ? { ...t, cardId: val } : t))); showSnackbar(val ? 'Cartão do registo atualizado!' : 'Cartão removido do registo.'); }
  };

  // Cria um evento no Calendário do telemóvel, mensal (ou semanal/anual) até ao fim do fixo, com aviso na véspera e no dia
  const addFixedToCalendar = async (r) => {
    setCalBusy(r.id);
    try {
      const first = nextFixedDate(r);
      if (!first) { showSnackbar('Este fixo já não tem débitos futuros para lembrar', 'error'); return; }
      const perm = await Calendar.requestCalendarPermissionsAsync();
      if (perm.status !== 'granted') { showSnackbar('Sem permissão para o Calendário. Ativa-a nas Definições do iPhone.', 'error'); return; }
      let calendarId = null;
      if (Platform.OS === 'ios') {
        const def = await Calendar.getDefaultCalendarAsync();
        calendarId = def && def.id;
      }
      if (!calendarId) {
        const cals = await Calendar.getCalendarsAsync(Calendar.EntityTypes.EVENT);
        const usable = cals.find((x) => x.allowsModifications) || cals[0];
        calendarId = usable && usable.id;
      }
      if (!calendarId) { showSnackbar('Não encontrei nenhum calendário no telemóvel', 'error'); return; }
      const income = (r.type || 'expense') === 'income';
      const freqMap = { monthly: Calendar.Frequency.MONTHLY, weekly: Calendar.Frequency.WEEKLY, yearly: Calendar.Frequency.YEARLY };
      const rule = { frequency: freqMap[r.frequency || 'monthly'], interval: 1 };
      if (r.endDate) rule.endDate = new Date(r.endDate);
      const card = cardById[r.cardId];
      const notes = [
        card ? `${income ? 'Entra no' : 'Debita do'} cartão ${card.name}` : null,
        r.person ? (income ? `${r.person} deve-me` : `Devo a ${r.person}`) : null,
        'Criado pelo Velyn',
      ].filter(Boolean).join('\n');
      let timeZone;
      try { timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone; } catch (e) { timeZone = undefined; }
      const eventId = await Calendar.createEventAsync(calendarId, {
        title: `${income ? 'Receber' : 'Pagar'}: ${r.title} (${formatCurrency(r.amount)})`,
        startDate: first,
        endDate: new Date(first.getTime() + 30 * 60 * 1000),
        notes,
        alarms: [{ relativeOffset: -1440 }, { relativeOffset: 0 }],
        recurrenceRule: rule,
        ...(timeZone ? { timeZone } : {}),
      });
      setRecurring((prev) => prev.map((x) => (x.id === r.id ? { ...x, calEventId: eventId, calStartTs: first.getTime() } : x)));
      showSnackbar(r.endDate ? `Lembrete criado no Calendário até ${formatDateOnly(r.endDate)}!` : 'Lembrete criado no Calendário!');
    } catch (e) {
      showSnackbar('Não consegui criar o lembrete no Calendário', 'error');
    } finally {
      setCalBusy(null);
    }
  };

  const removeFixedFromCalendar = async (r) => {
    setCalBusy(r.id);
    try {
      await Calendar.requestCalendarPermissionsAsync();
      await Calendar.deleteEventAsync(r.calEventId, { futureEvents: true, instanceStartDate: new Date(r.calStartTs || Date.now()) });
    } catch (e) {
      // se o evento já tinha sido apagado no Calendário, só limpamos a marca aqui
    }
    setRecurring((prev) => prev.map((x) => (x.id === r.id ? { ...x, calEventId: null, calStartTs: null } : x)));
    setCalBusy(null);
    showSnackbar('Lembrete removido do Calendário.');
  };

  const onCalendarPress = (r) => {
    if (calBusy) return;
    if (!r.calEventId) { setCalRemoveArmed(null); addFixedToCalendar(r); return; }
    if (calRemoveArmed !== r.id) { setCalRemoveArmed(r.id); return; }
    setCalRemoveArmed(null);
    removeFixedFromCalendar(r);
  };

  const openPersonEdit = (r) => { setPersonEditText(r.person || ''); setPersonEdit({ id: r.id, income: (r.type || 'expense') === 'income' }); };
  const savePerson = () => {
    if (!personEdit) return;
    Keyboard.dismiss();
    const v = personEditText.trim();
    setRecurring((prev) => prev.map((r) => (r.id === personEdit.id ? { ...r, person: v || null } : r)));
    setPersonEdit(null);
    showSnackbar(v ? 'Guardado!' : 'Pessoa removida.');
  };

  const openDebtForm = (d) => {
    setDebtDeleteArmed(null);
    if (d) {
      setDebtEditId(d.id); setDebtDir(d.direction); setDebtPerson(d.person); setDebtTotal(String(d.total).replace('.', ','));
      setDebtDateStr(formatDateOnly(d.startTs || d.createdAt)); setDebtNote(d.note || ''); setDebtReminderStr(d.reminderTs ? formatDateOnly(d.reminderTs) : '');
    } else {
      setDebtEditId(null); setDebtDir(''); setDebtPerson(''); setDebtTotal(''); setDebtDateStr(formatDateOnly(Date.now())); setDebtNote(''); setDebtReminderStr('');
    }
    setDebtFormOpen(true);
  };
  const saveDebt = () => {
    Keyboard.dismiss();
    if (!debtDir) { showSnackbar('Escolhe se te devem ou se deves', 'error'); return; }
    const person = debtPerson.trim();
    if (!person) { showSnackbar('Indica o nome da pessoa', 'error'); return; }
    const total = parseFloat(debtTotal.replace(',', '.'));
    if (isNaN(total) || total <= 0) { showSnackbar('Indica o valor total da dívida', 'error'); return; }
    const day = parseDateInput(debtDateStr);
    if (!day.ok || !day.ts) { showSnackbar('Escolhe o dia do empréstimo', 'error'); return; }
    const rem = parseDateInput(debtReminderStr);
    if (!rem.ok) { showSnackbar('Data do lembrete inválida', 'error'); return; }
    const existing = debtEditId ? debts.find((x) => x.id === debtEditId) : null;
    if (existing && total < debtPaid(existing) - 0.005) { showSnackbar(`O total não pode ser menor do que já foi pago (${formatCurrency(debtPaid(existing))})`, 'error'); return; }
    const base = { direction: debtDir, person, total, startTs: day.ts, note: debtNote.trim(), reminderTs: rem.ts || null };
    if (existing) setDebts((prev) => prev.map((x) => (x.id === debtEditId ? { ...x, ...base } : x)));
    else setDebts((prev) => [{ id: `debt-${Date.now()}`, createdAt: Date.now(), payments: [], ...base }, ...prev]);
    setDebtFormOpen(false);
    showSnackbar(existing ? 'Dívida atualizada!' : 'Dívida registada!');
  };
  const deleteDebt = (id) => {
    // Dois toques. Os registos que já foram para o saldo ficam.
    if (debtDeleteArmed !== id) { setDebtDeleteArmed(id); return; }
    setDebts((prev) => prev.filter((x) => x.id !== id));
    setDebtDeleteArmed(null);
  };
  const clearDebtReminder = (id) => setDebts((prev) => prev.map((x) => (x.id === id ? { ...x, reminderTs: null } : x)));

  const openPay = (d) => { setPayAmount(''); setPayDateStr(formatDateOnly(Date.now())); setPayDeleteArmed(null); setPayDebtId(d.id); };
  const savePayment = () => {
    Keyboard.dismiss();
    const d = debts.find((x) => x.id === payDebtId);
    if (!d) return;
    const amount = parseFloat(payAmount.replace(',', '.'));
    if (isNaN(amount) || amount <= 0) { showSnackbar('Indica o valor do pagamento', 'error'); return; }
    const left = debtRemaining(d);
    if (amount > left + 0.005) { showSnackbar(`O pagamento é maior do que o que falta (${formatCurrency(left)})`, 'error'); return; }
    const day = parseDateInput(payDateStr);
    if (!day.ok || !day.ts) { showSnackbar('Escolhe o dia do pagamento', 'error'); return; }
    const chosen = new Date(day.ts);
    const today = new Date();
    const isToday = chosen.getFullYear() === today.getFullYear() && chosen.getMonth() === today.getMonth() && chosen.getDate() === today.getDate();
    const dateTs = isToday ? Date.now() : new Date(chosen.getFullYear(), chosen.getMonth(), chosen.getDate(), 12, 0, 0).getTime();
    const payment = { id: `pay-${Date.now()}`, amount, date: dateTs, dateOnly: !isToday };
    setDebts((prev) => prev.map((x) => (x.id === d.id ? { ...x, payments: [...(x.payments || []), payment] } : x)));
    setPayDebtId(null);
    // Pergunta se quer registar no saldo (ganho ou despesa)
    setAskCatId(''); setAskCardId('');
    setPayAsk({ debtId: d.id, paymentId: payment.id, amount, dateTs, dateOnly: !isToday, dir: d.direction, person: d.person });
  };
  const finishPayAsk = (register) => {
    if (!payAsk) return;
    if (register) {
      if (!askCatId) { showSnackbar('Escolhe uma categoria', 'error'); return; }
      const income = payAsk.dir === 'owed';
      const txId = `tx-${Date.now()}`;
      setTransactions((prev) => [{ id: txId, title: income ? `Pagamento de ${payAsk.person}` : `Pagamento a ${payAsk.person}`, amount: payAsk.amount, type: income ? 'income' : 'expense', categoryId: askCatId, createdAt: payAsk.dateTs, dateOnly: payAsk.dateOnly, cardId: askCardId || null, debtId: payAsk.debtId }, ...prev]);
      setDebts((prev) => prev.map((x) => (x.id === payAsk.debtId ? { ...x, payments: x.payments.map((q) => (q.id === payAsk.paymentId ? { ...q, txId } : q)) } : x)));
      showSnackbar(income ? 'Pagamento e ganho registados!' : 'Pagamento e despesa registados!');
    } else {
      showSnackbar('Pagamento registado!');
    }
    setPayAsk(null);
  };
  const deletePayment = (debtId, p) => {
    if (payDeleteArmed !== p.id) { setPayDeleteArmed(p.id); return; }
    setDebts((prev) => prev.map((x) => (x.id === debtId ? { ...x, payments: x.payments.filter((q) => q.id !== p.id) } : x)));
    if (p.txId) setTransactions((prev) => prev.filter((t) => t.id !== p.txId));
    setPayDeleteArmed(null);
  };

  const openFixedList = () => { setFixedDeleteArmed(null); setFixedListOpen(true); };
  const addFixedFromList = () => { setFixedListOpen(false); setTimeout(() => openAddRecurring(true), 350); };
  const deleteFixed = (id) => {
    // Dois toques: o primeiro pede confirmação, o segundo elimina
    if (fixedDeleteArmed !== id) { setFixedDeleteArmed(id); return; }
    setRecurring((prev) => prev.filter((r) => r.id !== id));
    setFixedDeleteArmed(null);
  };

  const saveGoal = () => {
    Keyboard.dismiss();
    const amountNum = parseFloat(goalAmount.replace(',', '.'));
    const mNum = parseInt(goalMonth, 10);
    const yNum = parseInt(goalYear, 10);
    const currentYear = new Date().getFullYear();
    if (!goalTitle.trim() || isNaN(amountNum) || amountNum <= 0 || isNaN(mNum) || mNum < 1 || mNum > 12 || isNaN(yNum) || yNum < currentYear) return;
    if (goalIdToEdit) { setGoals(prev => prev.map(g => g.id === goalIdToEdit ? { ...g, title: goalTitle.trim(), targetAmount: amountNum, targetMonth: mNum, targetYear: yNum } : g)); showSnackbar('Objetivo atualizado!'); }
    else { setGoals((prev) => [{ id: `goal-${Date.now()}`, title: goalTitle.trim(), targetAmount: amountNum, targetMonth: mNum, targetYear: yNum }, ...prev]); showSnackbar('Novo objetivo criado!'); }
    setGoalModalOpen(false);
  };

  const deleteTransaction = (id, isRecurring, originalId) => {
    if (isRecurring) { setRecurring(prev => prev.filter(r => r.id !== originalId)); }
    else { setTransactions((prev) => prev.filter((t) => t.id !== id)); }
    showSnackbar('Registo eliminado.', 'error');
  };

  const deleteGoal = (id) => { setGoals(prev => prev.filter(g => g.id !== id)); showSnackbar('Objetivo apagado.', 'error'); };

  const openCategoryManager = () => { setCatStep('list'); setNewCatName(''); setNewCatIcon(ICON_OPTIONS[0]); setCatManageOpen(true); };
  const startAddCategory = () => { setNewCatName(''); setNewCatIcon(ICON_OPTIONS[0]); setCatStep('name'); };
  const proceedToIcon = () => { if (!newCatName.trim()) return; setCatStep('icon'); };
  const confirmNewCategory = () => { setCategories((prev) => [...prev, { id: `cat-${Date.now()}`, name: newCatName.trim(), icon: newCatIcon }]); setCatStep('list'); setNewCatName(''); setNewCatIcon(ICON_OPTIONS[0]); showSnackbar('Categoria criada!'); };
  const removeCategory = (id) => { setCategories((prev) => prev.filter((c) => c.id !== id)); setTransactions((prev) => prev.filter((t) => t.categoryId !== id)); setRecurring((prev) => prev.filter((r) => r.categoryId !== id)); showSnackbar('Categoria removida.', 'error'); };
  const updateTransactionCategory = (id, newCatId, isRecurring, originalId) => {
    if (isRecurring) { setRecurring((prev) => prev.map((r) => r.id === originalId ? { ...r, categoryId: newCatId } : r)); showSnackbar('Categoria do movimento fixo atualizada!'); }
    else { setTransactions((prev) => prev.map((t) => t.id === id ? { ...t, categoryId: newCatId } : t)); showSnackbar('Categoria do registo atualizada!'); }
  };

  const renderGoalItem = (g) => {
    const now = new Date();
    const curMonth = now.getMonth() + 1;
    const curYear = now.getFullYear();
    let totalMonthsLeft = (g.targetYear - curYear) * 12 + (g.targetMonth - curMonth);
    if (totalMonthsLeft <= 0) totalMonthsLeft = 1;
    const monthlyEstimate = g.targetAmount / totalMonthsLeft;
    return (
      <View key={g.id} style={styles.goalCard}>
        <View style={styles.goalHeaderRow}>
          <View style={styles.goalTitleGroup}>
            <Ionicons name="ribbon-outline" size={20} color={COLORS.primary} />
            <Text style={styles.goalCardTitle}>{g.title}</Text>
          </View>
          <View style={{flexDirection: 'row', gap: 14, alignItems: 'center'}}>
            <TouchableOpacity onPress={() => openEditGoal(g)} hitSlop={10}><Ionicons name="pencil-outline" size={18} color={COLORS.primary} /></TouchableOpacity>
            <TouchableOpacity onPress={() => deleteGoal(g.id)} hitSlop={10}><Ionicons name="trash-outline" size={18} color={COLORS.expense} /></TouchableOpacity>
          </View>
        </View>
        <View style={styles.goalGrid}>
          <View><Text style={styles.goalLabel}>Objetivo Final</Text><Text style={styles.goalValue}>{formatCurrency(g.targetAmount)}</Text></View>
          <View style={{ alignItems: 'flex-end' }}><Text style={styles.goalLabel}>Prazo Estimado</Text><Text style={styles.goalValue}>{String(g.targetMonth).padStart(2, '0')}/{g.targetYear}</Text></View>
        </View>
        <View style={styles.goalBadge}>
          <Ionicons name="calculator" size={15} color={isDarkMode ? '#81C784' : COLORS.income} />
          <Text style={styles.goalBadgeText}>Deves retirar por mês: <Text style={styles.goalBadgeHighlight}>{formatCurrency(monthlyEstimate)}</Text></Text>
        </View>
      </View>
    );
  };

  const renderTransactionItem = (t) => {
    const cat = categoryById[t.categoryId];
    const isExpanded = expandedTxId === t.id;
    const recDef = t.isRecurring ? recurring.find((r) => r.id === t.originalId) : null;
    const remaining = recDef ? getRemainingInfo(recDef) : null;
    const editPreview = (() => {
      if (!recDef || editTxId !== t.id) return null;
      const sp = parseDateInput(editStartStr), ep = parseDateInput(editEndStr);
      if (!sp.ok || !sp.ts || !ep.ok || ep.ts === null) return null;
      return getRemainingInfo({ ...recDef, startDate: sp.ts, endDate: ep.ts + (24 * 60 * 60 * 1000 - 1000) });
    })();
    const remainingLabel = t.type === 'income' ? 'Falta receber' : 'Falta pagar';
    const renderRemaining = (info) => info ? (
      <View style={{ marginTop: 6 }}>
        <Text style={styles.detailsLabel}>{remainingLabel}</Text>
        <Text style={[styles.detailsValue, { color: t.type === 'income' ? COLORS.income : COLORS.expense, fontWeight: '700' }]}>{info.count === 0 ? 'Concluído' : formatCurrency(info.total)}</Text>
        <Text style={styles.detailsLabel}>{info.count} {info.count === 1 ? 'prestação' : 'prestações'}</Text>
      </View>
    ) : null;
    return (
      <View key={t.id} style={[styles.txItem, isExpanded && styles.txItemExpanded]}>
        <TouchableOpacity style={styles.txMainRow} onPress={() => setExpandedTxId(isExpanded ? null : t.id)} activeOpacity={0.7}>
          <View style={[styles.txIcon, { backgroundColor: t.type === 'income' ? (isDarkMode ? '#233324' : '#E8F0E9') : (isDarkMode ? '#3D251D' : '#FBEAE1') }]}>
            <Ionicons name={cat?.icon ?? 'folder-outline'} size={22} color={t.type === 'income' ? COLORS.income : COLORS.expense} />
          </View>
          <View style={styles.txInfo}>
            <Text style={styles.txTitle} numberOfLines={isExpanded ? undefined : 1}>{t.title}</Text>
            <Text style={styles.txSub} numberOfLines={1}>{cat?.name ?? 'Sem categoria'}</Text>
          </View>
          <View style={styles.txRight}>
            <Text style={[styles.txAmount, { color: t.type === 'income' ? COLORS.income : COLORS.expense }]}>{t.type === 'income' ? '+' : '-'}{formatCurrency(t.amount)}</Text>
            {!isExpanded && <Ionicons name="chevron-down-outline" size={16} color={COLORS.textSecondary} style={{ marginTop: 4 }} />}
          </View>
        </TouchableOpacity>
        {isExpanded && (
          <View style={styles.txDetailsTab}>
            <View style={styles.detailsDivider} />
            <View style={styles.detailsField}><Text style={styles.detailsLabel}>Descrição (Pressiona para copiar):</Text><Text selectable={true} style={styles.detailsCopyableText}>{t.title}</Text></View>
            <View style={styles.detailsGrid}>
              <View style={styles.detailsColumn}><Text style={styles.detailsLabel}>{t.dateOnly || t.isRecurring ? 'Data' : 'Data e Hora'}</Text><Text style={styles.detailsValue}>{t.dateOnly || t.isRecurring ? formatDateOnly(t.createdAt) : formatFullDate(t.createdAt)}</Text></View>
              <View style={styles.detailsColumn}><Text style={styles.detailsLabel}>Tipo de Fluxo</Text><Text style={[styles.detailsValue, { color: t.type === 'income' ? COLORS.income : COLORS.expense, fontWeight: '700' }]}>{t.type === 'income' ? 'Ganho (+)' : 'Despesa (-)'}</Text></View>
            </View>
            {t.isRecurring && (editTxId === t.id ? (
              <View style={styles.detailsField}>
                <View style={styles.splitInputRow}>
                  <View style={{ flex: 1 }}><Text style={styles.splitInputSubLabel}>Data inicial</Text>{renderDateField(editStartStr, () => openDatePicker('editStart'), 'Escolher data')}</View>
                  <View style={{ flex: 1 }}><Text style={styles.splitInputSubLabel}>Data final (opcional)</Text>{renderDateField(editEndStr, () => openDatePicker('editEnd'), 'Sem fim')}{renderRemaining(editPreview)}</View>
                </View>
                <View style={styles.modalActions}>
                  <TouchableOpacity onPress={() => setEditTxId(null)} style={[styles.saveBtn, styles.ghostBtn, { marginTop: 0, paddingVertical: 10 }]}><Text style={[styles.saveBtnText, { color: COLORS.primary }]}>Cancelar</Text></TouchableOpacity>
                  <TouchableOpacity onPress={() => saveEditedDates(t)} style={[styles.saveBtn, { flex: 1, marginTop: 0, paddingVertical: 10 }]}><Text style={styles.saveBtnText}>Guardar datas</Text></TouchableOpacity>
                </View>
              </View>
            ) : (
              <View style={styles.detailsField}>
                <View style={[styles.detailsGrid, { marginBottom: 10 }]}>
                  <View style={styles.detailsColumn}><Text style={styles.detailsLabel}>Data Inicial</Text><Text style={styles.detailsValue}>{t.recStart ? formatDateOnly(t.recStart) : '—'}</Text></View>
                  <View style={styles.detailsColumn}><Text style={styles.detailsLabel}>Data Final</Text><Text style={styles.detailsValue}>{t.recEnd ? formatDateOnly(t.recEnd) : 'Sem fim'}</Text>{renderRemaining(remaining)}</View>
                </View>
                <TouchableOpacity onPress={() => startEditDates(t)} style={styles.editDatesBtn}><Ionicons name="pencil-outline" size={14} color={COLORS.primary} /><Text style={styles.editDatesBtnText}>Editar datas</Text></TouchableOpacity>
              </View>
            ))}
            {cards.length > 0 && (
              <View style={styles.detailsField}>
                <Text style={styles.detailsLabel}>{t.type === 'income' ? 'Cartão onde entrou:' : 'Cartão de onde saiu:'}</Text>
                {renderCardChips(t.cardId, (id) => updateTransactionCard(t.id, id, t.isRecurring, t.originalId), true)}
              </View>
            )}
            <View style={[styles.detailsField, { marginBottom: 16 }]}>
              <Text style={styles.detailsLabel}>Alterar Categoria:</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.catChipsRow} keyboardShouldPersistTaps="handled">
                {renderNewCatChip('edit', { txId: t.id, isRecurring: t.isRecurring, originalId: t.originalId }, true)}
                {categories.map((c) => {
                  const active = c.id === t.categoryId;
                  return (
                    <TouchableOpacity key={`edit-cat-${c.id}`} onPress={() => updateTransactionCategory(t.id, c.id, t.isRecurring, t.originalId)} style={[styles.catChip, active && { backgroundColor: COLORS.primary, borderColor: COLORS.primary }]}>
                      <Ionicons name={c.icon} size={14} color={active ? '#FFF' : COLORS.primary} />
                      <Text style={[styles.catChipText, { color: active ? '#FFF' : COLORS.primary, fontSize: 12 }]}>{c.name}</Text>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
            </View>
            <View style={styles.detailsActionsRow}>
              <TouchableOpacity onPress={() => deleteTransaction(t.id, t.isRecurring, t.originalId)} style={styles.detailsDeleteBtn}><Ionicons name="trash-outline" size={16} color="#FFF" /><Text style={styles.detailsDeleteBtnText}>Eliminar Registo</Text></TouchableOpacity>
              <TouchableOpacity onPress={() => setExpandedTxId(null)}><View style={styles.detailsCloseBadge}><Text style={styles.detailsCloseBadgeText}>Fechar</Text></View></TouchableOpacity>
            </View>
          </View>
        )}
      </View>
    );
  };

  const renderCalendar = () => {
    const year = currentMonth.getFullYear();
    const month = currentMonth.getMonth();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const firstDayIndex = new Date(year, month, 1).getDay();
    const nowD = new Date();
    const isCurrentMonth = nowD.getFullYear() === year && nowD.getMonth() === month;
    const daysArray = [];
    for (let i = 0; i < firstDayIndex; i++) daysArray.push(<View key={`empty-${i}`} style={styles.calendarDay} />);
    for (let d = 1; d <= daysInMonth; d++) {
      const dayData = transactionsByDay[d];
      daysArray.push(
        <TouchableOpacity key={`day-${d}`} style={styles.calendarDay} onPress={() => withTip('day', () => openDayDetails(d))} activeOpacity={0.6}>
          <View style={[styles.calendarDayInner, isCurrentMonth && nowD.getDate() === d && { backgroundColor: COLORS.primary }]}>
            <Text style={[styles.calendarDayText, isCurrentMonth && nowD.getDate() === d && { color: '#FFF', fontWeight: '700' }]}>{d}</Text>
          </View>
          <View style={styles.calendarDotsRow}>
            {dayData?.income > 0 && <View style={[styles.dayDot, { backgroundColor: COLORS.income }]} />}
            {dayData?.expense > 0 && <View style={[styles.dayDot, { backgroundColor: COLORS.expense }]} />}
          </View>
        </TouchableOpacity>
      );
    }
    return (
      <View style={styles.calendarContainer}>
        <View style={styles.calendarHeader}>
          {WEEK_DAYS.map((day, index) => <Text key={`wd-${index}`} style={styles.calendarWeekDay}>{day}</Text>)}
        </View>
        <View style={styles.calendarGrid}>{daysArray}</View>
      </View>
    );
  };

  const renderDateField = (value, onPress, placeholder) => (
    <TouchableOpacity style={[styles.input, styles.dateField]} onPress={onPress} activeOpacity={0.7}>
      <Text style={{ fontSize: 15, color: value ? COLORS.textPrimary : COLORS.textSecondary }}>{value || placeholder}</Text>
      <Ionicons name="calendar-outline" size={18} color={COLORS.primary} />
    </TouchableOpacity>
  );

  const renderDatePickerOverlay = () => {
    if (!pickerOpen) return null;
    const y = pickerMonth.getFullYear();
    const m = pickerMonth.getMonth();
    const daysInMonth = new Date(y, m + 1, 0).getDate();
    const firstIdx = new Date(y, m, 1).getDay();
    const today = new Date();
    const sel = pickerSelected ? new Date(pickerSelected) : null;
    const cells = [];
    for (let i = 0; i < firstIdx; i++) cells.push(<View key={`pe-${i}`} style={styles.pickerDay} />);
    for (let d = 1; d <= daysInMonth; d++) {
      const isSel = sel && sel.getFullYear() === y && sel.getMonth() === m && sel.getDate() === d;
      const isToday = today.getFullYear() === y && today.getMonth() === m && today.getDate() === d;
      cells.push(
        <TouchableOpacity key={`pd-${d}`} style={styles.pickerDay} onPress={() => applyPickedDate(new Date(y, m, d).getTime())} activeOpacity={0.6}>
          <View style={[styles.pickerDayInner, isToday && { borderWidth: 1, borderColor: COLORS.primary }, isSel && { backgroundColor: COLORS.primary }]}>
            <Text style={[styles.calendarDayText, isSel && { color: '#FFF', fontWeight: '700' }]}>{d}</Text>
          </View>
        </TouchableOpacity>
      );
    }
    return (
      <View style={[StyleSheet.absoluteFill, styles.pickerBackdrop]}>
        <Pressable style={StyleSheet.absoluteFill} onPress={() => setPickerOpen(false)} />
        <View style={styles.pickerCard}>
          <View style={styles.pickerHeaderRow}>
            <TouchableOpacity style={styles.pickerNavBtn} onPress={() => setPickerMonth(new Date(y - 1, m, 1))} hitSlop={8}><Ionicons name="play-back" size={16} color={COLORS.textSecondary} /></TouchableOpacity>
            <TouchableOpacity style={styles.pickerNavBtn} onPress={() => setPickerMonth(new Date(y, m - 1, 1))} hitSlop={8}><Ionicons name="chevron-back" size={22} color={COLORS.textPrimary} /></TouchableOpacity>
            <Text style={styles.pickerMonthText}>{MONTH_NAMES[m]} {y}</Text>
            <TouchableOpacity style={styles.pickerNavBtn} onPress={() => setPickerMonth(new Date(y, m + 1, 1))} hitSlop={8}><Ionicons name="chevron-forward" size={22} color={COLORS.textPrimary} /></TouchableOpacity>
            <TouchableOpacity style={styles.pickerNavBtn} onPress={() => setPickerMonth(new Date(y + 1, m, 1))} hitSlop={8}><Ionicons name="play-forward" size={16} color={COLORS.textSecondary} /></TouchableOpacity>
          </View>
          <View style={styles.calendarHeader}>
            {WEEK_DAYS.map((day, index) => <Text key={`pwd-${index}`} style={styles.calendarWeekDay}>{day}</Text>)}
          </View>
          <View style={styles.calendarGrid}>{cells}</View>
          <View style={styles.modalActions}>
            <TouchableOpacity onPress={() => setPickerOpen(false)} style={[styles.saveBtn, styles.ghostBtn, { marginTop: 8, paddingVertical: 10 }]}><Text style={[styles.saveBtnText, { color: COLORS.primary }]}>Cancelar</Text></TouchableOpacity>
            {(pickerTarget === 'editEnd' || pickerTarget === 'recEnd' || pickerTarget === 'debtReminder') && (
              <TouchableOpacity onPress={() => applyPickedDate(null)} style={[styles.saveBtn, styles.ghostBtn, { marginTop: 8, paddingVertical: 10 }]}><Text style={[styles.saveBtnText, { color: COLORS.primary }]}>{pickerTarget === 'debtReminder' ? 'Sem lembrete' : 'Sem fim'}</Text></TouchableOpacity>
            )}
            <TouchableOpacity onPress={() => applyPickedDate(new Date(new Date().setHours(0, 0, 0, 0)).getTime())} style={[styles.saveBtn, { flex: 1, marginTop: 8, paddingVertical: 10 }]}><Text style={styles.saveBtnText}>Hoje</Text></TouchableOpacity>
          </View>
        </View>
      </View>
    );
  };

  const renderSaveFuelOverlay = () => {
    if (!saveFuelOpen || !activeFuel) return null;
    return (
      <View style={[StyleSheet.absoluteFill, styles.pickerBackdrop]}>
        <Pressable style={StyleSheet.absoluteFill} onPress={() => setSaveFuelOpen(false)} />
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ width: '100%', alignItems: 'center' }}>
          <View style={styles.pickerCard}>
            <Text style={styles.sheetTitle}>Guardar no histórico</Text>
            <Text style={styles.sheetSub}>{formatCurrency(activeFuel.cost)} · {formatKm(activeFuel.km)}</Text>
            <Text style={[styles.inputLabel, { marginTop: 0 }]}>Nome da viagem / registo</Text>
            <TextInput value={fuelRecName} onChangeText={setFuelRecName} placeholder={fuelTab === 'trip' ? 'Ex: Ida ao trabalho' : `Ex: Gasto de ${MONTH_NAMES[new Date().getMonth()]}`} placeholderTextColor={COLORS.textSecondary} style={styles.input} autoFocus />
            <TouchableOpacity style={styles.checkboxRow} onPress={() => setFuelAddExpense(!fuelAddExpense)} activeOpacity={0.8}>
              <View style={[styles.checkbox, fuelAddExpense && styles.checkboxChecked]}>{fuelAddExpense && <Ionicons name="checkmark" size={14} color="#FFF" />}</View>
              <Text style={styles.checkboxLabel}>Adicionar também às despesas do mês</Text>
            </TouchableOpacity>
            <View style={styles.modalActions}>
              <TouchableOpacity onPress={() => { setSaveFuelOpen(false); setFuelModalOpen(false); }} style={[styles.saveBtn, styles.ghostBtn, { marginTop: 14 }]}><Text style={[styles.saveBtnText, { color: COLORS.primary }]}>Agora não</Text></TouchableOpacity>
              <TouchableOpacity onPress={saveFuelRecord} style={[styles.saveBtn, { flex: 1, marginTop: 14 }]}><Text style={styles.saveBtnText}>Guardar</Text></TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </View>
    );
  };

  // O aviso é desenhado também dentro de cada janela (Modal), senão ficava escondido por baixo dela
  const renderSnackbar = () => {
    if (!snackbar.visible) return null;
    return (
      <View pointerEvents="none" style={[styles.snackbar, snackbar.type === 'error' ? { backgroundColor: COLORS.expense } : { backgroundColor: COLORS.primary }]}>
        <Ionicons name={snackbar.type === 'success' ? 'checkmark-circle' : 'alert-circle'} size={20} color="#FFF" />
        <Text style={styles.snackbarText}>{snackbar.message}</Text>
      </View>
    );
  };

  const renderSheetTitle = (title, tipKey) => (
    <View style={styles.sheetTitleRow}>
      <Text style={[styles.sheetTitle, { marginBottom: 0, flexShrink: 1 }]}>{title}</Text>
      {tipKey ? (
        <TouchableOpacity onPress={() => { Keyboard.dismiss(); setInfoTip(tipKey); }} style={styles.infoBtn} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }} accessibilityLabel="Ver dica">
          <Ionicons name="information-circle-outline" size={22} color={COLORS.textSecondary} />
        </TouchableOpacity>
      ) : null}
    </View>
  );

  const renderTipCard = (tipKey, onClose, isInfo) => {
    const tip = TIPS[tipKey];
    if (!tip) return null;
    return (
      <View style={[StyleSheet.absoluteFill, styles.pickerBackdrop]}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
        <View style={[styles.pickerCard, { padding: 24 }]}>
          <View style={styles.tipIconWrap}><Ionicons name={tip.icon} size={28} color={isDarkMode ? '#FFF' : COLORS.primary} /></View>
          <Text style={styles.tipTitle}>{tip.title}</Text>
          <Text style={styles.tipIntro}>{tip.intro}</Text>
          <View style={styles.tipPoints}>
            {tip.points.map((pt, i) => (
              <View key={`tip-${i}`} style={styles.tipPointRow}>
                <Ionicons name="checkmark-circle" size={18} color={isDarkMode ? COLORS.income : COLORS.primary} style={{ marginTop: 1 }} />
                <Text style={styles.tipPointText}>{pt}</Text>
              </View>
            ))}
          </View>
          <TouchableOpacity style={styles.saveBtn} onPress={onClose}><Text style={styles.saveBtnText}>{isInfo ? 'Fechar' : 'Percebi'}</Text></TouchableOpacity>
          {!isInfo && <Text style={styles.tipNote}>Esta dica só aparece uma vez. Podes revê-la no botão ⓘ.</Text>}
        </View>
      </View>
    );
  };

  const renderTipOverlay = () => (activeTip ? renderTipCard(activeTip.key, dismissTip, false) : null);
  const renderInfoOverlay = () => (infoTip ? renderTipCard(infoTip, () => setInfoTip(null), true) : null);

  // Campo "Escolher cartão": ao tocar abre um menu vertical com todos os cartões
  const renderCardChips = (selectedId, onSelect, small) => {
    const sel = cardById[selectedId];
    return (
      <TouchableOpacity onPress={() => { Keyboard.dismiss(); setCardPicker({ selectedId, onSelect }); }} style={[styles.cardSelect, small && styles.cardSelectSmall]} activeOpacity={0.8}>
        {sel ? <View style={[styles.cardDotSm, { backgroundColor: sel.color }]} /> : <Ionicons name="card-outline" size={small ? 14 : 18} color={COLORS.textSecondary} />}
        <Text style={[styles.cardSelectText, !sel && { color: COLORS.textSecondary, fontWeight: '500' }, small && { fontSize: 13 }]} numberOfLines={1}>{sel ? sel.name : 'Escolher cartão'}</Text>
        <Ionicons name="chevron-down" size={small ? 14 : 16} color={COLORS.textSecondary} />
      </TouchableOpacity>
    );
  };

  const renderCardPickerOverlay = () => {
    if (!cardPicker) return null;
    const close = () => setCardPicker(null);
    const choose = (id) => { const fn = cardPicker.onSelect; setCardPicker(null); if (fn) fn(id); };
    return (
      <View style={[StyleSheet.absoluteFill, styles.pickerBackdrop]}>
        <Pressable style={StyleSheet.absoluteFill} onPress={close} />
        <View style={[styles.pickerCard, { padding: 16, maxHeight: Math.round(windowHeight * 0.7) }]}>
          <Text style={styles.cardPickerTitle}>Escolher cartão</Text>
          <ScrollView showsVerticalScrollIndicator={false}>
            <TouchableOpacity onPress={() => choose('')} style={styles.cardPickerRow} activeOpacity={0.7}>
              <View style={[styles.cardDot, { backgroundColor: COLORS.background, borderWidth: 1, borderColor: COLORS.border }]}><Ionicons name="close" size={16} color={COLORS.textSecondary} /></View>
              <Text style={[styles.cardPickerName, { color: COLORS.textSecondary }]}>Sem cartão</Text>
              {!cardPicker.selectedId && <Ionicons name="checkmark" size={20} color={greenText} />}
            </TouchableOpacity>
            {cards.map((c) => (
              <TouchableOpacity key={`cp-${c.id}`} onPress={() => choose(c.id)} style={styles.cardPickerRow} activeOpacity={0.7}>
                <View style={[styles.cardDot, { backgroundColor: c.color }]}><Ionicons name="card-outline" size={16} color="#FFF" /></View>
                <Text style={styles.cardPickerName} numberOfLines={1}>{c.name}</Text>
                {c.id === cardPicker.selectedId && <Ionicons name="checkmark" size={20} color={greenText} />}
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>
      </View>
    );
  };

  const renderNewCatChip = (target, extra, small) => (
    <TouchableOpacity key="new-cat-chip" onPress={() => openQuickCat(target, extra)} style={[styles.catChip, styles.catChipNew]} activeOpacity={0.8}>
      <Ionicons name="add" size={small ? 14 : 16} color={COLORS.textSecondary} />
      <Text style={[styles.catChipText, { color: COLORS.textSecondary }, small && { fontSize: 12 }]}>Nova</Text>
    </TouchableOpacity>
  );

  const renderQuickCatOverlay = () => {
    if (!quickCat) return null;
    return (
      <View style={[StyleSheet.absoluteFill, styles.pickerBackdrop]}>
        <Pressable style={StyleSheet.absoluteFill} onPress={() => setQuickCat(null)} />
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ width: '100%', alignItems: 'center' }}>
          <View style={[styles.pickerCard, { padding: 20 }]}>
            <Text style={styles.tipTitle}>Nova categoria</Text>
            <Text style={styles.inputLabel}>Nome</Text>
            <TextInput value={quickCatName} onChangeText={setQuickCatName} placeholder="Ex: Presentes, Saúde..." placeholderTextColor={COLORS.textSecondary} style={styles.input} maxLength={20} />
            <Text style={styles.inputLabel}>Ícone</Text>
            <ScrollView style={{ maxHeight: 170 }} nestedScrollEnabled showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
              <View style={[styles.iconGrid, { gap: 10, paddingVertical: 4, paddingBottom: 4 }]}>
                {ICON_OPTIONS.map((name) => (
                  <TouchableOpacity key={name} onPress={() => setQuickCatIcon(name)} style={[styles.quickIcon, name === quickCatIcon && { backgroundColor: COLORS.primary, borderColor: COLORS.primary }]}>
                    <Ionicons name={name} size={22} color={name === quickCatIcon ? '#FFF' : COLORS.primary} />
                  </TouchableOpacity>
                ))}
              </View>
            </ScrollView>
            <TouchableOpacity style={styles.saveBtn} onPress={createQuickCat}><Text style={styles.saveBtnText}>Criar categoria</Text></TouchableOpacity>
            <TouchableOpacity onPress={() => setQuickCat(null)} style={{ alignItems: 'center', paddingTop: 12 }}><Text style={{ color: COLORS.textSecondary, fontWeight: '600' }}>Cancelar</Text></TouchableOpacity>
          </View>
        </KeyboardAvoidingView>
      </View>
    );
  };

  const renderGuideOverlay = () => {
    if (!guideOpen) return null;
    return (
      <View style={[StyleSheet.absoluteFill, styles.pickerBackdrop]}>
        <Pressable style={StyleSheet.absoluteFill} onPress={dismissGuide} />
        <View style={[styles.pickerCard, { padding: 24, maxWidth: 380, maxHeight: Math.round(windowHeight * 0.85) }]}>
          <ScrollView showsVerticalScrollIndicator={false}>
            <Text style={styles.tipTitle}>Bem-vindo ao Velyn 👋</Text>
            <Text style={styles.tipIntro}>Controla o teu dinheiro com clareza. Aqui tens o que podes fazer:</Text>
            <View style={{ marginTop: 12 }}>
              {GUIDE_ITEMS.map((g) => (
                <View key={g.title} style={styles.guideRow}>
                  <View style={styles.guideRowIcon}><Ionicons name={g.icon} size={22} color={isDarkMode ? '#FFF' : COLORS.primary} /></View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.guideRowTitle}>{g.title}</Text>
                    <Text style={styles.guideRowSub}>{g.sub}</Text>
                  </View>
                </View>
              ))}
            </View>
            <TouchableOpacity style={styles.saveBtn} onPress={dismissGuide}><Text style={styles.saveBtnText}>Começar</Text></TouchableOpacity>
            <Text style={styles.tipNote}>Na primeira vez que abrires cada secção, damos-te uma dica rápida. Podes rever este guia no botão ? no topo.</Text>
          </ScrollView>
        </View>
      </View>
    );
  };

  const renderFixedCard = ({ r, st }) => {
    const cat = categoryById[r.categoryId];
    const isIncome = (r.type || 'expense') === 'income';
    const amountColor = isIncome ? COLORS.income : COLORS.expense;
    const freq = r.frequency || 'monthly';
    const freqText = freq === 'weekly'
      ? WEEKDAY_PLURAL[r.dayOfWeek ?? 1]
      : freq === 'yearly'
        ? `Todos os anos, ${r.day} de ${MONTH_NAMES[(r.month || 1) - 1].toLowerCase()}`
        : `Todos os meses, dia ${r.day}`;
    const per = freq === 'weekly' ? 'por semana' : freq === 'yearly' ? 'por ano' : 'por mês';
    const chip = st.state === 'finished' ? { t: 'Concluído', c: COLORS.income } : st.state === 'upcoming' ? { t: 'Ainda não começou', c: COLORS.textSecondary } : { t: 'Em curso', c: COLORS.wants };
    const paidWord = isIncome ? 'recebidas' : 'pagas';
    const pct = st.totalCount > 0 ? Math.min(1, st.doneCount / st.totalCount) : 1;
    const armed = fixedDeleteArmed === r.id;
    return (
      <View key={r.id} style={[styles.fixedCard, st.state === 'finished' && { opacity: 0.75 }]}>
        <View style={styles.fixedTopRow}>
          <View style={styles.fixedIcon}><Ionicons name={cat?.icon || 'repeat-outline'} size={20} color={isDarkMode ? '#FFF' : COLORS.primary} /></View>
          <View style={{ flex: 1 }}>
            <Text style={styles.fixedTitle} numberOfLines={1}>{r.title}</Text>
            <Text style={styles.fixedSub} numberOfLines={1}>{cat ? `${cat.name} · ` : ''}{freqText}</Text>
          </View>
          <View style={{ alignItems: 'flex-end' }}>
            <Text style={[styles.fixedAmount, { color: amountColor }]}>{formatCurrency(r.amount)}</Text>
            <Text style={styles.fixedSub}>{per}</Text>
          </View>
        </View>

        <View style={styles.fixedDatesRow}>
          <View style={styles.fixedDateBox}>
            <Text style={styles.fixedDateLabel}>{st.state === 'upcoming' ? 'Começa em' : 'Começou em'}</Text>
            <Text style={styles.fixedDateValue}>{formatDateOnly(st.startTs)}</Text>
          </View>
          <View style={styles.fixedDateBox}>
            <Text style={styles.fixedDateLabel}>Acaba em</Text>
            <Text style={styles.fixedDateValue}>{st.endTs ? formatDateOnly(st.endTs) : 'Sem data de fim'}</Text>
          </View>
        </View>

        <TouchableOpacity onPress={() => openPersonEdit(r)} style={styles.fixedPersonRow} activeOpacity={0.7}>
          <Ionicons name="person-outline" size={14} color={COLORS.textSecondary} />
          {r.person
            ? <Text style={[styles.fixedPersonText, { color: isIncome ? greenText : COLORS.expense }]} numberOfLines={1}>{debtSentence(r, st, per)}</Text>
            : <Text style={styles.fixedPersonAdd}>{isIncome ? '+ Quem me deve?' : '+ A quem devo?'}</Text>}
        </TouchableOpacity>
        {cardById[r.cardId] ? (
          <View style={styles.fixedCardRow}>
            <View style={[styles.cardDotSm, { backgroundColor: cardById[r.cardId].color }]} />
            <Text style={styles.fixedSub}>{isIncome ? 'Entra no cartão ' : 'Debita do cartão '}<Text style={{ fontWeight: '700', color: COLORS.textPrimary }}>{cardById[r.cardId].name}</Text></Text>
          </View>
        ) : null}

        {st.state !== 'finished' && (
          <TouchableOpacity onPress={() => onCalendarPress(r)} style={styles.fixedPersonRow} activeOpacity={0.7} disabled={calBusy === r.id}>
            <Ionicons name={r.calEventId ? 'calendar' : 'calendar-outline'} size={14} color={r.calEventId ? greenText : COLORS.textSecondary} />
            <Text style={r.calEventId ? [styles.fixedPersonText, { color: greenText }] : styles.fixedPersonAdd}>
              {calBusy === r.id ? 'A tratar do lembrete...' : r.calEventId ? (calRemoveArmed === r.id ? 'Toca de novo para remover do Calendário' : 'Lembrete no Calendário ✔') : '+ Lembrar no Calendário'}
            </Text>
          </TouchableOpacity>
        )}

        {r.totalDebt ? <Text style={[styles.fixedSub, { marginTop: 10 }]}>Dívida total {formatCurrency(r.totalDebt)} · {r.installments} prestações de {formatCurrency(r.amount)}</Text> : null}

        {st.endTs && st.totalCount > 0 ? (
          <View style={{ marginTop: 12 }}>
            <View style={styles.fixedBar}><View style={{ flex: pct, backgroundColor: st.state === 'finished' ? COLORS.income : COLORS.primary }} /><View style={{ flex: 1 - pct }} /></View>
            <View style={styles.fixedProgressRow}>
              <Text style={styles.fixedSub}>{st.state === 'finished' ? `Todas as ${st.totalCount} prestações ${paidWord}` : `${st.doneCount} de ${st.totalCount} ${paidWord}`}</Text>
              {st.state !== 'finished' && <Text style={[styles.fixedSub, { fontWeight: '700', color: COLORS.textPrimary }]}>Faltam {st.remaining} · {formatCurrency(st.remainingTotal)}</Text>}
            </View>
          </View>
        ) : null}

        <View style={styles.fixedBottomRow}>
          <View style={[styles.fixedChip, { backgroundColor: `${chip.c}22` }]}><Text style={[styles.fixedChipText, { color: chip.c }]}>{chip.t}</Text></View>
          <TouchableOpacity onPress={() => deleteFixed(r.id)} style={styles.fixedDeleteBtn} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
            <Ionicons name="trash-outline" size={14} color={armed ? COLORS.expense : COLORS.textSecondary} />
            <Text style={[styles.fixedDeleteText, armed && { color: COLORS.expense }]}>{armed ? 'Toca de novo para eliminar' : 'Eliminar'}</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  };

  const renderImportConfirm = () => {
    if (!importPending) return null;
    const { data, exportedAt } = importPending;
    const when = exportedAt && !isNaN(new Date(exportedAt).getTime()) ? formatDateOnly(new Date(exportedAt).getTime()) : null;
    const rows = [
      ['Movimentos', data.transactions.length],
      ['Movimentos fixos e prestações', data.recurring.length],
      ['Objetivos', data.goals.length],
      ['Categorias', data.categories.length],
      ['Cartões', data.cards.length],
      ['Planos de rendimento', data.budgetHistory.length],
      ['Dívidas livres', data.debts.length],
    ];
    return (
      <View style={[StyleSheet.absoluteFill, styles.pickerBackdrop]}>
        <Pressable style={StyleSheet.absoluteFill} onPress={() => setImportPending(null)} />
        <View style={[styles.pickerCard, { padding: 24 }]}>
          <View style={styles.tipIconWrap}><Ionicons name="download-outline" size={28} color={isDarkMode ? '#FFF' : COLORS.primary} /></View>
          <Text style={styles.tipTitle}>Importar estes dados?</Text>
          <Text style={styles.tipIntro}>{when ? `Cópia exportada em ${when}.` : 'Cópia de segurança do Velyn.'}</Text>
          <View style={{ marginTop: 14, gap: 8 }}>
            {rows.map(([label, n]) => (
              <View key={label} style={styles.importRow}><Text style={styles.tipPointText}>{label}</Text><Text style={styles.importCount}>{n}</Text></View>
            ))}
          </View>
          <Text style={styles.importWarn}>Os dados que tens agora nesta app vão ser substituídos por estes.</Text>
          <TouchableOpacity style={styles.saveBtn} onPress={confirmImport}><Text style={styles.saveBtnText}>Substituir e importar</Text></TouchableOpacity>
          <TouchableOpacity onPress={() => setImportPending(null)} style={{ alignItems: 'center', paddingTop: 14 }}><Text style={{ color: COLORS.textSecondary, fontWeight: '600' }}>Cancelar</Text></TouchableOpacity>
        </View>
      </View>
    );
  };

  const renderTransferBlock = (monthKey, rows, unassigned) => {
    const done = rows.filter((r) => planTransfers[monthKey] && planTransfers[monthKey][r.key]).length;
    const all = rows.length > 0 && done === rows.length;
    return (
      <View style={styles.planSummary}>
        <View style={styles.planCounterRow}>
          <Text style={styles.planSummaryTitle}>Transferir para cada cartão</Text>
          <Text style={[styles.planCounter, all && { color: greenText }]}>{all ? 'Tudo transferido ✔' : `${done}/${rows.length}`}</Text>
        </View>
        {rows.map((r) => {
          const isDone = !!(planTransfers[monthKey] && planTransfers[monthKey][r.key]);
          return (
            <TouchableOpacity key={`tr-${monthKey}-${r.key}`} onPress={() => toggleTransfer(monthKey, r.key)} style={styles.transferRow} activeOpacity={0.7}>
              <View style={[styles.transferCheck, isDone && { backgroundColor: COLORS.primary, borderColor: COLORS.primary }]}>{isDone && <Ionicons name="checkmark" size={14} color="#FFF" />}</View>
              <View style={[styles.cardDotSm, { backgroundColor: r.color }]} />
              <Text style={[styles.fixedTitle, { flex: 1 }, isDone && styles.transferDone]} numberOfLines={1}>{r.name}</Text>
              <Text style={[styles.fixedAmount, { color: greenText }, isDone && { opacity: 0.45 }]}>{formatCurrency(r.total)}</Text>
            </TouchableOpacity>
          );
        })}
        {unassigned > 0.004 && (
          <View style={styles.transferRow}>
            <View style={[styles.transferCheck, { borderColor: 'transparent' }]} />
            <View style={[styles.cardDotSm, { backgroundColor: COLORS.border }]} />
            <Text style={[styles.fixedSub, { flex: 1 }]}>Sem cartão definido</Text>
            <Text style={[styles.fixedAmount, { color: COLORS.textSecondary }]}>{formatCurrency(unassigned)}</Text>
          </View>
        )}
      </View>
    );
  };

  const renderPlanHistoryItem = (h) => {
    const armed = planDeleteArmed === h.id;
    const totalPerc = h.divisions.reduce((sum, d) => sum + d.percent, 0);
    return (
      <View key={h.id} style={styles.planHistCard}>
        <View style={styles.planHistTop}>
          <Text style={styles.fixedTitle}>{h.monthLabel}</Text>
          <Text style={styles.fixedSub}>guardado em {formatDateOnly(h.createdAt)}</Text>
        </View>
        <View style={styles.planHistNumbers}>
          <View style={styles.fixedDateBox}><Text style={styles.fixedDateLabel}>Rendimento</Text><Text style={styles.fixedDateValue}>{formatCurrency(h.income)}</Text></View>
          {h.deductFixed && h.fixedTotal > 0 ? <View style={styles.fixedDateBox}><Text style={styles.fixedDateLabel}>Fixos abatidos</Text><Text style={styles.fixedDateValue}>{formatCurrency(h.fixedTotal)}</Text></View> : null}
          <View style={styles.fixedDateBox}><Text style={styles.fixedDateLabel}>Dividido</Text><Text style={styles.fixedDateValue}>{formatCurrency(h.base)}</Text></View>
        </View>
        <View style={[styles.budgetBar, { marginTop: 12 }]}>
          {h.divisions.map((d, i) => (d.percent > 0 ? <View key={`hb-${h.id}-${i}`} style={{ flex: d.percent, backgroundColor: d.color }} /> : null))}
          {totalPerc < 100 && <View style={{ flex: 100 - totalPerc, backgroundColor: COLORS.border }} />}
        </View>
        <View style={{ marginTop: 10 }}>
          {h.divisions.map((d, i) => (
            <View key={`hd-${h.id}-${i}`} style={styles.budgetDetailRow}>
              <View style={[styles.dot, { backgroundColor: d.color }]} />
              <Text style={styles.budgetDetailLabel} numberOfLines={1}>{d.name} · {d.percent}%</Text>
              {d.cardName ? (
                <View style={styles.budgetCardTag}><View style={[styles.cardDotSm, { backgroundColor: d.cardColor || COLORS.primary }]} /><Text style={styles.budgetCardTagText} numberOfLines={1}>{d.cardName}</Text></View>
              ) : null}
              <Text style={styles.budgetDetailValue}>{formatCurrency(d.amount)}</Text>
            </View>
          ))}
        </View>
        {h.cards && h.cards.length > 0 && renderTransferBlock(h.monthKey, h.cards.map((r) => ({ key: r.id || (cards.find((c) => c.name === r.name) || {}).id || r.name, name: r.name, color: r.color, total: r.total })), 0)}
        <TouchableOpacity onPress={() => deletePlan(h.id)} style={[styles.fixedDeleteBtn, { alignSelf: 'flex-end', marginTop: 12 }]} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
          <Ionicons name="trash-outline" size={14} color={armed ? COLORS.expense : COLORS.textSecondary} />
          <Text style={[styles.fixedDeleteText, armed && { color: COLORS.expense }]}>{armed ? 'Toca de novo para eliminar' : 'Eliminar'}</Text>
        </TouchableOpacity>
      </View>
    );
  };

  const renderPersonOverlay = () => {
    if (!personEdit) return null;
    return (
      <View style={[StyleSheet.absoluteFill, styles.pickerBackdrop]}>
        <Pressable style={StyleSheet.absoluteFill} onPress={() => setPersonEdit(null)} />
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ width: '100%', alignItems: 'center' }}>
          <View style={[styles.pickerCard, { padding: 20 }]}>
            <Text style={styles.tipTitle}>{personEdit.income ? 'Quem me deve?' : 'A quem devo?'}</Text>
            <Text style={styles.tipIntro}>Deixa vazio para remover.</Text>
            <TextInput value={personEditText} onChangeText={setPersonEditText} placeholder={personEdit.income ? 'Ex: Maria, Empresa...' : 'Ex: João, Banco...'} placeholderTextColor={COLORS.textSecondary} style={[styles.input, { marginTop: 14 }]} maxLength={30} autoFocus />
            <TouchableOpacity style={styles.saveBtn} onPress={savePerson}><Text style={styles.saveBtnText}>Guardar</Text></TouchableOpacity>
            <TouchableOpacity onPress={() => setPersonEdit(null)} style={{ alignItems: 'center', paddingTop: 12 }}><Text style={{ color: COLORS.textSecondary, fontWeight: '600' }}>Cancelar</Text></TouchableOpacity>
          </View>
        </KeyboardAvoidingView>
      </View>
    );
  };

  // Separador "Dívidas": o que devo e o que me devem, por pessoa
  const renderFreeDebt = (d, isOwed) => {
    const paid = debtPaid(d);
    const left = debtRemaining(d);
    const done = left <= 0.004;
    const pct = d.total > 0 ? Math.min(1, paid / d.total) : 1;
    const color = isOwed ? greenText : COLORS.expense;
    const due = d.reminderTs && !done && d.reminderTs <= endOfToday;
    const payments = [...(d.payments || [])].sort((x, y) => y.date - x.date);
    return (
      <View key={d.id} style={styles.debtFreeWrap}>
        <View style={styles.fixedTopRow}>
          <View style={{ flex: 1 }}>
            <Text style={styles.fixedTitle} numberOfLines={1}>{d.note || `Dívida de ${formatDateOnly(d.startTs || d.createdAt)}`}</Text>
            <Text style={styles.fixedSub}>{isOwed ? 'Pagou' : 'Pagaste'} {formatCurrency(paid)} de {formatCurrency(d.total)}</Text>
          </View>
          <Text style={[styles.fixedAmount, { fontSize: 15, color: done ? COLORS.textSecondary : color }]}>{done ? 'Liquidado ✔' : `Faltam ${formatCurrency(left)}`}</Text>
        </View>
        <View style={[styles.fixedBar, { marginTop: 8 }]}><View style={{ flex: pct, backgroundColor: done ? COLORS.income : COLORS.primary }} /><View style={{ flex: 1 - pct }} /></View>

        {d.reminderTs && !done ? (
          <View style={styles.fixedPersonRow}>
            <Ionicons name="notifications-outline" size={14} color={due ? COLORS.expense : COLORS.textSecondary} />
            <Text style={[styles.fixedPersonText, { color: due ? COLORS.expense : COLORS.textSecondary }]} numberOfLines={1}>{due ? 'Lembrete: ' : 'Lembrar a '}{formatDateOnly(d.reminderTs)} · falar com {d.person}</Text>
            {due && <TouchableOpacity onPress={() => clearDebtReminder(d.id)} hitSlop={8}><Text style={styles.debtLinkText}>Feito ✔</Text></TouchableOpacity>}
          </View>
        ) : null}

        {payments.length > 0 && (
          <View style={{ marginTop: 10, gap: 4 }}>
            {payments.map((q) => (
              <View key={q.id} style={styles.debtPayRow}>
                <Text style={styles.debtPayDate}>{formatDateOnly(q.date).slice(0, 5)}</Text>
                <Text style={styles.debtPayAmount}>{formatCurrency(q.amount)}</Text>
                {q.txId ? <Text style={styles.debtPayTag}>no saldo ✔</Text> : <View style={{ flex: 1 }} />}
                {q.txId ? <View style={{ flex: 1 }} /> : null}
                <TouchableOpacity onPress={() => deletePayment(d.id, q)} hitSlop={8}>
                  <Text style={[styles.debtLinkText, payDeleteArmed === q.id && { color: COLORS.expense }]}>{payDeleteArmed === q.id ? (q.txId ? 'Toca de novo (remove também do saldo)' : 'Toca de novo para eliminar') : 'Eliminar'}</Text>
                </TouchableOpacity>
              </View>
            ))}
          </View>
        )}

        <View style={styles.debtActionRow}>
          {!done ? (
            <TouchableOpacity style={styles.debtActionBtn} onPress={() => openPay(d)} activeOpacity={0.8}><Ionicons name="add" size={14} color="#FFF" /><Text style={styles.debtActionText}>Registar pagamento</Text></TouchableOpacity>
          ) : <View />}
          <View style={{ flexDirection: 'row', gap: 16 }}>
            <TouchableOpacity onPress={() => openDebtForm(d)} hitSlop={8}><Text style={styles.debtLinkText}>Editar</Text></TouchableOpacity>
            <TouchableOpacity onPress={() => deleteDebt(d.id)} hitSlop={8}><Text style={[styles.debtLinkText, debtDeleteArmed === d.id && { color: COLORS.expense }]}>{debtDeleteArmed === d.id ? 'Toca de novo para eliminar' : 'Eliminar'}</Text></TouchableOpacity>
          </View>
        </View>
      </View>
    );
  };

  const renderDebtGroup = (g, isOwed) => {
    const color = isOwed ? greenText : COLORS.expense;
    const parts = [];
    if (g.items.length) parts.push(`${g.items.length} ${g.items.length === 1 ? 'fixo' : 'fixos'}`);
    if (g.free.length) parts.push(`${g.free.length} ${g.free.length === 1 ? 'dívida' : 'dívidas'}`);
    return (
      <View key={`debt-${isOwed ? 'o' : 'w'}-${g.name}`} style={[styles.fixedCard, g.settled && { opacity: 0.7 }]}>
        <View style={styles.fixedTopRow}>
          <View style={styles.fixedIcon}><Ionicons name="person-outline" size={20} color={isDarkMode ? '#FFF' : COLORS.primary} /></View>
          <View style={{ flex: 1 }}>
            <Text style={styles.fixedTitle} numberOfLines={1}>{g.name}</Text>
            <Text style={styles.fixedSub}>{parts.join(' · ')}</Text>
          </View>
          <View style={{ alignItems: 'flex-end' }}>
            <Text style={[styles.fixedAmount, { color: g.settled ? COLORS.textSecondary : color }]}>{g.settled ? 'Liquidado ✔' : formatCurrency(g.remaining)}</Text>
            {!g.settled && <Text style={styles.fixedSub}>{isOwed ? 'ainda me deve' : 'ainda devo'}</Text>}
          </View>
        </View>
        {g.items.map(({ r, st }) => (
          <View key={r.id} style={styles.debtItemRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.fixedTitle} numberOfLines={1}>{r.title}</Text>
              <Text style={styles.fixedSub}>{st.endTs ? (st.state === 'finished' ? 'Concluído' : `Faltam ${st.remaining} · acaba em ${formatDateOnly(st.endTs)}`) : 'Sem data de fim'}</Text>
            </View>
            <Text style={[styles.fixedAmount, { fontSize: 14, color: COLORS.textPrimary }]}>{formatCurrency(r.amount)}</Text>
          </View>
        ))}
        {g.noEnd > 0 && <Text style={[styles.fixedSub, { marginTop: 8 }]}>+ {formatCurrency(g.noEnd)} por mês sem data de fim</Text>}
        {g.free.map((d) => renderFreeDebt(d, isOwed))}
      </View>
    );
  };

  const renderDebtsView = () => {
    const { owe, owed, oweTotal, owedTotal } = debtsData;
    const empty = owe.length === 0 && owed.length === 0;
    return (
      <>
        {!empty && (
          <View style={styles.fixedSummary}>
            <View style={{ flex: 1 }}>
              <Text style={styles.fixedDateLabel}>Devo no total</Text>
              <Text style={[styles.fixedSummaryValue, { color: COLORS.expense }]}>{formatCurrency(oweTotal)}</Text>
            </View>
            <View style={{ flex: 1, alignItems: 'flex-end' }}>
              <Text style={styles.fixedDateLabel}>Devem-me</Text>
              <Text style={[styles.fixedSummaryValue, { color: greenText }]}>{formatCurrency(owedTotal)}</Text>
            </View>
          </View>
        )}
        <View style={[styles.sectionHeader, { marginTop: 16, marginBottom: 10 }]}>
          <Text style={[styles.sectionTitle, { fontSize: 16 }]}>Quem deve a quem</Text>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <TouchableOpacity style={styles.inlineAddGoalBtn} onPress={() => openDebtForm(null)}><Ionicons name="add" size={14} color="#FFF" /><Text style={styles.inlineAddGoalText}>Dívida</Text></TouchableOpacity>
            <TouchableOpacity style={styles.inlineAddGoalBtn} onPress={addFixedFromList}><Ionicons name="add" size={14} color="#FFF" /><Text style={styles.inlineAddGoalText}>Fixo</Text></TouchableOpacity>
          </View>
        </View>
        {empty ? (
          <View style={[styles.emptyState, { padding: 24 }]}>
            <Ionicons name="people-outline" size={38} color={COLORS.textSecondary} />
            <Text style={styles.emptyTitle}>Ainda não registaste dívidas</Text>
            <Text style={styles.emptySub}>Usa “Dívida” para valores livres (a pessoa paga quando puder) ou “Fixo” para prestações com datas. Nos fixos que já tens, toca em “A quem devo?” no cartão.</Text>
          </View>
        ) : (
          <>
            {owe.length > 0 && (<><Text style={styles.debtSectionTitle}>Devo</Text>{owe.map((g) => renderDebtGroup(g, false))}</>)}
            {owed.length > 0 && (<><Text style={styles.debtSectionTitle}>Devem-me</Text>{owed.map((g) => renderDebtGroup(g, true))}</>)}
          </>
        )}
      </>
    );
  };

  const renderDebtFormOverlay = () => {
    if (!debtFormOpen) return null;
    return (
      <View style={[StyleSheet.absoluteFill, styles.pickerBackdrop]}>
        <Pressable style={StyleSheet.absoluteFill} onPress={() => setDebtFormOpen(false)} />
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ width: '100%', alignItems: 'center' }}>
          <View style={[styles.pickerCard, { padding: 20, maxHeight: Math.round(windowHeight * 0.85) }]}>
            <Text style={styles.tipTitle}>{debtEditId ? 'Editar dívida' : 'Nova dívida'}</Text>
            <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
              <Text style={styles.inputLabel}>Quem deve a quem?</Text>
              <View style={styles.freqRow}>
                <TouchableOpacity onPress={() => setDebtDir('owed')} style={[styles.freqPill, debtDir === 'owed' && styles.freqPillActive]}><Text style={[styles.freqPillText, debtDir === 'owed' && styles.freqPillTextActive]}>Devem-me</Text></TouchableOpacity>
                <TouchableOpacity onPress={() => setDebtDir('owe')} style={[styles.freqPill, debtDir === 'owe' && styles.freqPillActive]}><Text style={[styles.freqPillText, debtDir === 'owe' && styles.freqPillTextActive]}>Eu devo</Text></TouchableOpacity>
              </View>
              <Text style={styles.inputLabel}>{debtDir === 'owe' ? 'A quem devo?' : debtDir === 'owed' ? 'Quem me deve?' : 'Pessoa'}</Text>
              <TextInput value={debtPerson} onChangeText={setDebtPerson} placeholder="Ex: João" placeholderTextColor={COLORS.textSecondary} style={styles.input} maxLength={30} />
              <Text style={styles.inputLabel}>Valor total (€)</Text>
              <TextInput value={debtTotal} onChangeText={setDebtTotal} placeholder="Ex: 750" placeholderTextColor={COLORS.textSecondary} keyboardType="decimal-pad" style={styles.input} />
              <Text style={styles.inputLabel}>Dia do empréstimo</Text>
              {renderDateField(debtDateStr, () => openDatePicker('debtDate'), 'Escolher dia')}
              <Text style={styles.inputLabel}>Nota (opcional)</Text>
              <TextInput value={debtNote} onChangeText={setDebtNote} placeholder="Ex: Empréstimo para a carrinha" placeholderTextColor={COLORS.textSecondary} style={styles.input} maxLength={60} />
              <Text style={styles.inputLabel}>Lembrete (opcional)</Text>
              {renderDateField(debtReminderStr, () => openDatePicker('debtReminder'), 'Sem lembrete')}
              <Text style={styles.cardHint}>No dia escolhido aparece um aviso no ecrã principal para te lembrares de falar com a pessoa.</Text>
              <TouchableOpacity style={styles.saveBtn} onPress={saveDebt}><Text style={styles.saveBtnText}>{debtEditId ? 'Guardar' : 'Registar dívida'}</Text></TouchableOpacity>
              <TouchableOpacity onPress={() => setDebtFormOpen(false)} style={{ alignItems: 'center', paddingTop: 12 }}><Text style={{ color: COLORS.textSecondary, fontWeight: '600' }}>Cancelar</Text></TouchableOpacity>
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </View>
    );
  };

  const renderPayOverlay = () => {
    const d = payDebtId ? debts.find((x) => x.id === payDebtId) : null;
    if (!d) return null;
    const left = debtRemaining(d);
    return (
      <View style={[StyleSheet.absoluteFill, styles.pickerBackdrop]}>
        <Pressable style={StyleSheet.absoluteFill} onPress={() => setPayDebtId(null)} />
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ width: '100%', alignItems: 'center' }}>
          <View style={[styles.pickerCard, { padding: 20 }]}>
            <Text style={styles.tipTitle}>{d.direction === 'owed' ? `Pagamento de ${d.person}` : `Pagamento a ${d.person}`}</Text>
            <Text style={styles.tipIntro}>Falta {formatCurrency(left)}</Text>
            <View style={[styles.sectionHeader, { marginTop: 12, marginBottom: 0 }]}>
              <Text style={styles.inputLabel}>Valor pago (€)</Text>
              <TouchableOpacity onPress={() => setPayAmount(String(left.toFixed(2)).replace('.', ','))} hitSlop={8}><Text style={styles.debtLinkText}>Tudo ({formatCurrency(left)})</Text></TouchableOpacity>
            </View>
            <TextInput value={payAmount} onChangeText={setPayAmount} placeholder="Ex: 100" placeholderTextColor={COLORS.textSecondary} keyboardType="decimal-pad" style={[styles.input, styles.inputAmount]} autoFocus />
            <Text style={styles.inputLabel}>Dia</Text>
            {renderDateField(payDateStr, () => openDatePicker('payDate'), 'Escolher dia')}
            <TouchableOpacity style={styles.saveBtn} onPress={savePayment}><Text style={styles.saveBtnText}>Registar pagamento</Text></TouchableOpacity>
            <TouchableOpacity onPress={() => setPayDebtId(null)} style={{ alignItems: 'center', paddingTop: 12 }}><Text style={{ color: COLORS.textSecondary, fontWeight: '600' }}>Cancelar</Text></TouchableOpacity>
          </View>
        </KeyboardAvoidingView>
      </View>
    );
  };

  // Depois de registar um pagamento: pergunta se queres registar o ganho / despesa no saldo
  const renderPayAskOverlay = () => {
    if (!payAsk) return null;
    const income = payAsk.dir === 'owed';
    return (
      <View style={[StyleSheet.absoluteFill, styles.pickerBackdrop]}>
        <Pressable style={StyleSheet.absoluteFill} onPress={() => finishPayAsk(false)} />
        <View style={[styles.pickerCard, { padding: 22, maxHeight: Math.round(windowHeight * 0.85) }]}>
          <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
            <View style={styles.tipIconWrap}><Ionicons name={income ? 'trending-up-outline' : 'trending-down-outline'} size={28} color={income ? greenText : COLORS.expense} /></View>
            <Text style={styles.tipTitle}>Registar no saldo?</Text>
            <Text style={styles.tipIntro}>
              {income
                ? `${payAsk.person} pagou ${formatCurrency(payAsk.amount)}. Queres registar este valor como um ganho no teu saldo?`
                : `Pagaste ${formatCurrency(payAsk.amount)} a ${payAsk.person}. Queres registar este valor como uma despesa no teu saldo?`}
            </Text>
            <Text style={styles.inputLabel}>Categoria</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.catChipsRow} keyboardShouldPersistTaps="handled">
              {categories.map((c) => {
                const active = c.id === askCatId;
                return (
                  <TouchableOpacity key={`ask-${c.id}`} onPress={() => setAskCatId(c.id)} style={[styles.catChip, active && { backgroundColor: COLORS.primary, borderColor: COLORS.primary }]}>
                    <Ionicons name={c.icon} size={16} color={active ? '#FFF' : COLORS.primary} /><Text style={[styles.catChipText, { color: active ? '#FFF' : COLORS.primary }]}>{c.name}</Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
            {cards.length > 0 && (
              <>
                <Text style={styles.inputLabel}>{income ? 'Em que cartão entrou? (opcional)' : 'De que cartão saiu? (opcional)'}</Text>
                {renderCardChips(askCardId, setAskCardId)}
              </>
            )}
            <TouchableOpacity style={styles.saveBtn} onPress={() => finishPayAsk(true)}><Text style={styles.saveBtnText}>{income ? 'Sim, registar ganho' : 'Sim, registar despesa'}</Text></TouchableOpacity>
            <TouchableOpacity onPress={() => finishPayAsk(false)} style={{ alignItems: 'center', paddingTop: 14 }}><Text style={{ color: COLORS.textSecondary, fontWeight: '600' }}>Não, só guardar o pagamento</Text></TouchableOpacity>
          </ScrollView>
        </View>
      </View>
    );
  };

  const renderRefuelDetailOverlay = () => {
    const r = refuelDetailId ? fuelRefuelRows.find((x) => x.id === refuelDetailId) : null;
    if (!r) return null;
    const close = () => setRefuelDetailId(null);
    const total = fuelRefuelRows.length;
    const row = (label, value, strong) => (
      <View key={label} style={styles.fuelDetailRow}>
        <Text style={styles.fuelDetailLabel}>{label}</Text>
        <Text style={[styles.fuelDetailValue, strong && { color: greenText }]}>{value}</Text>
      </View>
    );
    return (
      <View style={[StyleSheet.absoluteFill, styles.pickerBackdrop]}>
        <Pressable style={StyleSheet.absoluteFill} onPress={close} />
        <View style={[styles.pickerCard, { padding: 20, maxHeight: Math.round(windowHeight * 0.88) }]}>
          <View style={styles.tipIconWrap}><Ionicons name="speedometer-outline" size={26} color={isDarkMode ? '#FFF' : COLORS.primary} /></View>
          <Text style={styles.tipTitle}>Abastecimento {r.index} de {total}</Text>
          <Text style={styles.tipIntro}>{r.dateOnly ? formatDateOnly(r.date) : formatFullDate(r.date)}</Text>
          <ScrollView showsVerticalScrollIndicator={false} style={{ marginTop: 6 }}>
            <Text style={styles.fuelDetailSection}>Abastecimento</Text>
            {row('Valor pago', formatCurrency(r.amount), true)}
            {row('Preço por litro', `${formatCurrency(r.price)}/L`)}
            {row('Litros abastecidos', formatLiters(r.liters))}
            {row('Combustível', fuel.type === 'diesel' ? 'Gasóleo' : 'Gasolina')}
            {row('Depósito', r.full ? 'Cheio ✔' : 'Parcial')}

            <Text style={styles.fuelDetailSection}>Carro</Text>
            {row('Km do carro', r.km ? formatKm(r.km) : 'Não indicados')}
            {r.km && r.prevKm != null && r.km > r.prevKm ? row('Km anterior', formatKm(r.prevKm)) : null}
            {r.dist ? row('Km feitos desde o anterior', formatKm(r.dist)) : null}
            {r.dist ? row('Consumo nesse troço', `${r.cons.toFixed(1).replace('.', ',')} L/100 km`) : null}
            {r.dist ? row('Custo por km', formatCurrencyPrecise(r.amount / r.dist)) : null}

            <Text style={styles.fuelDetailSection}>No mês até aqui</Text>
            {row('Gasto acumulado', formatCurrency(r.cum))}

            {!r.km && <Text style={[styles.fixedSub, { marginTop: 12 }]}>Não indicaste os km do carro neste abastecimento. Com os km, a app calcula o consumo entre abastecimentos.</Text>}
            {r.km && !r.dist && <Text style={[styles.fixedSub, { marginTop: 12 }]}>Para ver os km feitos e o consumo, indica também os km do carro no início do mês ou no abastecimento anterior.</Text>}
          </ScrollView>
          <TouchableOpacity style={styles.saveBtn} onPress={close}><Text style={styles.saveBtnText}>Fechar</Text></TouchableOpacity>
        </View>
      </View>
    );
  };

  const renderFuelDetailOverlay = () => {
    const h = fuelDetailId ? (fuel.history || []).find((x) => x.id === fuelDetailId) : null;
    if (!h) return null;
    const close = () => setFuelDetailId(null);
    const isTrip = h.mode === 'trip';
    const avgPrice = h.price || (h.liters > 0 ? h.cost / h.liters : null);
    const row = (label, value, strong) => (
      <View key={label} style={styles.fuelDetailRow}>
        <Text style={styles.fuelDetailLabel}>{label}</Text>
        <Text style={[styles.fuelDetailValue, strong && { color: greenText }]}>{value}</Text>
      </View>
    );
    // km feitos entre abastecimentos
    let lastKm = h.startKm ?? null;
    const refuelRows = (h.refuels || []).map((r) => {
      const liters = r.price > 0 ? r.amount / r.price : 0;
      let dist = null, cons = null;
      if (r.km && lastKm !== null && r.km > lastKm) { dist = r.km - lastKm; cons = (liters / dist) * 100; }
      if (r.km) lastKm = r.km;
      return { ...r, liters, dist, cons };
    });
    return (
      <View style={[StyleSheet.absoluteFill, styles.pickerBackdrop]}>
        <Pressable style={StyleSheet.absoluteFill} onPress={close} />
        <View style={[styles.pickerCard, { padding: 20, maxHeight: Math.round(windowHeight * 0.88) }]}>
          <Text style={styles.tipTitle} numberOfLines={2}>{h.name}</Text>
          <Text style={styles.tipIntro}>{isTrip ? 'Viagem pontual' : 'Gasto mensal'} · guardado em {formatFullDate(h.createdAt)}</Text>
          <ScrollView showsVerticalScrollIndicator={false} style={{ marginTop: 6 }}>
            {isTrip ? (
              <>
                <Text style={styles.fuelDetailSection}>Viagem</Text>
                {row('Distância', formatKm(h.km))}
                {row('Consumo', `${h.consumption.toFixed(1).replace('.', ',')} L/100 km`)}
                {avgPrice ? row('Preço do combustível', `${formatCurrency(avgPrice)}/L`) : null}
                {h.liters ? row('Combustível gasto', formatLiters(h.liters)) : null}
                {h.costPerKm ? row('Custo por km', formatCurrencyPrecise(h.costPerKm)) : null}
                {row('Custo da viagem', formatCurrency(h.cost), true)}
              </>
            ) : (
              <>
                {h.endKm ? (
                  <View style={styles.fuelDetailHighlight}>
                    <Text style={styles.fuelDetailHighlightLabel}>Km do carro no fim</Text>
                    <Text style={[styles.fuelDetailHighlightValue, { color: greenText }]}>{formatKm(h.endKm)}</Text>
                    <Text style={styles.fixedSub}>O mês seguinte começa aqui.</Text>
                  </View>
                ) : null}

                <Text style={styles.fuelDetailSection}>Quilómetros</Text>
                {h.startKm != null ? row('Km no início', formatKm(h.startKm)) : null}
                {h.endKm != null ? row('Km no fim', formatKm(h.endKm)) : null}
                {row('Km percorridos', formatKm(h.km))}
                {h.days ? row('Km por dia', formatKm(h.km / h.days)) : null}

                <Text style={styles.fuelDetailSection}>Período</Text>
                {h.startDate ? row('Início', h.startDate) : null}
                {h.endDate ? row('Fim', h.endDate) : null}
                {h.days ? row('Duração', `${h.days} ${h.days === 1 ? 'dia' : 'dias'}`) : null}

                <Text style={styles.fuelDetailSection}>Combustível</Text>
                {h.fuelType ? row('Tipo', h.fuelType === 'diesel' ? 'Gasóleo' : 'Gasolina') : null}
                {h.liters ? row('Litros abastecidos', formatLiters(h.liters)) : null}
                {avgPrice ? row('Preço médio por litro', `${formatCurrency(avgPrice)}/L`) : null}
                {row('Consumo médio', `${h.consumption.toFixed(1).replace('.', ',')} L/100 km`)}
                {h.fullCons ? row('Consumo exato (cheios)', `${h.fullCons.toFixed(1).replace('.', ',')} L/100 km`) : null}
                {row('Custo por km', formatCurrencyPrecise(h.costPerKm))}

                <Text style={styles.fuelDetailSection}>Gasto</Text>
                {row('Total do período', formatCurrency(h.cost), true)}
                {h.perDay ? row('Por dia', formatCurrency(h.perDay)) : null}
                {h.perMonth ? row('Estimado por mês', formatCurrency(h.perMonth)) : null}

                <Text style={styles.fuelDetailSection}>Abastecimentos{h.refuelCount ? ` (${h.refuelCount})` : ''}</Text>
                {refuelRows.length > 0 ? refuelRows.map((r) => (
                  <View key={r.id} style={styles.fuelDetailRefuel}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.fuelRefuelTitle}>{formatCurrency(r.amount)} · {formatLiters(r.liters)}</Text>
                      <Text style={styles.fuelRefuelSub}>{r.dateOnly ? formatDateOnly(r.date) : formatFullDate(r.date)} · {formatCurrency(r.price)}/L{r.full ? ' · cheio' : ''}</Text>
                      {r.km ? <Text style={styles.fuelRefuelKm}>{formatKm(r.km)}{r.dist ? ` · +${formatKm(r.dist)} · ${r.cons.toFixed(1).replace('.', ',')} L/100km` : ''}</Text> : null}
                    </View>
                  </View>
                )) : (
                  <Text style={styles.fixedSub}>{h.refuelCount ? `${h.refuelCount} ${h.refuelCount === 1 ? 'abastecimento' : 'abastecimentos'}. Neste registo os dias e valores de cada um não ficaram guardados; nos registos novos ficam.` : 'Sem abastecimentos registados.'}</Text>
                )}
              </>
            )}
          </ScrollView>
          <TouchableOpacity style={styles.saveBtn} onPress={close}><Text style={styles.saveBtnText}>Fechar</Text></TouchableOpacity>
        </View>
      </View>
    );
  };

  const renderUnitInput = (label, icon, value, onChange, placeholder, unit) => (
    <View style={styles.unitField}>
      <View style={styles.unitFieldIcon}><Ionicons name={icon} size={20} color={COLORS.primary} /></View>
      <View style={{ flex: 1 }}>
        <Text style={styles.unitFieldLabel}>{label}</Text>
        <TextInput value={value} onChangeText={onChange} placeholder={placeholder} placeholderTextColor={COLORS.textSecondary} keyboardType="decimal-pad" style={styles.unitFieldInput} />
      </View>
      <Text style={styles.unitFieldUnit}>{unit}</Text>
    </View>
  );

  const fuelDoneLabel = fuelTab === 'trip' ? (tripCalc ? 'Guardar no histórico' : 'Fechar') : fuelTab === 'month' ? 'Concluído' : 'Fechar';
  const fuelDoneGhost = fuelDoneLabel === 'Fechar';

  const resultRow = (label, value, highlight) => (
    <View style={styles.budgetDetailRow}>
      <Text style={styles.budgetDetailLabel}>{label}</Text>
      <Text style={[styles.budgetDetailValue, highlight && { color: COLORS.expense, fontSize: 16 }]}>{value}</Text>
    </View>
  );

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>
      <StatusBar barStyle={isDarkMode ? "light-content" : "dark-content"} />

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <View style={styles.headerTopRow}>
            <View style={styles.brandRow}>
              <View style={styles.brandBadge}><Ionicons name="wallet-outline" size={20} color="#FFF" /></View>
              <Text style={styles.titleText}>Velyn</Text>
            </View>
            <View style={{ flexDirection: 'row', gap: 8 }}>
            <TouchableOpacity style={styles.iconButton} onPress={() => setGuideOpen(true)}>
              <Ionicons name="help-circle-outline" size={22} color={COLORS.primary} />
            </TouchableOpacity>
            <TouchableOpacity style={styles.iconButton} onPress={() => setIsDarkMode(!isDarkMode)}>
              <Ionicons name={isDarkMode ? "sunny-outline" : "moon-outline"} size={22} color={COLORS.primary} />
            </TouchableOpacity>
            <TouchableOpacity style={styles.iconButton} onPress={() => withTip('categories', openCategoryManager)}>
              <Ionicons name="grid-outline" size={22} color={COLORS.primary} />
            </TouchableOpacity>
            </View>
          </View>
          <Text style={styles.helloText}>Controla o teu dinheiro com clareza</Text>
        </View>

        <View style={styles.monthSelector}>
          <TouchableOpacity onPress={() => changeMonth(-1)} style={styles.monthBtn} hitSlop={10}><Ionicons name="chevron-back" size={20} color={COLORS.textPrimary} /></TouchableOpacity>
          <Text style={styles.monthText}>{MONTH_NAMES[currentMonth.getMonth()]} {currentMonth.getFullYear()}</Text>
          <TouchableOpacity onPress={() => changeMonth(1)} style={styles.monthBtn} hitSlop={10}><Ionicons name="chevron-forward" size={20} color={COLORS.textPrimary} /></TouchableOpacity>
        </View>

        <View style={styles.balanceCard}>
          <Text style={styles.balanceLabel}>Saldo</Text>
          <Text style={styles.balanceValue}>{formatCurrency(cumulativeBalance)}</Text>
          <View style={styles.balanceRow}>
            <View style={styles.balanceItem}>
              <View style={styles.tinyIcon}><Ionicons name="arrow-up" size={14} color="#B7F0BF" /></View>
              <View><Text style={styles.balanceItemLabel}>Ganhos no mês</Text><Text style={styles.balanceItemValue}>{formatCurrency(monthlyTotals.income)}</Text></View>
            </View>
            <View style={styles.balanceDivider} />
            <View style={styles.balanceItem}>
              <View style={styles.tinyIcon}><Ionicons name="arrow-down" size={14} color="#FFC2AC" /></View>
              <View><Text style={styles.balanceItemLabel}>Despesas no mês</Text><Text style={styles.balanceItemValue}>{formatCurrency(monthlyTotals.expense)}</Text></View>
            </View>
          </View>
        </View>

        {dueReminders.length > 0 && (
          <TouchableOpacity style={styles.reminderBanner} onPress={() => { setFixedListTab('debts'); openFixedList(); }} activeOpacity={0.8}>
            <Ionicons name="notifications-outline" size={20} color={COLORS.expense} />
            <View style={{ flex: 1 }}>
              <Text style={styles.reminderTitle} numberOfLines={1}>{dueReminders.length === 1 ? `Lembrete: falar com ${dueReminders[0].person}` : `${dueReminders.length} lembretes de dívidas`}</Text>
              {dueReminders.length === 1 && (
                <Text style={styles.fixedSub} numberOfLines={1}>{dueReminders[0].direction === 'owed' ? 'Deve-te' : 'Deves'} {formatCurrency(debtRemaining(dueReminders[0]))}{dueReminders[0].note ? ` · ${dueReminders[0].note}` : ''}</Text>
              )}
            </View>
            <Ionicons name="chevron-forward" size={18} color={COLORS.textSecondary} />
          </TouchableOpacity>
        )}
        <View style={styles.cardsHeaderRow}>
          <Text style={[styles.cardsTitle, { marginBottom: 0 }]}>Cartões</Text>
          {cardNeedsTotal > 0 && <Text style={styles.cardsTotal}>Em {MONTH_NAMES[currentMonth.getMonth()].toLowerCase()}: {formatCurrency(cardNeedsTotal)}</Text>}
        </View>
        {cards.length === 0 ? (
          <TouchableOpacity style={styles.cardsEmpty} onPress={() => withTip('cards', openAddCard)} activeOpacity={0.8}>
            <Ionicons name="card-outline" size={22} color={COLORS.textSecondary} />
            <View style={{ flex: 1 }}>
              <Text style={styles.cardTileName}>Adicionar cartão</Text>
              <Text style={styles.fixedSub}>Ex: Moey, Revolut, Crédito Agrícola...</Text>
            </View>
            <Ionicons name="add-circle-outline" size={22} color={isDarkMode ? '#FFF' : COLORS.primary} />
          </TouchableOpacity>
        ) : (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.cardsRow} style={{ marginBottom: 16 }}>
            <TouchableOpacity style={[styles.cardTile, styles.cardTileAdd]} onPress={() => withTip('cards', openAddCard)} activeOpacity={0.8}>
              <Ionicons name="add" size={20} color={COLORS.textSecondary} />
              <Text style={[styles.cardTileName, { color: COLORS.textSecondary }]}>Cartão</Text>
            </TouchableOpacity>
            {cards.map((c) => {
              const need = cardNeeds[c.id] || 0;
              return (
                <TouchableOpacity key={c.id} style={styles.cardTile} onPress={() => setCardDetailId(c.id)} activeOpacity={0.8}>
                  <View style={[styles.cardDot, { backgroundColor: c.color }]}><Ionicons name="card-outline" size={16} color="#FFF" /></View>
                  <View style={{ maxWidth: 120 }}>
                    <Text style={styles.cardTileName} numberOfLines={1}>{c.name}</Text>
                    <Text style={styles.cardTileBal} numberOfLines={1}>{need > 0 ? `Precisa de ${formatCurrency(need)}` : 'Sem fixos este mês'}</Text>
                  </View>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        )}

        <View style={styles.quickActions}>
          <TouchableOpacity style={[styles.actionTile, styles.actionTilePrimary]} onPress={() => withTip('tx', openAddTx)} activeOpacity={0.8}>
            <Ionicons name="add-circle-outline" size={24} color="#FFF" />
            <Text style={[styles.actionTileText, { color: '#FFF' }]} numberOfLines={1}>Nova</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.actionTile} onPress={() => withTip('fixedList', openFixedList)} activeOpacity={0.8}>
            <Ionicons name="repeat-outline" size={24} color={isDarkMode ? '#FFF' : COLORS.primary} />
            <Text style={styles.actionTileText} numberOfLines={1}>Fixos</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.actionTile} onPress={() => withTip('plan', () => { setBudgetTab('plan'); setPlanDeleteArmed(null); resetPlanMonth(); setBudgetModalOpen(true); })} activeOpacity={0.8}>
            <Ionicons name="pie-chart-outline" size={24} color={isDarkMode ? '#FFF' : COLORS.primary} />
            <Text style={styles.actionTileText} numberOfLines={1}>Planear</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.actionTile} onPress={() => withTip('fuel', openFuelModal)} activeOpacity={0.8}>
            <Ionicons name="speedometer-outline" size={24} color={isDarkMode ? '#FFF' : COLORS.primary} />
            <Text style={styles.actionTileText} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75}>Combustível</Text>
          </TouchableOpacity>
        </View>

        {renderCalendar()}

        <View style={{ height: 20 }} />

        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Objetivos Financiados</Text>
          <TouchableOpacity style={styles.inlineAddGoalBtn} onPress={() => withTip('goals', openAddGoal)}><Ionicons name="add" size={14} color="#FFF" /><Text style={styles.inlineAddGoalText}>Novo</Text></TouchableOpacity>
        </View>

        {goals.length === 0 ? (
          <View style={[styles.emptyState, { marginBottom: 24, padding: 20 }]}><Text style={styles.emptyTitle}>Nenhum objetivo definido</Text><Text style={styles.emptySub}>Cria metas financeiras (ex: Carro, Viagem) com prazos calculados.</Text></View>
        ) : (
          <View style={{ marginBottom: 20, gap: 10 }}>{goals.map(renderGoalItem)}</View>
        )}

        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Histórico</Text>
          <Text style={styles.sectionCount}>{allMonthTransactions.length}</Text>
        </View>

        {allMonthTransactions.length === 0 ? (
          <View style={styles.emptyState}><Ionicons name="receipt-outline" size={42} color={COLORS.textSecondary} /><Text style={styles.emptyTitle}>Sem transações este mês</Text><Text style={styles.emptySub}>Toca em “Nova” para começar</Text></View>
        ) : (
          allMonthTransactions.map(renderTransactionItem)
        )}

        <TouchableOpacity style={styles.backupCard} onPress={() => setBackupOpen(true)} activeOpacity={0.8}>
          <View style={styles.fixedIcon}><Ionicons name="cloud-upload-outline" size={20} color={isDarkMode ? '#FFF' : COLORS.primary} /></View>
          <View style={{ flex: 1 }}>
            <Text style={styles.fixedTitle}>Cópia de segurança</Text>
            <Text style={styles.fixedSub}>Exporta ou importa os teus dados (ex: trocar de telemóvel)</Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color={COLORS.textSecondary} />
        </TouchableOpacity>
      </ScrollView>

      {renderSnackbar()}

      {renderTipOverlay()}
      {renderGuideOverlay()}
      {renderQuickCatOverlay()}
      {renderImportConfirm()}
      {renderCardPickerOverlay()}

      {/* MODAL: PLANEADOR DE RENDIMENTO */}
      <Modal visible={budgetModalOpen} animationType="slide" transparent onRequestClose={() => setBudgetModalOpen(false)}>
        <View style={styles.modalOverlay}>
          <Pressable style={StyleSheet.absoluteFill} onPress={() => setBudgetModalOpen(false)} />
          <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.sheetContainer}>
            <View style={styles.sheet}>
              <View {...swipeBudget} style={styles.handleArea}><View style={styles.sheetHandle} /></View>
              {renderSheetTitle('Planear Rendimento', 'plan')}
              <View style={styles.segment}>
                {[['plan', 'Planear'], ['history', `Histórico (${budgetHistory.length})`]].map(([key, label]) => (
                  <TouchableOpacity key={key} onPress={() => { setBudgetTab(key); setPlanDeleteArmed(null); }} style={[styles.segmentItem, budgetTab === key && styles.segmentItemActive]} activeOpacity={0.8}>
                    <Text style={[styles.segmentText, budgetTab === key && styles.segmentTextActive]}>{label}</Text>
                  </TouchableOpacity>
                ))}
              </View>
              
              <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
                {budgetTab === 'history' ? (
                  budgetHistory.length === 0 ? (
                    <View style={[styles.emptyState, { padding: 24, marginTop: 12 }]}>
                      <Ionicons name="time-outline" size={38} color={COLORS.textSecondary} />
                      <Text style={styles.emptyTitle}>Ainda não guardaste nenhum plano</Text>
                      <Text style={styles.emptySub}>Quando tocares em “Concluído” no planeamento, o plano do mês fica guardado aqui.</Text>
                    </View>
                  ) : (
                    <View style={{ marginTop: 14 }}>{budgetHistory.map(renderPlanHistoryItem)}</View>
                  )
                ) : (
                <>
                <View style={styles.planMonthRow}>
                  <TouchableOpacity onPress={() => shiftPlanMonth(-1)} style={styles.monthBtn} hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}><Ionicons name="chevron-back" size={20} color={COLORS.textPrimary} /></TouchableOpacity>
                  <View style={{ alignItems: 'center', minWidth: 150 }}>
                    <Text style={styles.planMonthText}>{planMonthLabel}</Text>
                    {!isPlanCurrentMonth && (
                      <TouchableOpacity onPress={resetPlanMonth} hitSlop={{ top: 6, bottom: 6, left: 10, right: 10 }}><Text style={styles.planMonthReset}>Voltar ao mês atual</Text></TouchableOpacity>
                    )}
                  </View>
                  <TouchableOpacity onPress={() => shiftPlanMonth(1)} style={styles.monthBtn} hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}><Ionicons name="chevron-forward" size={20} color={COLORS.textPrimary} /></TouchableOpacity>
                </View>
                <Text style={styles.inputLabel}>Rendimento do mês (€)</Text>
                <TextInput value={budgetIncome} onChangeText={setBudgetIncome} placeholder="Ex: 1200" placeholderTextColor={COLORS.textSecondary} keyboardType="decimal-pad" style={styles.input} />

                <View style={styles.budgetSwitchRow}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.budgetSwitchTitle}>Abater despesas fixas</Text>
                    <Text style={styles.fixedSub}>{fixedByCard.total > 0 ? `${formatCurrency(fixedByCard.total)} em ${planMonthLower} (${fixedByCard.count} ${fixedByCard.count === 1 ? 'fixo' : 'fixos'})` : `Sem despesas fixas em ${planMonthLower}`}</Text>
                  </View>
                  <Switch value={budgetDeductFixed} onValueChange={setBudgetDeductFixed} trackColor={{ false: COLORS.border, true: COLORS.primary }} thumbColor="#FFF" />
                </View>

                <View style={styles.budgetBar2}>
                  {planFixedShown && (
                    <View style={{ flex: Math.min(fixedByCard.total, parsedIncome), flexDirection: 'row' }}>
                      {planFixedSegs.map((sg) => <View key={`fs-${sg.key}`} style={{ flex: sg.amount, backgroundColor: sg.color }} />)}
                    </View>
                  )}
                  {budgetCats.map((c) => (c.percent > 0 && planDivFlex(c) > 0 ? <View key={`bar-${c.id}`} style={{ flex: planDivFlex(c), backgroundColor: getBudgetColor(c) }} /> : null))}
                  {totalPercUsed < 100 && planDivFlex({ percent: 100 - totalPercUsed }) > 0 && (
                    <View style={{ flex: planDivFlex({ percent: 100 - totalPercUsed }), backgroundColor: COLORS.border }} />
                  )}
                </View>

                <View style={[styles.sectionHeader, { marginTop: 18, marginBottom: 8 }]}>
                  <View>
                    <Text style={[styles.sectionTitle, { fontSize: 16 }]}>Divisão</Text>
                    <Text style={styles.fixedSub}>Toca no nome para o mudar</Text>
                  </View>
                  {budgetCats.length < 6 && (
                    <TouchableOpacity style={styles.inlineAddGoalBtn} onPress={addBudgetCategory}><Ionicons name="add" size={14} color="#FFF" /><Text style={styles.inlineAddGoalText}>Adicionar</Text></TouchableOpacity>
                  )}
                </View>

                <View style={styles.planListCard}>
                  {planFixedShown && (
                    <View style={styles.planRow}>
                      <View style={styles.planRowTop}>
                        <View style={[styles.dot, { backgroundColor: COLORS.textSecondary }]} />
                        <Text style={styles.planFixedLabel}>Despesas fixas <Text style={{ opacity: 0.6 }}>· {fixedByCard.count}</Text></Text>
                        <Text style={styles.planValue}>{formatCurrency(fixedByCard.total)}</Text>
                      </View>
                      {planFixedSegs.some((sg) => sg.key !== 'none') && (
                        <View style={{ marginTop: 6, gap: 3 }}>
                          {planFixedSegs.map((sg) => (
                            <View key={`fsr-${sg.key}`} style={styles.planSubRow}>
                              <View style={[styles.cardDotSm, { backgroundColor: sg.color }]} />
                              <Text style={styles.planSubLabel} numberOfLines={1}>{sg.name}</Text>
                              <Text style={styles.planSubValue}>{formatCurrency(sg.amount)}</Text>
                            </View>
                          ))}
                        </View>
                      )}
                    </View>
                  )}
                  {budgetCats.map((c, i) => (
                    <View key={c.id} style={[styles.planRow, (i > 0 || planFixedShown) && styles.planRowBorder]}>
                      <View style={styles.planRowTop}>
                        <View style={[styles.dot, { backgroundColor: getBudgetColor(c) }]} />
                        <TextInput value={c.name} onChangeText={(val) => updateBudgetCategoryName(c.id, val)} onEndEditing={() => { if (!c.name.trim()) updateBudgetCategoryName(c.id, DEFAULT_BUDGET_CATS.find((d) => d.id === c.id)?.name || 'Nova divisão'); }} maxLength={20} placeholder="Ex: Lazer, Viagens..." placeholderTextColor={COLORS.textSecondary} style={styles.planNameInput} />
                        <Text style={styles.planValue}>{formatCurrency((baseForBudget * c.percent) / 100)}</Text>
                        {c.isDeletable ? (
                          <TouchableOpacity onPress={() => removeBudgetCategory(c.id)} style={styles.planTrash} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                            <Ionicons name="trash-outline" size={18} color={COLORS.textSecondary} />
                          </TouchableOpacity>
                        ) : null}
                      </View>
                      <View style={styles.planRowBottom}>
                        <TouchableOpacity style={[styles.budgetPercBtn, { marginLeft: 0, paddingVertical: 6 }]} onPress={() => openPercentagePicker(c.id)}>
                          <Text style={styles.budgetPercText}>{c.percent}%</Text>
                          <Ionicons name="chevron-down" size={14} color={COLORS.primary} />
                        </TouchableOpacity>
                        {cards.length > 0 && <View style={{ flex: 1, marginLeft: 8 }}>{renderCardChips(c.cardId, (id) => setBudgetCardId(c.id, id), true)}</View>}
                      </View>
                    </View>
                  ))}
                </View>
                {totalPercUsed < 100 && <Text style={[styles.errorText, { color: COLORS.textSecondary, marginTop: 8 }]}>Restam {100 - totalPercUsed}% livres.</Text>}
                {planFixedOverIncome && <Text style={[styles.errorText, { marginTop: 6 }]}>As despesas fixas são maiores do que o rendimento.</Text>}

                {planCardSummary.length > 0 && renderTransferBlock(planMonthKey, planCardSummary.map((r) => ({ key: r.id, name: r.name, color: r.color, total: r.total })), planUnassigned)}

                {fixedByCard.count > 0 && (
                  <View style={styles.planSummary}>
                    <View style={styles.planCounterRow}>
                      <Text style={styles.planSummaryTitle}>Despesas fixas de {planMonthLower}</Text>
                      <Text style={styles.planCounter}>{formatCurrency(fixedByCard.total)}</Text>
                    </View>
                    {[
                      ...cards.map((c) => ({ key: c.id, name: c.name, color: c.color })),
                      { key: 'none', name: 'Sem cartão', color: COLORS.textSecondary },
                    ].map((g) => {
                      const items = fixedByCard.items.filter((it) => (g.key === 'none' ? !it.cardId : it.cardId === g.key)).sort((a, b) => a.sortDay - b.sortDay);
                      if (items.length === 0) return null;
                      const sub = items.reduce((sum, it) => sum + it.amount, 0);
                      return (
                        <View key={`fg-${g.key}`} style={{ gap: 4 }}>
                          <View style={styles.planGroupHead}>
                            <View style={[styles.cardDotSm, { backgroundColor: g.color }]} />
                            <Text style={styles.planGroupName} numberOfLines={1}>{g.name}</Text>
                            <Text style={styles.planSubValue}>{formatCurrency(sub)}</Text>
                          </View>
                          {items.map((it) => (
                            <View key={`fi-${it.id}`} style={styles.planFixedItem}>
                              <Text style={styles.planFixedTitle} numberOfLines={1}>{it.title}</Text>
                              <Text style={styles.planFixedWhen}>{it.when}</Text>
                              <Text style={styles.planFixedAmount}>{formatCurrency(it.amount)}</Text>
                            </View>
                          ))}
                        </View>
                      );
                    })}
                  </View>
                )}

                <TouchableOpacity style={styles.saveBtn} onPress={concludePlan}>
                  <Text style={styles.saveBtnText}>Concluído</Text>
                </TouchableOpacity>
                </>
                )}
              </ScrollView>

              {/* SUB-MODAL INTERNO: PICKER EM VIEW ABSOLUTA (Garante compatibilidade total iOS) */}
              {percPickerOpen && (
                <View style={[StyleSheet.absoluteFill, { zIndex: 999, elevation: 999 }]}>
                  <View style={styles.modalOverlay}>
                    <Pressable style={StyleSheet.absoluteFill} onPress={() => setPercPickerOpen(false)} />
                    <View style={[styles.sheet, { maxHeight: '60%', paddingBottom: 20 }]}>
                      <View {...swipePicker} style={styles.handleArea}><View style={styles.sheetHandle} /></View>
                      <Text style={styles.sheetTitle}>Escolhe a Percentagem</Text>
                      <Text style={styles.sheetSub}>O limite máximo atual é {activePickerMaxAllowed}%.</Text>
                      <FlatList 
                        data={pickerOptions} 
                        keyExtractor={(item) => item.toString()} 
                        showsVerticalScrollIndicator={false} 
                        renderItem={({ item }) => (
                          <TouchableOpacity style={styles.pickerOptionBtn} onPress={() => selectPercentage(item)} >
                            <Text style={styles.pickerOptionText}>{item}%</Text>
                          </TouchableOpacity>
                        )} 
                      />
                    </View>
                  </View>
                </View>
              )}

            </View>
          </KeyboardAvoidingView>
          {renderInfoOverlay()}
          {renderCardPickerOverlay()}
          {renderSnackbar()}
        </View>
      </Modal>

      {/* MODAL: COMBUSTÍVEL / VIAGEM */}
      <Modal visible={fuelModalOpen} animationType="slide" transparent onRequestClose={() => setFuelModalOpen(false)}>
        <View style={styles.modalOverlay}>
          <Pressable style={StyleSheet.absoluteFill} onPress={() => setFuelModalOpen(false)} />
          <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.sheetContainer}>
            <View style={styles.sheet}>
              <View {...swipeFuel} style={styles.handleArea}><View style={styles.sheetHandle} /></View>
              {renderSheetTitle('Combustível', 'fuel')}
              <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingBottom: 12 }}>
                <View style={styles.segment}>
                  {[['trip', 'Viagem'], ['month', 'Mensal'], ['history', 'Histórico']].map(([key, label]) => (
                    <TouchableOpacity key={key} onPress={() => setFuelTab(key)} style={[styles.segmentItem, fuelTab === key && styles.segmentItemActive]} activeOpacity={0.8}>
                      <Text style={[styles.segmentText, fuelTab === key && styles.segmentTextActive]}>{label}</Text>
                    </TouchableOpacity>
                  ))}
                </View>

                {fuelTab === 'history' ? (
                  (fuel.history || []).length === 0 ? (
                    <View style={[styles.emptyState, { marginTop: 16, padding: 24 }]}>
                      <Ionicons name="time-outline" size={36} color={COLORS.textSecondary} />
                      <Text style={styles.emptyTitle}>Sem registos guardados</Text>
                      <Text style={styles.emptySub}>Faz um cálculo e toca em “Concluído” para o guardares aqui com nome, data e hora.</Text>
                    </View>
                  ) : (
                    <View style={{ marginTop: 16, gap: 10 }}>
                      {histAvg && histAvg.count >= 2 && (
                        <View style={styles.fuelEstCard}>
                          <Text style={styles.fuelEstTitle}>Média dos últimos {histAvg.count} meses</Text>
                          <View style={styles.fuelStatGrid}>
                            {[
                              ['Consumo', `${fmt1(histAvg.cons)} L/100`],
                              ['Custo por km', formatCurrencyPrecise(histAvg.costPerKm)],
                              ['Gasto por mês', formatCurrency(histAvg.perMonth)],
                            ].map(([label, value]) => (
                              <View key={label} style={styles.fuelStat}><Text style={styles.fuelStatLabel}>{label}</Text><Text style={styles.fuelStatValue} numberOfLines={1}>{value}</Text></View>
                            ))}
                          </View>
                          <Text style={styles.fuelHint}>Soma vários meses seguidos, por isso o nível do depósito no início e no fim de cada mês quase não influencia.</Text>
                        </View>
                      )}
                      {fuel.history.map((h) => (
                        <TouchableOpacity key={h.id} style={styles.goalCard} activeOpacity={0.85} onPress={() => setFuelDetailId(h.id)}>
                          <View style={styles.goalHeaderRow}>
                            <View style={{ flex: 1, marginRight: 10 }}>
                              <Text style={styles.goalCardTitle} numberOfLines={1}>{h.name}</Text>
                              <Text style={styles.fuelRefuelSub}>{h.mode === 'trip' ? 'Viagem pontual' : 'Gasto mensal'} · {formatFullDate(h.createdAt)}</Text>
                            </View>
                            <TouchableOpacity onPress={() => removeFuelRecord(h.id)} hitSlop={10}><Ionicons name="trash-outline" size={18} color={COLORS.expense} /></TouchableOpacity>
                          </View>
                          <View style={styles.goalGrid}>
                            <View><Text style={styles.goalLabel}>Custo</Text><Text style={[styles.goalValue, { color: COLORS.expense }]}>{formatCurrency(h.cost)}</Text></View>
                            <View style={{ alignItems: 'center' }}><Text style={styles.goalLabel}>Distância</Text><Text style={styles.goalValue}>{formatKm(h.km)}</Text></View>
                            <View style={{ alignItems: 'flex-end' }}><Text style={styles.goalLabel}>Consumo</Text><Text style={styles.goalValue}>{h.consumption.toFixed(1).replace('.', ',')} L/100</Text></View>
                          </View>
                          <Text style={styles.fuelRefuelSub}>{h.startDate ? `${h.startDate} → ${h.endDate}` : formatDateOnly(h.createdAt)}{h.days ? ` (${h.days} ${h.days === 1 ? 'dia' : 'dias'})` : ''}{h.price ? ` · ${formatCurrency(h.price)}/L` : ''}{h.fuelType ? ` · ${h.fuelType === 'diesel' ? 'Gasóleo' : 'Gasolina'}` : ''}</Text>
                          <View style={styles.fuelCardHint}><Text style={styles.fuelRefuelSub}>Ver todos os detalhes</Text><Ionicons name="chevron-forward" size={14} color={COLORS.textSecondary} /></View>
                        </TouchableOpacity>
                      ))}
                    </View>
                  )
                ) : fuelTab === 'trip' ? (
                  <>
                    <Text style={styles.fuelTripIntro}>Preenche os 3 valores e vê logo quanto custa a viagem.</Text>
                    {renderUnitInput('Distância da viagem', 'navigate-outline', tripKm, setTripKm, 'Ex: 35', 'km')}
                    {renderUnitInput('Consumo (computador de bordo)', 'water-outline', tripCons, setTripCons, 'Ex: 6,4', 'L/100 km')}
                    {renderUnitInput('Preço do combustível', 'pricetag-outline', fuel.price, (v) => updateFuel({ price: v }), 'Ex: 1,65', '€/L')}
                    <View style={styles.tripResult}>
                      {tripCalc ? (
                        <>
                          <Text style={styles.tripResultLabel}>Custo da viagem</Text>
                          <Text style={styles.tripResultValue}>{formatCurrency(tripCalc.cost)}</Text>
                          <View style={styles.tripResultRow}>
                            <View style={styles.tripChip}><Text style={styles.tripChipLabel}>Combustível</Text><Text style={styles.tripChipValue}>{formatLiters(tripCalc.liters)}</Text></View>
                            <View style={styles.tripChip}><Text style={styles.tripChipLabel}>Custo por km</Text><Text style={styles.tripChipValue}>{formatCurrencyPrecise(tripCalc.costPerKm)}</Text></View>
                          </View>
                        </>
                      ) : (
                        <>
                          <Ionicons name="calculator-outline" size={30} color="rgba(255,255,255,0.85)" />
                          <Text style={styles.tripResultEmpty}>Preenche os 3 campos para ver o custo</Text>
                        </>
                      )}
                    </View>
                  </>
                ) : (
                  <>
                    <Text style={styles.fuelSectionTitle}>1 · Início do mês</Text>
                    <View style={styles.freqRow}>
                      <TouchableOpacity onPress={() => updateFuel({ type: 'gasoline' })} style={[styles.freqPill, fuel.type === 'gasoline' && styles.freqPillActive]}><Text style={[styles.freqPillText, fuel.type === 'gasoline' && styles.freqPillTextActive]}>Gasolina</Text></TouchableOpacity>
                      <TouchableOpacity onPress={() => updateFuel({ type: 'diesel' })} style={[styles.freqPill, fuel.type === 'diesel' && styles.freqPillActive]}><Text style={[styles.freqPillText, fuel.type === 'diesel' && styles.freqPillTextActive]}>Gasóleo</Text></TouchableOpacity>
                    </View>
                    <View style={styles.splitInputRow}>
                      <View style={{ flex: 1 }}><Text style={styles.splitInputSubLabel}>Km no início do mês</Text><TextInput value={fuel.initialKm} onChangeText={onInitialKmChange} placeholder="Ex: 85000" placeholderTextColor={COLORS.textSecondary} keyboardType="number-pad" style={styles.input} /></View>
                      <View style={{ flex: 1 }}><Text style={styles.splitInputSubLabel}>Data de início</Text>{renderDateField(fuel.initialDate, () => openDatePicker('initial'), 'Escolher data')}</View>
                    </View>

                    <Text style={styles.fuelSectionTitle}>2 · Abastecimentos</Text>
                    <Text style={styles.fuelHint}>Regista cada vez que abasteces. Para o cálculo ficar certo, começa e acaba o mês com o depósito cheio.</Text>
                    <View style={styles.splitInputRow}>
                      <View style={{ flex: 1 }}><Text style={styles.splitInputSubLabel}>Valor pago (€)</Text><TextInput value={refuelAmount} onChangeText={setRefuelAmount} placeholder="Ex: 50" placeholderTextColor={COLORS.textSecondary} keyboardType="decimal-pad" style={styles.input} /></View>
                      <View style={{ flex: 1 }}><Text style={styles.splitInputSubLabel}>Preço por litro (€)</Text><TextInput value={fuel.price} onChangeText={(v) => updateFuel({ price: v })} placeholder="Ex: 1,65" placeholderTextColor={COLORS.textSecondary} keyboardType="decimal-pad" style={styles.input} /></View>
                    </View>
                    <View style={styles.splitInputRow}>
                      <View style={{ flex: 1 }}><Text style={styles.splitInputSubLabel}>Km do carro agora</Text><TextInput value={refuelKm} onChangeText={setRefuelKm} placeholder="Ex: 85240" placeholderTextColor={COLORS.textSecondary} keyboardType="number-pad" style={styles.input} /></View>
                      <View style={{ flex: 1 }}><Text style={styles.splitInputSubLabel}>Dia</Text>{renderDateField(refuelDateStr, () => openDatePicker('refuel'), 'Escolher dia')}</View>
                    </View>
                    <View style={styles.budgetSwitchRow}>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.budgetSwitchTitle}>Enchi até ao topo</Text>
                        <Text style={styles.fixedSub}>Com 2 ou mais depósitos cheios (e os km), o consumo fica exato.</Text>
                      </View>
                      <Switch value={refuelFull} onValueChange={setRefuelFull} trackColor={{ false: COLORS.border, true: COLORS.primary }} thumbColor="#FFF" />
                    </View>
                    <TouchableOpacity style={[styles.saveBtn, { marginTop: 14 }]} onPress={addRefuel}><Text style={styles.saveBtnText}>Registar abastecimento</Text></TouchableOpacity>

                    {fuelRefuelRows.length > 0 && (
                      <View style={{ marginTop: 14, gap: 8 }}>
                        {[...fuelRefuelRows].reverse().map((r) => (
                          <TouchableOpacity key={r.id} style={styles.fuelRefuelRow} activeOpacity={0.8} onPress={() => setRefuelDetailId(r.id)}>
                            <View style={{ flex: 1 }}>
                              <Text style={styles.fuelRefuelTitle}>{formatCurrency(r.amount)} · {formatLiters(r.liters)}</Text>
                              <Text style={styles.fuelRefuelSub}>{r.dateOnly ? formatDateOnly(r.date) : formatFullDate(r.date)} · {formatCurrency(r.price)}/L{r.full ? ' · cheio' : ''}</Text>
                              {r.km ? (
                                <Text style={styles.fuelRefuelKm}>{formatKm(r.km)}{r.dist ? ` · +${formatKm(r.dist)} desde o anterior · ${r.cons.toFixed(1).replace('.', ',')} L/100km` : ''}</Text>
                              ) : null}
                            </View>
                            <Ionicons name="chevron-forward" size={16} color={COLORS.textSecondary} style={{ marginRight: 12 }} />
                            <TouchableOpacity onPress={() => removeRefuel(r.id)} hitSlop={10}><Ionicons name="trash-outline" size={18} color={COLORS.expense} /></TouchableOpacity>
                          </TouchableOpacity>
                        ))}
                      </View>
                    )}

                    {fuelSoFar && (
                      <View style={styles.fuelSoFar}>
                        <Text style={styles.fuelSoFarLabel}>Até ao momento</Text>
                        <Text style={[styles.fuelSoFarValue, { color: greenText }]}>{formatCurrency(fuelSoFar.spent)}</Text>
                        <View style={styles.fuelStatGrid}>
                          {[
                            ['Abastecimentos', String(fuelSoFar.count)],
                            ['Litros', formatLiters(fuelSoFar.liters)],
                            fuelSoFar.avgPrice !== null ? ['Preço médio', `${formatCurrency(fuelSoFar.avgPrice)}/L`] : null,
                            fuelSoFar.km !== null ? ['Km feitos', formatKm(fuelSoFar.km)] : null,
                            fuelSoFar.consumption !== null ? ['Consumo', `${fuelSoFar.consumption.toFixed(1).replace('.', ',')} L/100`] : null,
                            fullTank ? ['Consumo exato', `${fullTank.cons.toFixed(1).replace('.', ',')} L/100`] : null,
                            fuelSoFar.costPerKm !== null ? ['Custo por km', formatCurrencyPrecise(fuelSoFar.costPerKm)] : null,
                            fuelSoFar.perDay !== null ? ['Gasto por dia', formatCurrency(fuelSoFar.perDay)] : null,
                            fuelSoFar.projection !== null ? ['Estimativa do mês', formatCurrency(fuelSoFar.projection)] : null,
                          ].filter(Boolean).map(([label, value]) => (
                            <View key={label} style={styles.fuelStat}><Text style={styles.fuelStatLabel}>{label}</Text><Text style={styles.fuelStatValue} numberOfLines={1}>{value}</Text></View>
                          ))}
                        </View>
                        {fuelSoFar.km === null && <Text style={styles.fuelHint}>Indica os km do carro nos abastecimentos para veres também o consumo e o custo por km.</Text>}
                      </View>
                    )}

                    <Text style={styles.fuelSectionTitle}>3 · Fim do mês</Text>
                    <View style={styles.splitInputRow}>
                      <View style={{ flex: 1 }}><Text style={styles.splitInputSubLabel}>Km atuais do carro</Text><TextInput value={fuelEndKm} onChangeText={setFuelEndKm} placeholder={fuelCalc.lastRefKm ? `Auto: ${fuelCalc.lastRefKm}` : 'Ex: 85600'} placeholderTextColor={COLORS.textSecondary} keyboardType="number-pad" style={styles.input} /></View>
                      <View style={{ flex: 1 }}><Text style={styles.splitInputSubLabel}>Data</Text>{renderDateField(fuelEndDate, () => openDatePicker('end'), 'Escolher data')}</View>
                    </View>
                    {fuelCalc.lastRefKm ? <Text style={styles.fuelHint}>Se deixares vazio, usamos os km do último abastecimento ({formatKm(fuelCalc.lastRefKm)}).</Text> : null}

                    <View style={styles.budgetResultContainer}>
                      {fuelCalc.error ? (
                        <Text style={[styles.errorText, { color: COLORS.textSecondary }]}>{fuelCalc.error}</Text>
                      ) : (
                        <View style={styles.budgetDetails}>
                          {resultRow('Km percorridos', formatKm(fuelCalc.km))}
                          {fuelCalc.kmDay !== null && resultRow('Km por dia', formatKm(fuelCalc.kmDay))}
                          {resultRow('Consumo médio', `${fuelCalc.consumption.toFixed(1).replace('.', ',')} L/100km`)}
                          {resultRow('Custo por km', formatCurrencyPrecise(fuelCalc.costPerKm))}
                          {resultRow('Pago no período', formatCurrency(fuelCalc.cost))}
                          {fuelCalc.perDay !== null && resultRow('Gasto por dia', formatCurrency(fuelCalc.perDay))}
                          {fuelCalc.perMonth !== null && resultRow('Gasto estimado por mês', formatCurrency(fuelCalc.perMonth), true)}
                        </View>

                      )}
                    </View>

                    {fuelCalcValid && (
                      <View style={styles.fuelEstCard}>
                        <Text style={styles.fuelEstTitle}>Estimativa pelos km</Text>
                        {fuelEst ? (
                          <>
                            <Text style={[styles.fuelEstValue, { color: greenText }]}>{formatCurrency(fuelEst.cost)}</Text>
                            <Text style={styles.fuelHint}>{fuelRefCons.source === 'full' ? `Com o consumo exato dos teus depósitos cheios (${fmt1(fuelRefCons.cons)} L/100 km)` : `Com a média dos últimos ${histAvg.count} ${histAvg.count === 1 ? 'mês' : 'meses'} (${fmt1(fuelRefCons.cons)} L/100 km)`} e o preço médio de {formatCurrency(fuelEst.avgP)}/L.</Text>
                          </>
                        ) : (
                          <Text style={styles.fuelHint}>Marca “Enchi até ao topo” em 2 ou mais abastecimentos (com os km), ou guarda mais meses, para teres esta estimativa.</Text>
                        )}
                        {fuelWarn ? <Text style={styles.fuelWarn}>{fuelWarn}</Text> : null}
                        <Text style={styles.fuelHint}>O que pagaste é exato. O consumo e o custo por km são estimativas quando o depósito não estava cheio no início e no fim.</Text>
                      </View>
                    )}
                  </>
                )}

                <TouchableOpacity style={[styles.saveBtn, fuelDoneGhost && styles.saveBtnGhost]} onPress={handleFuelDone}><Text style={[styles.saveBtnText, fuelDoneGhost && { color: COLORS.primary }]}>{fuelDoneLabel}</Text></TouchableOpacity>
              </ScrollView>
            </View>
          </KeyboardAvoidingView>
          {renderDatePickerOverlay()}
          {renderSaveFuelOverlay()}
          {renderInfoOverlay()}
          {renderRefuelDetailOverlay()}
          {renderFuelDetailOverlay()}
          {renderSnackbar()}
        </View>
      </Modal>

      {/* MODAL: OBJETIVOS */}
      <Modal visible={goalModalOpen} animationType="slide" transparent onRequestClose={() => setGoalModalOpen(false)}>
        <View style={styles.modalOverlay}>
          <Pressable style={StyleSheet.absoluteFill} onPress={() => setGoalModalOpen(false)} />
          <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.sheetContainer}>
            <View style={styles.sheet}>
              <View {...swipeGoal} style={styles.handleArea}><View style={styles.sheetHandle} /></View>
              {renderSheetTitle(goalIdToEdit ? 'Editar Objetivo' : 'Novo Objetivo Financiado', 'goals')}
              <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
                <Text style={styles.inputLabel}>Título do Objetivo</Text><TextInput value={goalTitle} onChangeText={setGoalTitle} placeholder="Ex: Comprar Carro, Viagem..." placeholderTextColor={COLORS.textSecondary} style={styles.input} />
                <Text style={styles.inputLabel}>Valor Alvo (€)</Text><TextInput value={goalAmount} onChangeText={setGoalAmount} placeholder="0,00" placeholderTextColor={COLORS.textSecondary} keyboardType="decimal-pad" style={styles.input} />
                <View style={styles.splitInputRow}>
                  <View style={{ flex: 1 }}><Text style={styles.splitInputSubLabel}>Mês Alvo (1-12)</Text><TextInput value={goalMonth} onChangeText={setGoalMonth} placeholder="Ex: 12" placeholderTextColor={COLORS.textSecondary} keyboardType="number-pad" maxLength={2} style={styles.input} /></View>
                  <View style={{ flex: 1 }}><Text style={styles.splitInputSubLabel}>Ano Alvo</Text><TextInput value={goalYear} onChangeText={setGoalYear} placeholder={`Ex: ${new Date().getFullYear()}`} placeholderTextColor={COLORS.textSecondary} keyboardType="number-pad" maxLength={4} style={styles.input} /></View>
                </View>
                <TouchableOpacity style={styles.saveBtn} onPress={saveGoal}><Text style={styles.saveBtnText}>{goalIdToEdit ? 'Atualizar' : 'Criar Objetivo'}</Text></TouchableOpacity>
              </ScrollView>
            </View>
          </KeyboardAvoidingView>
          {renderInfoOverlay()}
          {renderSnackbar()}
        </View>
      </Modal>

      {/* MODAL: DETALHES DO DIA */}
      <Modal visible={dayModalOpen} animationType="slide" transparent onRequestClose={() => setDayModalOpen(false)}>
        <View style={styles.modalOverlay}>
          <Pressable style={StyleSheet.absoluteFill} onPress={() => setDayModalOpen(false)} />
          <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.sheetContainer}>
            <View style={styles.sheet}>
              <View {...swipeDay} style={styles.handleArea}><View style={styles.sheetHandle} /></View>
              {renderSheetTitle(`${selectedDay} de ${MONTH_NAMES[currentMonth.getMonth()]}`, 'day')}
              <View style={styles.dayAddRow}>
                <TouchableOpacity style={[styles.dayAddBtn, { backgroundColor: COLORS.expense }]} onPress={() => addTxForDay('expense')} activeOpacity={0.8}>
                  <Ionicons name="remove-circle-outline" size={20} color="#FFF" /><Text style={styles.dayAddText}>Despesa</Text>
                </TouchableOpacity>
                <TouchableOpacity style={[styles.dayAddBtn, { backgroundColor: COLORS.income }]} onPress={() => addTxForDay('income')} activeOpacity={0.8}>
                  <Ionicons name="add-circle-outline" size={20} color="#FFF" /><Text style={styles.dayAddText}>Ganho</Text>
                </TouchableOpacity>
              </View>
              <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingBottom: 20 }}>
                {dayTransactions.length === 0 ? (
                  <View style={[styles.emptyState, { marginTop: 10, padding: 20 }]}><Text style={styles.emptyTitle}>Nenhum movimento</Text></View>
                ) : dayTransactions.map(renderTransactionItem)}
              </ScrollView>
            </View>
          </KeyboardAvoidingView>
          {renderDatePickerOverlay()}
          {renderQuickCatOverlay()}
          {renderInfoOverlay()}
          {renderCardPickerOverlay()}
          {renderSnackbar()}
        </View>
      </Modal>

      {/* MODAL: TRANSAÇÃO */}
      <Modal visible={txModalOpen} animationType="slide" transparent onRequestClose={() => setTxModalOpen(false)}>
        <View style={styles.modalOverlay}>
          <Pressable style={StyleSheet.absoluteFill} onPress={() => setTxModalOpen(false)} />
          <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.sheetContainer}>
            <View style={styles.sheet}>
              <View {...swipeTx} style={styles.handleArea}><View style={styles.sheetHandle} /></View>
              {renderSheetTitle('Nova transação', 'tx')}
              <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
                <View style={styles.typeRow}>
                  <TouchableOpacity onPress={() => setTxType('expense')} style={[styles.typePill, txType === 'expense' && { backgroundColor: COLORS.expense, borderColor: COLORS.expense }]}><Ionicons name="arrow-down-circle" size={18} color={txType === 'expense' ? '#FFF' : COLORS.expense} /><Text style={[styles.typePillText, { color: txType === 'expense' ? '#FFF' : COLORS.expense }]}>Despesa</Text></TouchableOpacity>
                  <TouchableOpacity onPress={() => setTxType('income')} style={[styles.typePill, txType === 'income' && { backgroundColor: COLORS.income, borderColor: COLORS.income }]}><Ionicons name="arrow-up-circle" size={18} color={txType === 'income' ? '#FFF' : COLORS.income} /><Text style={[styles.typePillText, { color: txType === 'income' ? '#FFF' : COLORS.income }]}>Ganho</Text></TouchableOpacity>
                </View>
                <Text style={styles.inputLabel}>Valor (€)</Text><TextInput value={txAmount} onChangeText={setTxAmount} placeholder="0,00" placeholderTextColor={COLORS.textSecondary} keyboardType="decimal-pad" style={[styles.input, styles.inputAmount]} autoFocus />
                <Text style={styles.inputLabel}>Categoria</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.catChipsRow} keyboardShouldPersistTaps="handled">
                  {renderNewCatChip('tx')}
                  {categories.map((c) => {
                    const active = c.id === txCategoryId;
                    return (
                      <TouchableOpacity key={c.id} onPress={() => setTxCategoryId(c.id)} style={[styles.catChip, active && { backgroundColor: COLORS.primary, borderColor: COLORS.primary }]}>
                        <Ionicons name={c.icon} size={16} color={active ? '#FFF' : COLORS.primary} /><Text style={[styles.catChipText, { color: active ? '#FFF' : COLORS.primary }]}>{c.name}</Text>
                      </TouchableOpacity>
                    );
                  })}
                </ScrollView>
                {cards.length > 0 && (
                  <>
                    <Text style={styles.inputLabel}>{txType === 'income' ? 'Em que cartão entra? (opcional)' : txType === 'expense' ? 'De que cartão sai? (opcional)' : 'Cartão (opcional)'}</Text>
                    {renderCardChips(txCardId, setTxCardId)}
                  </>
                )}
                <Text style={styles.inputLabel}>Dia</Text>
                {renderDateField(txDateStr, () => openDatePicker('txDate'), 'Escolher dia')}
                <Text style={styles.inputLabel}>Descrição (opcional)</Text><TextInput value={txTitle} onChangeText={setTxTitle} placeholder={TX_PLACEHOLDERS[txType] || 'Ex: Café, Salário...'} placeholderTextColor={COLORS.textSecondary} style={styles.input} />
                <TouchableOpacity style={styles.saveBtn} onPress={saveTransaction}><Text style={styles.saveBtnText}>Guardar</Text></TouchableOpacity>
              </ScrollView>
            </View>
          </KeyboardAvoidingView>
          {renderDatePickerOverlay()}
          {renderQuickCatOverlay()}
          {renderInfoOverlay()}
          {renderCardPickerOverlay()}
          {renderSnackbar()}
        </View>
      </Modal>

      {/* MODAL: FORMULÁRIO DE CARTÃO */}
      <Modal visible={cardFormOpen} animationType="slide" transparent onRequestClose={() => setCardFormOpen(false)}>
        <View style={styles.modalOverlay}>
          <Pressable style={StyleSheet.absoluteFill} onPress={() => setCardFormOpen(false)} />
          <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.sheetContainer}>
            <View style={styles.sheet}>
              <View {...swipeCardForm} style={styles.handleArea}><View style={styles.sheetHandle} /></View>
              {renderSheetTitle(cardEditId ? 'Editar cartão' : 'Novo cartão', 'cards')}
              <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingBottom: 12 }}>
                <Text style={styles.inputLabel}>Nome do cartão</Text>
                <TextInput value={cardName} onChangeText={setCardName} placeholder="Ex: Moey, Revolut, Crédito Agrícola..." placeholderTextColor={COLORS.textSecondary} style={styles.input} maxLength={24} />
                <Text style={styles.inputLabel}>Cor</Text>
                <View style={styles.cardColorRow}>
                  {CARD_COLORS.map((col) => (
                    <TouchableOpacity key={col} onPress={() => setCardColor(col)} style={[styles.cardColorDot, { backgroundColor: col }, cardColor === col && styles.cardColorDotActive]}>
                      {cardColor === col && <Ionicons name="checkmark" size={18} color="#FFF" />}
                    </TouchableOpacity>
                  ))}
                </View>
                <Text style={styles.cardHint}>Depois, ao criar um movimento fixo, escolhe este cartão. Aqui vais ver quanto ele precisa de ter em cada mês.</Text>
                <TouchableOpacity style={styles.saveBtn} onPress={saveCard}><Text style={styles.saveBtnText}>{cardEditId ? 'Guardar' : 'Adicionar cartão'}</Text></TouchableOpacity>
                {cardEditId && (
                  <TouchableOpacity onPress={deleteCard} style={{ alignItems: 'center', paddingTop: 16 }}>
                    <Text style={{ color: COLORS.expense, fontWeight: '700' }}>{cardDeleteArmed ? 'Toca de novo para eliminar (os movimentos ficam)' : 'Eliminar cartão'}</Text>
                  </TouchableOpacity>
                )}
              </ScrollView>
            </View>
          </KeyboardAvoidingView>
          {renderInfoOverlay()}
          {renderSnackbar()}
        </View>
      </Modal>

      {/* MODAL: DETALHE DO CARTÃO */}
      <Modal visible={!!cardById[cardDetailId]} animationType="slide" transparent onRequestClose={() => setCardDetailId(null)}>
        <View style={styles.modalOverlay}>
          <Pressable style={StyleSheet.absoluteFill} onPress={() => setCardDetailId(null)} />
          <View style={styles.sheetContainer}>
            <View style={styles.sheet}>
              <View {...swipeCardDetail} style={styles.handleArea}><View style={styles.sheetHandle} /></View>
              {cardById[cardDetailId] ? (() => {
                const c = cardById[cardDetailId];
                const need = cardNeeds[c.id] || 0;
                const monthName = MONTH_NAMES[currentMonth.getMonth()].toLowerCase();
                const monthDebits = allMonthTransactions.filter((t) => t.isRecurring && t.type !== 'income' && t.cardId === c.id);
                const otherSpend = allMonthTransactions.filter((t) => !t.isRecurring && t.type === 'expense' && t.cardId === c.id).reduce((sum, t) => sum + t.amount, 0);
                const linked = recurring.filter((r) => r.cardId === c.id).map((r) => ({ r, st: getFixedStatus(r) })).filter((i) => i.st.state !== 'finished');
                return (
                  <>
                    {renderSheetTitle(c.name, 'cards')}
                    <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 8 }}>
                      <View style={[styles.cardBigBox, { backgroundColor: c.color }]}>
                        <Text style={styles.cardBigLabel}>Precisa de ter em {monthName}</Text>
                        <Text style={styles.cardBigValue}>{formatCurrency(need)}</Text>
                        <Text style={styles.cardBigSub}>{need > 0 ? 'para pagar os débitos fixos deste cartão' : 'Não há débitos fixos neste mês'}</Text>
                      </View>

                      <Text style={[styles.sectionTitle, { fontSize: 15, marginTop: 18, marginBottom: 8 }]}>Débitos fixos em {monthName}</Text>
                      {monthDebits.length === 0 ? (
                        <Text style={styles.fixedSub}>Neste mês não há débitos fixos ligados a este cartão.</Text>
                      ) : monthDebits.map((t) => (
                        <View key={t.id} style={styles.cardDebitRow}>
                          <Text style={styles.cardDebitDate}>{formatDateOnly(t.createdAt).slice(0, 5)}</Text>
                          <Text style={styles.cardDebitTitle} numberOfLines={1}>{t.title}</Text>
                          <Text style={[styles.cardDebitAmount, { color: COLORS.expense }]}>{formatCurrency(t.amount)}</Text>
                        </View>
                      ))}
                      {otherSpend > 0 && <Text style={[styles.fixedSub, { marginTop: 10 }]}>Outras despesas registadas neste cartão em {monthName}: {formatCurrency(otherSpend)}</Text>}

                      <Text style={[styles.sectionTitle, { fontSize: 15, marginTop: 20, marginBottom: 8 }]}>Fixos neste cartão</Text>
                      {linked.length === 0 ? (
                        <Text style={styles.fixedSub}>Ainda não ligaste nenhum movimento fixo a este cartão. Escolhe o cartão ao criar um fixo.</Text>
                      ) : linked.map(({ r, st }) => (
                        <View key={r.id} style={styles.cardLinkedItem}>
                          <View style={{ flex: 1 }}>
                            <Text style={styles.fixedTitle} numberOfLines={1}>{r.title}</Text>
                            <Text style={styles.fixedSub}>{st.endTs ? `Faltam ${st.remaining} · ${formatCurrency(st.remainingTotal)} · acaba em ${formatDateOnly(st.endTs)}` : 'Sem data de fim'}</Text>
                          </View>
                          <Text style={[styles.fixedAmount, { color: (r.type || 'expense') === 'income' ? COLORS.income : COLORS.expense, fontSize: 15 }]}>{formatCurrency(r.amount)}</Text>
                        </View>
                      ))}

                      <TouchableOpacity style={[styles.saveBtn, styles.saveBtnGhost]} onPress={() => openEditCard(c)}><Text style={[styles.saveBtnText, { color: COLORS.primary }]}>Editar cartão</Text></TouchableOpacity>
                    </ScrollView>
                  </>
                );
              })() : null}
            </View>
          </View>
          {renderInfoOverlay()}
          {renderSnackbar()}
        </View>
      </Modal>

      {/* MODAL: CÓPIA DE SEGURANÇA */}
      <Modal visible={backupOpen} animationType="slide" transparent onRequestClose={() => setBackupOpen(false)} onDismiss={flushAfterBackupClose}>
        <View style={styles.modalOverlay}>
          <Pressable style={StyleSheet.absoluteFill} onPress={() => setBackupOpen(false)} />
          <View style={styles.sheetContainer}>
            <View style={styles.sheet}>
              <View {...swipeBackup} style={styles.handleArea}><View style={styles.sheetHandle} /></View>
              {renderSheetTitle('Cópia de segurança', 'backup')}
              <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 8 }}>
                <Text style={styles.backupIntro}>Guarda todos os teus dados num ficheiro, para os passares para outro telemóvel ou para teres uma cópia de segurança.</Text>

                <View style={styles.backupStats}>
                  {[['Movimentos', transactions.length], ['Fixos', recurring.length], ['Objetivos', goals.length], ['Categorias', categories.length]].map(([label, n]) => (
                    <View key={label} style={styles.backupStat}><Text style={styles.backupStatValue}>{n}</Text><Text style={styles.fixedDateLabel}>{label}</Text></View>
                  ))}
                </View>

                <TouchableOpacity style={[styles.backupBtn, { backgroundColor: COLORS.primary }]} onPress={exportBackup} activeOpacity={0.85}>
                  <Ionicons name="share-outline" size={20} color="#FFF" /><Text style={styles.saveBtnText}>Exportar dados</Text>
                </TouchableOpacity>
                <TouchableOpacity style={[styles.backupBtn, { borderWidth: 1, borderColor: COLORS.border, marginTop: 10 }]} onPress={importBackup} activeOpacity={0.85}>
                  <Ionicons name="download-outline" size={20} color={isDarkMode ? '#FFF' : COLORS.primary} /><Text style={[styles.saveBtnText, { color: isDarkMode ? '#FFF' : COLORS.primary }]}>Importar dados</Text>
                </TouchableOpacity>

                <View style={styles.backupSteps}>
                  <Text style={styles.backupStepsTitle}>Como passar para outro telemóvel</Text>
                  <Text style={styles.backupStep}>1. Neste telemóvel, toca em “Exportar dados” e guarda o ficheiro (em Ficheiros ou iCloud Drive, ou envia-o por AirDrop ou email).</Text>
                  <Text style={styles.backupStep}>2. No telemóvel novo, instala e abre o Velyn.</Text>
                  <Text style={styles.backupStep}>3. Toca em “Importar dados” e escolhe o ficheiro. Fica tudo como estava.</Text>
                </View>
                <Text style={styles.tipNote}>Importar substitui todos os dados que estão agora na app.</Text>
              </ScrollView>
            </View>
          </View>
          {renderInfoOverlay()}
          {renderSnackbar()}
        </View>
      </Modal>

      {/* MODAL: LISTA DE MOVIMENTOS FIXOS */}
      <Modal visible={fixedListOpen} animationType="slide" transparent onRequestClose={() => setFixedListOpen(false)}>
        <View style={styles.modalOverlay}>
          <Pressable style={StyleSheet.absoluteFill} onPress={() => setFixedListOpen(false)} />
          <View style={styles.sheetContainer}>
            <View style={styles.sheet}>
              <View {...swipeFixedList} style={styles.handleArea}><View style={styles.sheetHandle} /></View>
              {renderSheetTitle('Os meus fixos', 'fixedList')}
              <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 8 }}>
                <View style={styles.segment}>
                  {[['expense', 'Despesas'], ['income', 'Ganhos'], ['debts', 'Dívidas']].map(([key, label]) => {
                    const n = key === 'debts' ? debtsData.count : recurring.filter((r) => (r.type || 'expense') === key).length;
                    return (
                      <TouchableOpacity key={key} onPress={() => { setFixedListTab(key); setFixedDeleteArmed(null); }} style={[styles.segmentItem, fixedListTab === key && styles.segmentItemActive]} activeOpacity={0.8}>
                        <Text style={[styles.segmentText, fixedListTab === key && styles.segmentTextActive]}>{label} ({n})</Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>

                {fixedListTab === 'debts' ? renderDebtsView() : (
                <>
                {fixedListData.items.length > 0 && (
                  <View style={styles.fixedSummary}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.fixedDateLabel}>{fixedListTab === 'expense' ? 'Gasto fixo por mês (média)' : 'Ganho fixo por mês (média)'}</Text>
                      <Text style={styles.fixedSummaryValue}>{formatCurrency(fixedListData.monthly)}</Text>
                    </View>
                    {fixedListData.hasEnding && (
                      <View style={{ flex: 1, alignItems: 'flex-end' }}>
                        <Text style={styles.fixedDateLabel}>{fixedListTab === 'expense' ? 'Ainda falta pagar' : 'Ainda falta receber'}</Text>
                        <Text style={styles.fixedSummaryValue}>{formatCurrency(fixedListData.left)}</Text>
                      </View>
                    )}
                  </View>
                )}

                <View style={[styles.sectionHeader, { marginTop: 16, marginBottom: 10 }]}>
                  <Text style={[styles.sectionTitle, { fontSize: 16 }]}>{fixedListTab === 'expense' ? 'Despesas fixas' : 'Ganhos fixos'}</Text>
                  <TouchableOpacity style={styles.inlineAddGoalBtn} onPress={addFixedFromList}><Ionicons name="add" size={14} color="#FFF" /><Text style={styles.inlineAddGoalText}>Novo</Text></TouchableOpacity>
                </View>

                {fixedListData.items.length === 0 ? (
                  <View style={[styles.emptyState, { padding: 24 }]}>
                    <Ionicons name="repeat-outline" size={38} color={COLORS.textSecondary} />
                    <Text style={styles.emptyTitle}>{fixedListTab === 'expense' ? 'Ainda não tens despesas fixas' : 'Ainda não tens ganhos fixos'}</Text>
                    <Text style={styles.emptySub}>{fixedListTab === 'expense' ? 'Adiciona a renda, as subscrições ou uma prestação.' : 'Adiciona o salário ou outro rendimento que se repete.'}</Text>
                  </View>
                ) : fixedListData.items.map(renderFixedCard)}
                </>
                )}
              </ScrollView>
            </View>
          </View>
          {renderDebtFormOverlay()}
          {renderPayOverlay()}
          {renderPayAskOverlay()}
          {renderPersonOverlay()}
          {renderCardPickerOverlay()}
          {renderDatePickerOverlay()}
          {renderInfoOverlay()}
          {renderSnackbar()}
        </View>
      </Modal>

      {/* MODAL: MOVIMENTOS FIXOS */}
      <Modal visible={recurringModalOpen} animationType="slide" transparent onRequestClose={() => setRecurringModalOpen(false)}>
        <View style={styles.modalOverlay}>
          <Pressable style={StyleSheet.absoluteFill} onPress={() => setRecurringModalOpen(false)} />
          <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.sheetContainer}>
            <View style={styles.sheet}>
              <View {...swipeRecurring} style={styles.handleArea}><View style={styles.sheetHandle} /></View>
              {renderSheetTitle('Novo movimento fixo', 'fixed')}
              <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
                <View style={styles.typeRow}>
                  <TouchableOpacity onPress={() => setRecType('expense')} style={[styles.typePill, recType === 'expense' && { backgroundColor: COLORS.expense, borderColor: COLORS.expense }]}><Ionicons name="arrow-down-circle" size={18} color={recType === 'expense' ? '#FFF' : COLORS.expense} /><Text style={[styles.typePillText, { color: recType === 'expense' ? '#FFF' : COLORS.expense }]}>Despesa</Text></TouchableOpacity>
                  <TouchableOpacity onPress={() => setRecType('income')} style={[styles.typePill, recType === 'income' && { backgroundColor: COLORS.income, borderColor: COLORS.income }]}><Ionicons name="arrow-up-circle" size={18} color={recType === 'income' ? '#FFF' : COLORS.income} /><Text style={[styles.typePillText, { color: recType === 'income' ? '#FFF' : COLORS.income }]}>Ganho</Text></TouchableOpacity>
                </View>
                <Text style={styles.inputLabel}>Frequência</Text>
                <View style={styles.freqRow}>
                  <TouchableOpacity onPress={() => setRecFrequency('weekly')} style={[styles.freqPill, recFrequency === 'weekly' && styles.freqPillActive]}><Text style={[styles.freqPillText, recFrequency === 'weekly' && styles.freqPillTextActive]}>Semanal</Text></TouchableOpacity>
                  <TouchableOpacity onPress={() => setRecFrequency('monthly')} style={[styles.freqPill, recFrequency === 'monthly' && styles.freqPillActive]}><Text style={[styles.freqPillText, recFrequency === 'monthly' && styles.freqPillTextActive]}>Mensal</Text></TouchableOpacity>
                  <TouchableOpacity onPress={() => setRecFrequency('yearly')} style={[styles.freqPill, recFrequency === 'yearly' && styles.freqPillActive]}><Text style={[styles.freqPillText, recFrequency === 'yearly' && styles.freqPillTextActive]}>Anual</Text></TouchableOpacity>
                </View>

                <Text style={styles.inputLabel}>Categoria</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.catChipsRow} keyboardShouldPersistTaps="handled">
                  {renderNewCatChip('rec')}
                  {categories.map((c) => {
                    const active = c.id === recCategoryId;
                    return (
                      <TouchableOpacity key={c.id} onPress={() => setRecCategoryId(c.id)} style={[styles.catChip, active && { backgroundColor: COLORS.primary, borderColor: COLORS.primary }]}>
                        <Ionicons name={c.icon} size={16} color={active ? '#FFF' : COLORS.primary} /><Text style={[styles.catChipText, { color: active ? '#FFF' : COLORS.primary }]}>{c.name}</Text>
                      </TouchableOpacity>
                    );
                  })}
                </ScrollView>

                {cards.length > 0 && (
                  <>
                    <Text style={styles.inputLabel}>{recType === 'income' ? 'Cartão onde entra o dinheiro (opcional)' : 'Cartão que precisa de ter saldo (opcional)'}</Text>
                    {renderCardChips(recCardId, setRecCardId)}
                  </>
                )}
                {recFrequency === 'weekly' && (
                  <Text style={styles.inputLabel}>Dia da semana</Text>
                )}
                {recFrequency === 'weekly' && (
                  <View style={styles.weekDaysRow}>
                    {WEEK_DAYS_OBJ.map((dayObj) => <TouchableOpacity key={`wd-${dayObj.v}`} onPress={() => setRecWeekDay(dayObj.v)} style={[styles.weekDayBtn, recWeekDay === dayObj.v && styles.weekDayBtnActive]}><Text style={[styles.weekDayText, recWeekDay === dayObj.v && styles.weekDayTextActive]}>{dayObj.l}</Text></TouchableOpacity>)}
                  </View>
                )}

                {recFrequency === 'monthly' && (
                  <><Text style={styles.inputLabel}>Dia de ocorrência (1 a 31)</Text><TextInput value={recDay} onChangeText={setRecDay} placeholder="Ex: 1" placeholderTextColor={COLORS.textSecondary} keyboardType="number-pad" style={styles.input} maxLength={2} /></>
                )}

                {recFrequency === 'yearly' && (
                  <View style={styles.splitInputRow}>
                    <View style={{ flex: 1 }}><Text style={styles.splitInputSubLabel}>Dia (1 a 31)</Text><TextInput value={recDay} onChangeText={setRecDay} placeholder="Ex: 15" placeholderTextColor={COLORS.textSecondary} keyboardType="number-pad" style={styles.input} maxLength={2} /></View>
                    <View style={{ flex: 1 }}><Text style={styles.splitInputSubLabel}>Mês (1 a 12)</Text><TextInput value={recMonth} onChangeText={setRecMonth} placeholder="Ex: 8" placeholderTextColor={COLORS.textSecondary} keyboardType="number-pad" style={styles.input} maxLength={2} /></View>
                  </View>
                )}

                <Text style={styles.inputLabel}>Descrição</Text><TextInput value={recTitle} onChangeText={setRecTitle} placeholder={REC_PLACEHOLDERS[recType]?.[recFrequency] || 'Ex: Renda, Salário...'} placeholderTextColor={COLORS.textSecondary} style={styles.input} />
                <Text style={styles.inputLabel}>{recType === 'income' ? 'Quem me deve? (opcional)' : recType === 'expense' ? 'A quem devo? (opcional)' : 'Pessoa ou entidade (opcional)'}</Text>
                <TextInput value={recPerson} onChangeText={setRecPerson} placeholder={recType === 'income' ? 'Ex: Maria, Empresa...' : 'Ex: João, Banco...'} placeholderTextColor={COLORS.textSecondary} style={styles.input} maxLength={30} />
                <Text style={styles.inputLabel}>Como queres indicar o valor?</Text>
                <View style={styles.freqRow}>
                  <TouchableOpacity onPress={() => setRecAmountMode('installment')} style={[styles.freqPill, recAmountMode === 'installment' && styles.freqPillActive]}><Text style={[styles.freqPillText, recAmountMode === 'installment' && styles.freqPillTextActive]}>Valor da prestação</Text></TouchableOpacity>
                  <TouchableOpacity onPress={() => setRecAmountMode('total')} style={[styles.freqPill, recAmountMode === 'total' && styles.freqPillActive]}><Text style={[styles.freqPillText, recAmountMode === 'total' && styles.freqPillTextActive]}>Total da dívida</Text></TouchableOpacity>
                </View>
                <Text style={styles.inputLabel}>{recAmountMode === 'total' ? 'Valor total (€)' : 'Valor de cada prestação (€)'}</Text><TextInput value={recAmount} onChangeText={setRecAmount} placeholder={recAmountMode === 'total' ? 'Ex: 750' : '0,00'} placeholderTextColor={COLORS.textSecondary} keyboardType="decimal-pad" style={styles.input} />
                <View style={styles.splitInputRow}>
                  <View style={{ flex: 1 }}><Text style={styles.splitInputSubLabel}>Data inicial</Text>{renderDateField(recStartDate, () => openDatePicker('recStart'), 'Escolher data')}</View>
                  <View style={{ flex: 1 }}><Text style={styles.splitInputSubLabel}>{recAmountMode === 'total' ? 'Data final' : 'Data final (opcional)'}</Text>{renderDateField(recEndDate, () => openDatePicker('recEnd'), recAmountMode === 'total' ? 'Escolher data' : 'Sem fim')}</View>
                </View>
                {recAmountMode === 'total' && (
                  <View style={[styles.simCard, recSim?.n && styles.simCardOk]}>
                    {recSim?.n ? (
                      <>
                        <Text style={styles.simLabelOk}>Simulação</Text>
                        <Text style={styles.simValueOk}>{recSim.n} {recSim.n === 1 ? 'prestação' : 'prestações'} {recFrequency === 'weekly' ? 'semanais' : recFrequency === 'yearly' ? 'anuais' : 'mensais'} de {Math.abs(recSim.per * 100 - Math.round(recSim.per * 100)) > 1e-6 ? '≈ ' : ''}{formatCurrency(recSim.per)}</Text>
                        <Text style={styles.simSubOk}>Total {formatCurrency(recSim.total)} · de {formatDateOnly(recSim.startTs)} a {formatDateOnly(recSim.endTs)}</Text>
                      </>
                    ) : (
                      <>
                        <Ionicons name="calculator-outline" size={24} color={COLORS.textSecondary} />
                        <Text style={styles.simHint}>{recSim?.hint}</Text>
                      </>
                    )}
                  </View>
                )}
                <View style={styles.budgetSwitchRow}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.budgetSwitchTitle}>Lembrar no Calendário</Text>
                    <Text style={styles.fixedSub}>Cria um evento no Calendário do iPhone, com aviso na véspera e no dia (9h){recEndDate.trim() ? ', até à data final' : ''}.</Text>
                  </View>
                  <Switch value={recCalendar} onValueChange={setRecCalendar} trackColor={{ false: COLORS.border, true: COLORS.primary }} thumbColor="#FFF" />
                </View>
                <TouchableOpacity style={styles.saveBtn} onPress={saveRecurring}><Text style={styles.saveBtnText}>Guardar Fixo</Text></TouchableOpacity>
              </ScrollView>
            </View>
          </KeyboardAvoidingView>
          {renderDatePickerOverlay()}
          {renderQuickCatOverlay()}
          {renderInfoOverlay()}
          {renderCardPickerOverlay()}
          {renderSnackbar()}
        </View>
      </Modal>

      {/* MODAL: GESTÃO DE CATEGORIAS */}
      <Modal visible={catManageOpen} animationType="slide" transparent onRequestClose={() => setCatManageOpen(false)}>
        <View style={styles.modalOverlay}>
          <Pressable style={StyleSheet.absoluteFill} onPress={() => setCatManageOpen(false)} />
          <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.sheetContainer}>
            <View style={styles.sheet}>
              <View {...swipeCat} style={styles.handleArea}><View style={styles.sheetHandle} /></View>
              {catStep === 'list' && (
                <>
                  <View style={[styles.sectionHeader, { marginBottom: 14 }]}>
                    {renderSheetTitle('Gerir Categorias', 'categories')}
                    <TouchableOpacity style={styles.addCatBtn} onPress={startAddCategory}><Ionicons name="add" size={16} color="#FFF" /><Text style={styles.addCatBtnText}>Criar</Text></TouchableOpacity>
                  </View>
                  <FlatList data={categories} keyExtractor={(item) => item.id} style={{ flexShrink: 1 }} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={{ gap: 10, paddingBottom: 20 }} renderItem={({ item }) => (
                    <View style={styles.catRow}>
                      <View style={styles.catRowIcon}><Ionicons name={item.icon} size={20} color={COLORS.primary} /></View>
                      <Text style={styles.catRowName}>{item.name}</Text>
                      {categories.length > 1 && (
                        <TouchableOpacity style={styles.removeBtn} onPress={() => removeCategory(item.id)}><Ionicons name="trash-outline" size={20} color={COLORS.expense} /></TouchableOpacity>
                      )}
                    </View>
                  )} />
                </>
              )}
              {catStep === 'name' && (
                <>
                  <Text style={styles.sheetTitle}>Nova Categoria</Text>
                  <Text style={styles.inputLabel}>Nome da Categoria</Text><TextInput value={newCatName} onChangeText={setNewCatName} placeholder="Ex: Presentes, Saúde..." placeholderTextColor={COLORS.textSecondary} style={styles.input} autoFocus />
                  <View style={styles.modalActions}><TouchableOpacity onPress={() => setCatStep('list')} style={[styles.saveBtn, styles.ghostBtn]}><Text style={[styles.saveBtnText, { color: COLORS.primary }]}>Cancelar</Text></TouchableOpacity><TouchableOpacity onPress={proceedToIcon} style={[styles.saveBtn, { flex: 1 }, !newCatName.trim() && { opacity: 0.5 }]} disabled={!newCatName.trim()}><Text style={styles.saveBtnText}>Seguinte</Text></TouchableOpacity></View>
                </>
              )}
              {catStep === 'icon' && (
                <>
                  <Text style={styles.sheetTitle}>Escolher ícone</Text>
                  <Text style={styles.sheetSub}>Para a categoria “{newCatName.trim()}”</Text>
                  <ScrollView style={{ flexShrink: 1 }} showsVerticalScrollIndicator={false}><View style={styles.iconGrid}>{ICON_OPTIONS.map((name) => <TouchableOpacity key={name} onPress={() => setNewCatIcon(name)} style={[styles.iconPick, name === newCatIcon && { backgroundColor: COLORS.primary, borderColor: COLORS.primary }]}><Ionicons name={name} size={28} color={name === newCatIcon ? '#FFF' : COLORS.primary} /></TouchableOpacity>)}</View></ScrollView>
                  <View style={styles.modalActions}><TouchableOpacity onPress={() => setCatStep('name')} style={[styles.saveBtn, styles.ghostBtn]}><Text style={[styles.saveBtnText, { color: COLORS.primary }]}>Voltar</Text></TouchableOpacity><TouchableOpacity onPress={confirmNewCategory} style={[styles.saveBtn, { flex: 1 }]}><Text style={styles.saveBtnText}>Guardar</Text></TouchableOpacity></View>
                </>
              )}
            </View>
          </KeyboardAvoidingView>
          {renderInfoOverlay()}
          {renderSnackbar()}
        </View>
      </Modal>
    </SafeAreaView>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <MainScreen />
    </SafeAreaProvider>
  );
}

const getStyles = (COLORS, isDarkMode, windowHeight = 800) => StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.background },
  scroll: { padding: 20, paddingBottom: 48 },
  header: { marginBottom: 16 },
  headerTopRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: 10, flexShrink: 1 },
  brandBadge: { width: 38, height: 38, borderRadius: 12, backgroundColor: COLORS.primary, alignItems: 'center', justifyContent: 'center' },
  helloText: { fontSize: 13, color: COLORS.textSecondary, marginTop: 6 },
  titleText: { fontSize: 30, fontWeight: '800', letterSpacing: 0.3, color: isDarkMode ? COLORS.income : COLORS.primary },
  iconButton: { width: 40, height: 40, borderRadius: 13, backgroundColor: COLORS.surface, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: COLORS.border },
  monthSelector: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16, paddingHorizontal: 4 },
  monthBtn: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: COLORS.surface, borderWidth: 1, borderColor: COLORS.border },
  monthText: { fontSize: 18, fontWeight: '600', color: COLORS.textPrimary, textTransform: 'capitalize' },
  balanceCard: { backgroundColor: COLORS.primary, borderRadius: 24, padding: 22, marginBottom: 16, shadowColor: '#000', shadowOffset: { width: 0, height: 6 }, shadowOpacity: 0.12, shadowRadius: 12, elevation: 4 },
  balanceLabel: { fontSize: 13, fontWeight: '600', color: 'rgba(255,255,255,0.75)', textTransform: 'uppercase', letterSpacing: 0.5 },
  balanceValue: { fontSize: 36, fontWeight: '800', color: '#FFF', marginTop: 4, marginBottom: 18 },
  balanceRow: { flexDirection: 'row', alignItems: 'center' },
  balanceItem: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10 },
  tinyIcon: { width: 30, height: 30, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.16)' },
  balanceItemLabel: { fontSize: 11, color: 'rgba(255,255,255,0.75)', fontWeight: '500' },
  balanceItemValue: { fontSize: 15, fontWeight: '700', color: '#FFF', marginTop: 1 },
  balanceDivider: { width: 1, height: 32, backgroundColor: 'rgba(255,255,255,0.25)', marginHorizontal: 12 },
  calendarContainer: { backgroundColor: COLORS.surface, borderRadius: 24, padding: 16, borderWidth: 1, borderColor: COLORS.border },
  calendarHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 10 },
  calendarWeekDay: { flex: 1, textAlign: 'center', fontSize: 12, fontWeight: '600', color: COLORS.textSecondary },
  calendarGrid: { flexDirection: 'row', flexWrap: 'wrap' },
  calendarDay: { width: '14.28%', height: 46, alignItems: 'center', justifyContent: 'center', marginBottom: 4 },
  calendarDayInner: { width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  calendarDayText: { fontSize: 14, fontWeight: '500', color: COLORS.textPrimary },
  calendarDotsRow: { flexDirection: 'row', gap: 3, marginTop: 3, height: 6, justifyContent: 'center' },
  dayDot: { width: 6, height: 6, borderRadius: 3 },
  quickActions: { flexDirection: 'row', gap: 10, marginBottom: 4 },
  actionTile: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: 14, paddingHorizontal: 4, borderRadius: 18, backgroundColor: COLORS.surface, borderWidth: 1, borderColor: COLORS.border },
  actionTilePrimary: { backgroundColor: COLORS.primaryLight, borderColor: COLORS.primaryLight },
  actionTileText: { fontSize: 12, fontWeight: '600', color: isDarkMode ? '#FFF' : COLORS.primary },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12, marginTop: 4 },
  sectionTitle: { fontSize: 20, fontWeight: '700', color: COLORS.textPrimary },
  sectionCount: { fontSize: 13, color: COLORS.textSecondary, backgroundColor: COLORS.surface, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999, borderWidth: 1, borderColor: COLORS.border, overflow: 'hidden' },
  emptyState: { backgroundColor: COLORS.surface, borderRadius: 20, padding: 32, alignItems: 'center', borderWidth: 1, borderColor: COLORS.border },
  emptyTitle: { marginTop: 12, fontSize: 16, fontWeight: '600', color: COLORS.textPrimary },
  emptySub: { marginTop: 4, fontSize: 13, color: COLORS.textSecondary, textAlign: 'center' },
  inlineAddGoalBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: COLORS.primary, paddingVertical: 5, paddingHorizontal: 12, borderRadius: 999 },
  inlineAddGoalText: { color: '#FFF', fontSize: 12, fontWeight: '600' },
  goalCard: { backgroundColor: COLORS.surface, borderRadius: 20, padding: 16, borderWidth: 1, borderColor: COLORS.border, marginBottom: 2 },
  goalHeaderRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  goalTitleGroup: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  goalCardTitle: { fontSize: 15, fontWeight: '600', color: COLORS.textPrimary },
  goalGrid: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 12 },
  goalLabel: { fontSize: 11, color: COLORS.textSecondary, fontWeight: '500' },
  goalValue: { fontSize: 14, fontWeight: '600', color: COLORS.textPrimary, marginTop: 2 },
  goalBadge: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: COLORS.background, padding: 10, borderRadius: 12, borderWidth: 1, borderColor: COLORS.border },
  goalBadgeText: { fontSize: 12, color: COLORS.textSecondary },
  goalBadgeHighlight: { fontWeight: '700', color: COLORS.textPrimary },
  txItem: { backgroundColor: COLORS.surface, borderRadius: 16, borderWidth: 1, borderColor: COLORS.border, marginBottom: 8, overflow: 'hidden' },
  txItemExpanded: { borderColor: COLORS.primaryLight },
  txMainRow: { flexDirection: 'row', alignItems: 'center', padding: 14 },
  txIcon: { width: 44, height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center', marginRight: 12 },
  txInfo: { flex: 1, marginRight: 8 },
  txTitle: { fontSize: 15, fontWeight: '600', color: COLORS.textPrimary },
  txSub: { fontSize: 12, color: COLORS.textSecondary, marginTop: 2 },
  txRight: { alignItems: 'flex-end', justifyContent: 'center' },
  txAmount: { fontSize: 15, fontWeight: '700' },
  txDetailsTab: { backgroundColor: COLORS.background, paddingHorizontal: 14, paddingBottom: 16 },
  detailsDivider: { height: 1, backgroundColor: COLORS.border, marginBottom: 12 },
  detailsField: { marginBottom: 12 },
  detailsLabel: { fontSize: 11, fontWeight: '600', color: COLORS.textSecondary, letterSpacing: 0.5, marginBottom: 4 },
  detailsCopyableText: { fontSize: 15, color: COLORS.textPrimary, fontWeight: '600', backgroundColor: COLORS.surface, padding: 10, borderRadius: 10, borderWidth: 1, borderColor: COLORS.border },
  detailsGrid: { flexDirection: 'row', justifyContent: 'space-between', gap: 12, marginBottom: 16 },
  detailsColumn: { flex: 1, backgroundColor: COLORS.surface, padding: 10, borderRadius: 10, borderWidth: 1, borderColor: COLORS.border },
  detailsValue: { fontSize: 13, color: COLORS.textPrimary, fontWeight: '500', marginTop: 2 },
  detailsActionsRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 4 },
  detailsDeleteBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: COLORS.expense, paddingVertical: 8, paddingHorizontal: 12, borderRadius: 10 },
  detailsDeleteBtnText: { color: '#FFF', fontSize: 12, fontWeight: '600' },
  detailsCloseBadge: { backgroundColor: COLORS.border, paddingVertical: 6, paddingHorizontal: 12, borderRadius: 8 },
  detailsCloseBadgeText: { fontSize: 12, fontWeight: '600', color: COLORS.textSecondary },
  modalOverlay: { flex: 1, backgroundColor: COLORS.overlay, justifyContent: 'flex-end' },
  sheetContainer: { width: '100%', justifyContent: 'flex-end' },
  sheet: { backgroundColor: COLORS.surface, borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: 24, paddingBottom: Platform.OS === 'ios' ? 36 : 24, width: '100%', maxHeight: Math.round(windowHeight * 0.85) },
  handleArea: { width: '100%', height: 20, alignItems: 'center', justifyContent: 'center', marginTop: -12, marginBottom: 8 },
  sheetHandle: { width: 36, height: 5, borderRadius: 2.5, backgroundColor: COLORS.border },
  sheetTitle: { fontSize: 20, fontWeight: '700', color: COLORS.textPrimary, marginBottom: 4 },
  sheetSub: { fontSize: 13, color: COLORS.textSecondary, marginBottom: 16 },
  inputLabel: { fontSize: 13, fontWeight: '600', color: COLORS.textSecondary, marginTop: 16, marginBottom: 6 },
  splitInputSubLabel: { fontSize: 12, fontWeight: '500', color: COLORS.textSecondary, marginBottom: 4 },
  input: { backgroundColor: COLORS.background, paddingHorizontal: 14, paddingVertical: 14, minHeight: 50, borderRadius: 14, fontSize: 15, color: COLORS.textPrimary, borderWidth: 1, borderColor: COLORS.border },
  inputAmount: { fontSize: 26, fontWeight: '700', paddingVertical: 12 },
  splitInputRow: { flexDirection: 'row', gap: 12, marginTop: 12 },
  typeRow: { flexDirection: 'row', gap: 10, marginTop: 8 },
  typePill: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: 12, borderRadius: 12, borderWidth: 1, borderColor: COLORS.border, backgroundColor: COLORS.background },
  typePillText: { fontSize: 14, fontWeight: '600', color: COLORS.textPrimary },
  catChipsRow: { gap: 8, paddingVertical: 4 },
  catChip: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, paddingVertical: 10, borderRadius: 999, borderWidth: 1, borderColor: COLORS.border, backgroundColor: COLORS.background },
  catChipText: { fontSize: 13, fontWeight: '600', color: COLORS.textPrimary },
  saveBtn: { backgroundColor: COLORS.primary, paddingVertical: 14, borderRadius: 14, alignItems: 'center', marginTop: 24 },
  saveBtnText: { color: '#FFF', fontWeight: '700', fontSize: 15 },
  ghostBtn: { backgroundColor: 'transparent', borderWidth: 1, borderColor: COLORS.border, flex: 1 },
  modalActions: { flexDirection: 'row', gap: 10, marginTop: 10 },
  freqRow: { flexDirection: 'row', gap: 8, marginTop: 4, marginBottom: 10 },
  freqPill: { flex: 1, paddingVertical: 10, alignItems: 'center', borderRadius: 10, borderWidth: 1, borderColor: COLORS.border, backgroundColor: COLORS.background },
  freqPillActive: { backgroundColor: COLORS.primaryLight, borderColor: COLORS.primary },
  freqPillText: { fontSize: 13, fontWeight: '600', color: COLORS.textPrimary },
  freqPillTextActive: { color: '#FFF' },
  weekDaysRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 4, marginBottom: 10 },
  weekDayBtn: { width: 38, height: 38, borderRadius: 10, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: COLORS.border, backgroundColor: COLORS.background },
  weekDayBtnActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  weekDayText: { fontSize: 13, fontWeight: '600', color: COLORS.textPrimary },
  weekDayTextActive: { color: '#FFF' },
  checkboxRow: { flexDirection: 'row', alignItems: 'center', marginTop: 14, gap: 10, paddingVertical: 4 },
  checkbox: { width: 20, height: 20, borderRadius: 6, borderWidth: 2, borderColor: COLORS.border, alignItems: 'center', justifyContent: 'center', backgroundColor: COLORS.background },
  checkboxChecked: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  checkboxLabel: { flex: 1, fontSize: 13, color: COLORS.textSecondary, fontWeight: '500' },
  budgetCatRow: { flexDirection: 'row', alignItems: 'center', marginTop: 10 },
  budgetCatInput: { flex: 1, backgroundColor: COLORS.background, paddingHorizontal: 12, paddingVertical: 10, borderRadius: 10, fontSize: 14, color: COLORS.textPrimary, borderWidth: 1, borderColor: COLORS.border },
  budgetPercBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: COLORS.background, paddingHorizontal: 12, paddingVertical: 10, borderRadius: 10, borderWidth: 1, borderColor: COLORS.border, marginLeft: 8 },
  budgetPercText: { fontSize: 14, fontWeight: '700', color: COLORS.textPrimary },
  budgetResultContainer: { marginTop: 24, padding: 16, backgroundColor: COLORS.background, borderRadius: 16, borderWidth: 1, borderColor: COLORS.border },
  budgetBar: { height: 16, borderRadius: 8, flexDirection: 'row', overflow: 'hidden', marginBottom: 16, backgroundColor: COLORS.border },
  budgetDetails: { gap: 12 },
  budgetDetailRow: { flexDirection: 'row', alignItems: 'center' },
  dot: { width: 12, height: 12, borderRadius: 6, marginRight: 10 },
  budgetDetailLabel: { flex: 1, fontSize: 14, color: COLORS.textSecondary, fontWeight: '500' },
  budgetDetailValue: { fontSize: 14, fontWeight: '600', color: COLORS.textPrimary },
  errorText: { fontSize: 12, fontWeight: '500' },
  pickerOptionBtn: { paddingVertical: 14, alignItems: 'center', borderBottomWidth: 1, borderBottomColor: COLORS.border },
  pickerOptionText: { fontSize: 16, fontWeight: '600', color: COLORS.textPrimary },
  addCatBtn: { flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.primary, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 999, gap: 4 },
  addCatBtnText: { color: '#FFF', fontWeight: '600', fontSize: 13 },
  catRow: { flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.background, padding: 12, borderRadius: 14, borderWidth: 1, borderColor: COLORS.border },
  catRowIcon: { width: 40, height: 40, borderRadius: 12, backgroundColor: COLORS.surface, alignItems: 'center', justifyContent: 'center', marginRight: 12, borderWidth: 1, borderColor: COLORS.border },
  catRowName: { flex: 1, fontSize: 15, fontWeight: '600', color: COLORS.textPrimary },
  removeBtn: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  iconGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 12, paddingVertical: 8, paddingBottom: 20 },
  iconPick: { width: 64, height: 64, borderRadius: 16, borderWidth: 1.5, borderColor: COLORS.border, backgroundColor: COLORS.background, alignItems: 'center', justifyContent: 'center' },
  dateField: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  pickerBackdrop: { backgroundColor: COLORS.overlay, alignItems: 'center', justifyContent: 'center', padding: 20, zIndex: 999, elevation: 999 },
  pickerCard: { width: '100%', maxWidth: 360, backgroundColor: COLORS.surface, borderRadius: 24, padding: 16, borderWidth: 1, borderColor: COLORS.border },
  pickerHeaderRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 },
  pickerNavBtn: { padding: 6 },
  pickerMonthText: { flex: 1, textAlign: 'center', fontSize: 16, fontWeight: '700', color: COLORS.textPrimary },
  pickerDay: { width: '14.28%', height: 40, alignItems: 'center', justifyContent: 'center' },
  pickerDayInner: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center' },
  editDatesBtn: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', gap: 6, paddingVertical: 6, paddingHorizontal: 12, borderRadius: 8, borderWidth: 1, borderColor: COLORS.primary },
  editDatesBtnText: { fontSize: 12, fontWeight: '600', color: COLORS.primary },
  fuelSectionTitle: { fontSize: 16, fontWeight: '700', color: COLORS.textPrimary, marginTop: 22, marginBottom: 4 },
  segment: { flexDirection: 'row', backgroundColor: COLORS.background, borderRadius: 14, padding: 4, marginTop: 14, borderWidth: 1, borderColor: COLORS.border },
  segmentItem: { flex: 1, paddingVertical: 10, alignItems: 'center', borderRadius: 10 },
  segmentItemActive: { backgroundColor: COLORS.primary },
  segmentText: { fontSize: 13, fontWeight: '600', color: COLORS.textSecondary },
  segmentTextActive: { color: '#FFF' },
  fuelTripIntro: { fontSize: 13, color: COLORS.textSecondary, marginTop: 16, marginBottom: 2, lineHeight: 18 },
  unitField: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: COLORS.background, borderRadius: 16, borderWidth: 1, borderColor: COLORS.border, paddingHorizontal: 14, paddingVertical: 10, marginTop: 12 },
  unitFieldIcon: { width: 40, height: 40, borderRadius: 12, backgroundColor: COLORS.surface, borderWidth: 1, borderColor: COLORS.border, alignItems: 'center', justifyContent: 'center' },
  unitFieldLabel: { fontSize: 12, fontWeight: '600', color: COLORS.textSecondary },
  unitFieldInput: { fontSize: 22, fontWeight: '700', color: COLORS.textPrimary, paddingVertical: 2, paddingHorizontal: 0 },
  unitFieldUnit: { fontSize: 14, fontWeight: '600', color: COLORS.textSecondary },
  tripResult: { marginTop: 20, backgroundColor: COLORS.primary, borderRadius: 20, padding: 20, alignItems: 'center' },
  tripResultLabel: { fontSize: 12, fontWeight: '600', color: 'rgba(255,255,255,0.75)', textTransform: 'uppercase', letterSpacing: 0.5 },
  tripResultValue: { fontSize: 38, fontWeight: '800', color: '#FFF', marginTop: 4, marginBottom: 14 },
  tripResultRow: { flexDirection: 'row', gap: 10, width: '100%' },
  tripChip: { flex: 1, backgroundColor: 'rgba(255,255,255,0.14)', borderRadius: 14, paddingVertical: 10, alignItems: 'center' },
  tripChipLabel: { fontSize: 11, color: 'rgba(255,255,255,0.75)', fontWeight: '500' },
  tripChipValue: { fontSize: 15, color: '#FFF', fontWeight: '700', marginTop: 2 },
  tripResultEmpty: { fontSize: 14, color: 'rgba(255,255,255,0.85)', marginTop: 8, textAlign: 'center' },
  saveBtnGhost: { backgroundColor: 'transparent', borderWidth: 1, borderColor: COLORS.border },
  dayAddRow: { flexDirection: 'row', gap: 10, marginTop: 10, marginBottom: 14 },
  dayAddBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: 12, borderRadius: 12 },
  dayAddText: { color: '#FFF', fontWeight: '700', fontSize: 14 },
  cardSelect: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: COLORS.background, borderRadius: 14, borderWidth: 1, borderColor: COLORS.border, paddingHorizontal: 14, paddingVertical: 13 },
  cardSelectSmall: { gap: 6, borderRadius: 10, paddingHorizontal: 10, paddingVertical: 7 },
  cardSelectText: { flex: 1, fontSize: 15, fontWeight: '700', color: COLORS.textPrimary },
  cardPickerTitle: { fontSize: 16, fontWeight: '700', color: COLORS.textPrimary, textAlign: 'center', marginBottom: 8 },
  cardPickerRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10 },
  cardPickerName: { flex: 1, fontSize: 15, fontWeight: '600', color: COLORS.textPrimary },
  planGroupHead: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 4 },
  planGroupName: { flex: 1, fontSize: 13, fontWeight: '700', color: COLORS.textPrimary },
  planFixedItem: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingLeft: 18 },
  planFixedTitle: { flex: 1, fontSize: 13, color: COLORS.textPrimary },
  planFixedWhen: { fontSize: 11, color: COLORS.textSecondary },
  planFixedAmount: { fontSize: 13, fontWeight: '700', color: COLORS.textPrimary, minWidth: 64, textAlign: 'right' },
  budgetBar2: { height: 14, borderRadius: 7, flexDirection: 'row', overflow: 'hidden', marginTop: 18, backgroundColor: COLORS.border },
  planListCard: { backgroundColor: COLORS.background, borderRadius: 18, borderWidth: 1, borderColor: COLORS.border, paddingHorizontal: 14 },
  planRow: { paddingVertical: 12 },
  planRowBorder: { borderTopWidth: 1, borderTopColor: COLORS.border },
  planRowTop: { flexDirection: 'row', alignItems: 'center' },
  planRowBottom: { flexDirection: 'row', alignItems: 'center', marginTop: 8 },
  planNameInput: { flex: 1, fontSize: 15, fontWeight: '600', color: COLORS.textPrimary, paddingVertical: 2, paddingHorizontal: 0 },
  planFixedLabel: { flex: 1, fontSize: 15, fontWeight: '600', color: COLORS.textPrimary },
  planValue: { fontSize: 15, fontWeight: '800', color: COLORS.textPrimary, marginLeft: 8 },
  planTrash: { marginLeft: 10 },
  planCounterRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  planCounter: { fontSize: 12, fontWeight: '700', color: COLORS.textSecondary },
  transferRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 2 },
  transferCheck: { width: 22, height: 22, borderRadius: 11, borderWidth: 2, borderColor: COLORS.border, alignItems: 'center', justifyContent: 'center' },
  transferDone: { textDecorationLine: 'line-through', color: COLORS.textSecondary },
  planMonthRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 14, marginTop: 14 },
  planMonthText: { fontSize: 18, fontWeight: '800', color: COLORS.textPrimary },
  planMonthReset: { fontSize: 12, fontWeight: '600', color: COLORS.textSecondary, marginTop: 2 },
  budgetSwitchRow: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 16, paddingVertical: 4 },
  budgetSwitchTitle: { fontSize: 15, fontWeight: '600', color: COLORS.textPrimary },
  planSubRow: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingLeft: 20, marginTop: 4 },
  planSubLabel: { flex: 1, fontSize: 12, color: COLORS.textSecondary },
  planSubValue: { fontSize: 12, fontWeight: '600', color: COLORS.textSecondary },
  planDivider: { height: 1, backgroundColor: COLORS.border, marginVertical: 10 },
  budgetCardTag: { flexDirection: 'row', alignItems: 'center', gap: 5, maxWidth: 110, marginRight: 8, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999, backgroundColor: COLORS.background, borderWidth: 1, borderColor: COLORS.border },
  budgetCardTagText: { fontSize: 11, fontWeight: '600', color: COLORS.textSecondary, flexShrink: 1 },
  planSummary: { marginTop: 16, padding: 14, borderRadius: 16, backgroundColor: COLORS.background, borderWidth: 1, borderColor: COLORS.border, gap: 10 },
  planSummaryTitle: { fontSize: 13, fontWeight: '700', color: COLORS.textPrimary },
  planSummaryRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  planHistCard: { backgroundColor: COLORS.background, borderRadius: 18, borderWidth: 1, borderColor: COLORS.border, padding: 14, marginBottom: 12 },
  planHistTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  planHistNumbers: { flexDirection: 'row', gap: 8 },
  cardsTitle: { fontSize: 13, fontWeight: '700', color: COLORS.textSecondary, marginBottom: 8, textTransform: 'uppercase', letterSpacing: 0.5 },
  cardsRow: { gap: 10, paddingRight: 4 },
  cardTile: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 10, paddingHorizontal: 12, backgroundColor: COLORS.surface, borderRadius: 16, borderWidth: 1, borderColor: COLORS.border },
  cardTileAdd: { borderStyle: 'dashed', backgroundColor: 'transparent' },
  cardDot: { width: 34, height: 34, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  cardDotSm: { width: 10, height: 10, borderRadius: 5 },
  cardTileName: { fontSize: 13, fontWeight: '700', color: COLORS.textPrimary },
  cardTileBal: { fontSize: 12, fontWeight: '600', color: COLORS.textSecondary, marginTop: 1 },
  cardsEmpty: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, marginBottom: 16, borderRadius: 16, borderWidth: 1, borderStyle: 'dashed', borderColor: COLORS.border },
  cardColorRow: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 12, paddingVertical: 6 },
  cardColorDot: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center' },
  cardColorDotActive: { borderWidth: 3, borderColor: COLORS.textPrimary },
  cardHint: { fontSize: 12, color: COLORS.textSecondary, marginTop: 8, lineHeight: 17 },
  cardBigBox: { marginTop: 12, padding: 18, borderRadius: 20, alignItems: 'center' },
  cardBigLabel: { fontSize: 12, fontWeight: '600', color: 'rgba(255,255,255,0.85)', textAlign: 'center' },
  cardBigValue: { fontSize: 34, fontWeight: '800', color: '#FFF', marginTop: 4 },
  cardBigSub: { fontSize: 12, color: 'rgba(255,255,255,0.85)', marginTop: 4, textAlign: 'center' },
  cardsHeaderRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 },
  cardsTotal: { fontSize: 12, fontWeight: '700', color: COLORS.textSecondary },
  cardBigWarn: { fontSize: 12, fontWeight: '700', color: '#FFF', marginTop: 6, textAlign: 'center' },
  cardDebitRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: COLORS.border },
  cardDebitDate: { fontSize: 12, fontWeight: '700', color: COLORS.textSecondary, width: 40 },
  cardDebitTitle: { flex: 1, fontSize: 14, color: COLORS.textPrimary },
  cardDebitAmount: { fontSize: 14, fontWeight: '700' },
  cardLinkedItem: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12, marginBottom: 8, backgroundColor: COLORS.background, borderRadius: 14, borderWidth: 1, borderColor: COLORS.border },
  fixedCardRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 10 },
  backupCard: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 24, padding: 14, backgroundColor: COLORS.surface, borderRadius: 18, borderWidth: 1, borderColor: COLORS.border },
  backupIntro: { fontSize: 14, color: COLORS.textSecondary, lineHeight: 20, marginTop: 12 },
  backupStats: { flexDirection: 'row', gap: 8, marginTop: 16, marginBottom: 20 },
  backupStat: { flex: 1, alignItems: 'center', paddingVertical: 10, backgroundColor: COLORS.background, borderRadius: 14, borderWidth: 1, borderColor: COLORS.border },
  backupStatValue: { fontSize: 18, fontWeight: '800', color: COLORS.textPrimary },
  backupBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingVertical: 14, borderRadius: 14 },
  backupSteps: { marginTop: 22, padding: 14, backgroundColor: COLORS.background, borderRadius: 16, borderWidth: 1, borderColor: COLORS.border, gap: 8 },
  backupStepsTitle: { fontSize: 14, fontWeight: '700', color: COLORS.textPrimary },
  backupStep: { fontSize: 13, color: COLORS.textSecondary, lineHeight: 19 },
  importRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  importCount: { fontSize: 15, fontWeight: '800', color: COLORS.textPrimary },
  importWarn: { fontSize: 13, color: COLORS.expense, textAlign: 'center', marginTop: 16, lineHeight: 18, fontWeight: '600' },
  simCard: { marginTop: 14, padding: 14, borderRadius: 16, backgroundColor: COLORS.background, borderWidth: 1, borderColor: COLORS.border, alignItems: 'center', gap: 6 },
  simCardOk: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  simHint: { fontSize: 13, color: COLORS.textSecondary, textAlign: 'center' },
  simLabelOk: { fontSize: 11, fontWeight: '700', color: 'rgba(255,255,255,0.75)', textTransform: 'uppercase', letterSpacing: 0.5 },
  simValueOk: { fontSize: 18, fontWeight: '800', color: '#FFF', textAlign: 'center' },
  simSubOk: { fontSize: 12, color: 'rgba(255,255,255,0.8)', textAlign: 'center' },
  reminderBanner: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, marginBottom: 14, borderRadius: 16, borderWidth: 1, borderColor: COLORS.expense, backgroundColor: COLORS.surface },
  reminderTitle: { fontSize: 14, fontWeight: '700', color: COLORS.textPrimary },
  debtFreeWrap: { marginTop: 12, paddingTop: 12, borderTopWidth: 1, borderTopColor: COLORS.border },
  debtPayRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  debtPayDate: { fontSize: 12, fontWeight: '700', color: COLORS.textSecondary, width: 40 },
  debtPayAmount: { fontSize: 13, fontWeight: '700', color: COLORS.textPrimary },
  debtPayTag: { flex: 1, fontSize: 11, color: COLORS.textSecondary },
  debtActionRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 12 },
  debtActionBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: COLORS.primary, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 999 },
  debtActionText: { color: '#FFF', fontWeight: '700', fontSize: 12 },
  debtLinkText: { fontSize: 12, fontWeight: '600', color: COLORS.textSecondary },
  debtItemRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingTop: 10, marginTop: 10, borderTopWidth: 1, borderTopColor: COLORS.border },
  debtSectionTitle: { fontSize: 13, fontWeight: '700', color: COLORS.textSecondary, textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 8, marginTop: 4 },
  fixedPersonRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 10 },
  fixedPersonText: { flex: 1, fontSize: 13, fontWeight: '700' },
  fixedPersonAdd: { fontSize: 12, fontWeight: '600', color: COLORS.textSecondary },
  fixedSummary: { flexDirection: 'row', alignItems: 'flex-start', gap: 12, marginTop: 14, padding: 14, backgroundColor: COLORS.background, borderRadius: 16, borderWidth: 1, borderColor: COLORS.border },
  fixedSummaryValue: { fontSize: 20, fontWeight: '800', color: COLORS.textPrimary, marginTop: 2 },
  fixedCard: { backgroundColor: COLORS.background, borderRadius: 18, borderWidth: 1, borderColor: COLORS.border, padding: 14, marginBottom: 12 },
  fixedTopRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  fixedIcon: { width: 42, height: 42, borderRadius: 13, backgroundColor: COLORS.surface, borderWidth: 1, borderColor: COLORS.border, alignItems: 'center', justifyContent: 'center' },
  fixedTitle: { fontSize: 15, fontWeight: '700', color: COLORS.textPrimary },
  fixedSub: { fontSize: 12, color: COLORS.textSecondary, marginTop: 1 },
  fixedAmount: { fontSize: 16, fontWeight: '800' },
  fixedDatesRow: { flexDirection: 'row', gap: 10, marginTop: 12 },
  fixedDateBox: { flex: 1, backgroundColor: COLORS.surface, borderRadius: 12, borderWidth: 1, borderColor: COLORS.border, paddingVertical: 8, paddingHorizontal: 10 },
  fixedDateLabel: { fontSize: 11, fontWeight: '600', color: COLORS.textSecondary },
  fixedDateValue: { fontSize: 14, fontWeight: '700', color: COLORS.textPrimary, marginTop: 2 },
  fixedBar: { height: 8, borderRadius: 4, flexDirection: 'row', overflow: 'hidden', backgroundColor: COLORS.border },
  fixedProgressRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 6, gap: 8 },
  fixedBottomRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 12 },
  fixedChip: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999 },
  fixedChipText: { fontSize: 11, fontWeight: '700' },
  fixedDeleteBtn: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  fixedDeleteText: { fontSize: 12, fontWeight: '600', color: COLORS.textSecondary },
  sheetTitleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 },
  infoBtn: { padding: 2, marginLeft: 8 },
  catChipNew: { borderStyle: 'dashed' },
  quickIcon: { width: 46, height: 46, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: COLORS.background, borderWidth: 1, borderColor: COLORS.border },
  budgetHint: { fontSize: 12, color: COLORS.textSecondary, marginBottom: 8 },
  tipIconWrap: { width: 60, height: 60, borderRadius: 30, backgroundColor: COLORS.background, borderWidth: 1, borderColor: COLORS.border, alignItems: 'center', justifyContent: 'center', alignSelf: 'center', marginBottom: 12 },
  tipTitle: { fontSize: 20, fontWeight: '700', color: COLORS.textPrimary, textAlign: 'center' },
  tipIntro: { fontSize: 14, color: COLORS.textSecondary, textAlign: 'center', marginTop: 6, lineHeight: 20 },
  tipPoints: { marginTop: 16, gap: 10 },
  tipPointRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  tipPointText: { flex: 1, fontSize: 14, color: COLORS.textPrimary, lineHeight: 20 },
  tipNote: { fontSize: 11, color: COLORS.textSecondary, textAlign: 'center', marginTop: 14, lineHeight: 16 },
  guideRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 8 },
  guideRowIcon: { width: 42, height: 42, borderRadius: 13, backgroundColor: COLORS.background, borderWidth: 1, borderColor: COLORS.border, alignItems: 'center', justifyContent: 'center' },
  guideRowTitle: { fontSize: 15, fontWeight: '600', color: COLORS.textPrimary },
  guideRowSub: { fontSize: 12, color: COLORS.textSecondary, marginTop: 1 },
  fuelEstCard: { marginTop: 14, padding: 16, borderRadius: 18, backgroundColor: COLORS.background, borderWidth: 1, borderColor: COLORS.border },
  fuelEstTitle: { fontSize: 12, fontWeight: '700', color: COLORS.textSecondary, textTransform: 'uppercase', letterSpacing: 0.5 },
  fuelEstValue: { fontSize: 28, fontWeight: '800', marginTop: 2 },
  fuelWarn: { fontSize: 12, fontWeight: '600', color: COLORS.expense, marginTop: 8, lineHeight: 17 },
  fuelCardHint: { flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', gap: 2, marginTop: 8 },
  fuelDetailSection: { fontSize: 12, fontWeight: '700', color: COLORS.textSecondary, textTransform: 'uppercase', letterSpacing: 0.5, marginTop: 16, marginBottom: 4 },
  fuelDetailRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: COLORS.border },
  fuelDetailLabel: { fontSize: 14, color: COLORS.textSecondary },
  fuelDetailValue: { fontSize: 14, fontWeight: '700', color: COLORS.textPrimary },
  fuelDetailHighlight: { marginTop: 12, padding: 14, borderRadius: 16, backgroundColor: COLORS.background, borderWidth: 1, borderColor: COLORS.border, alignItems: 'center' },
  fuelDetailHighlightLabel: { fontSize: 12, fontWeight: '700', color: COLORS.textSecondary, textTransform: 'uppercase', letterSpacing: 0.5 },
  fuelDetailHighlightValue: { fontSize: 28, fontWeight: '800', marginVertical: 2 },
  fuelDetailRefuel: { flexDirection: 'row', paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: COLORS.border },
  fuelRefuelKm: { fontSize: 12, fontWeight: '600', color: COLORS.textSecondary, marginTop: 2 },
  fuelSoFar: { marginTop: 16, padding: 16, borderRadius: 18, backgroundColor: COLORS.background, borderWidth: 1, borderColor: COLORS.border },
  fuelSoFarLabel: { fontSize: 12, fontWeight: '700', color: COLORS.textSecondary, textTransform: 'uppercase', letterSpacing: 0.5 },
  fuelSoFarValue: { fontSize: 30, fontWeight: '800', marginTop: 2 },
  fuelStatGrid: { flexDirection: 'row', flexWrap: 'wrap', marginTop: 12, rowGap: 10 },
  fuelStat: { width: '33.33%', paddingRight: 6 },
  fuelStatLabel: { fontSize: 11, color: COLORS.textSecondary, fontWeight: '500' },
  fuelStatValue: { fontSize: 14, fontWeight: '700', color: COLORS.textPrimary, marginTop: 1 },
  fuelHint: { fontSize: 12, color: COLORS.textSecondary, marginTop: 8, lineHeight: 17 },
  fuelRefuelRow: { flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.background, padding: 12, borderRadius: 12, borderWidth: 1, borderColor: COLORS.border },
  fuelRefuelTitle: { fontSize: 14, fontWeight: '600', color: COLORS.textPrimary },
  fuelRefuelSub: { fontSize: 12, color: COLORS.textSecondary, marginTop: 2 },
  snackbar: { zIndex: 10000, position: 'absolute', bottom: 40, left: 20, right: 20, flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 14, paddingHorizontal: 16, borderRadius: 14, shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.15, shadowRadius: 6, elevation: 10000 },
  snackbarText: { color: '#FFF', fontSize: 14, fontWeight: '600' },
});
