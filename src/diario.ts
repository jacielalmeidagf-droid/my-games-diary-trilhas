export enum StatusJogo {
    Desejado = 'wishlist',
    Jogando = 'playing',
    Jogado = 'played',
    Concluido = 'completed',
}

export const statusJogo: Record<StatusJogo, string> = {
    wishlist: 'Quero jogar',
    playing: 'Jogando',
    played: 'Jogado',
    completed: 'Concluído',
};

export type EntradaJogo = {
    name: string;
    platform: string;
    genre: string | null;
    status: StatusJogo;
    progress: number;
    rating: number | null;
    notes: string | null;
    imageUrl: string | null;
    favorite: boolean;
};

export type Jogo = EntradaJogo & { id: string };
export type Lista = { id: string; name: string };

type Diario = {
    jogos: () => Promise<Jogo[]>;
    jogo: (id: string) => Promise<Jogo>;
    salvarJogo: (entrada: EntradaJogo, id?: string) => Promise<Jogo>;
    excluirJogo: (id: string) => Promise<void>;
    listas: () => Promise<Lista[]>;
    lista: (id: string) => Promise<Lista>;
    jogosDaLista: (id: string) => Promise<Jogo[]>;
    salvarLista: (nome: string, id?: string) => Promise<Lista>;
    excluirLista: (id: string) => Promise<void>;
    vincular: (id: string, jogo: string) => Promise<void>;
    desvincular: (id: string, jogo: string) => Promise<void>;
};

export const usandoApi = import.meta.env.MODE !== 'demo';
const api = import.meta.env.VITE_API_BASE_URL?.replace(/\/+$/, '') || '/api';
const chave = 'my-games-diary.demo.v1';

export class EntradaAusenteError extends Error {}

export function urlCapa(valor: string | null): string | undefined {
    if (!valor) return;
    try {
        const url = usandoApi ? new URL(valor, new URL(api, location.origin)) : new URL(valor);
        if (url.protocol === 'https:' || url.protocol === 'http:') return url.href;
    } catch {
        return;
    }
}

async function requisicao<T>(rota: string, method = 'GET', dados?: object): Promise<T> {
    const resposta = await fetch(api + rota, {
        method,
        headers: dados ? { 'Content-Type': 'application/json' } : undefined,
        body: dados ? JSON.stringify(dados) : undefined,
    });
    if (resposta.status === 404) throw new EntradaAusenteError('Registro inexistente.');
    if (!resposta.ok) {
        const erro = await resposta.json().catch(() => ({})) as { message?: string | string[] };
        const mensagem = Array.isArray(erro.message) ? erro.message.join(' ') : erro.message;
        throw new Error(mensagem || `A API retornou HTTP ${resposta.status}.`);
    }
    return resposta.status === 204 || (method === 'POST' && dados === undefined)
        ? undefined as T
        : await resposta.json() as T;
}

const diarioApi: Diario = {
    jogos: () => requisicao('/games'),
    jogo: id => requisicao(`/games/${id}`),
    salvarJogo: (dados, id) => id ? requisicao(`/games/${id}`, 'PATCH', dados) : requisicao('/games', 'POST', dados),
    excluirJogo: id => requisicao(`/games/${id}`, 'DELETE'),
    listas: () => requisicao('/lists'),
    lista: id => requisicao(`/lists/${id}`),
    jogosDaLista: id => requisicao(`/lists/${id}/games`),
    salvarLista: (name, id) => id ? requisicao(`/lists/${id}`, 'PATCH', { name }) : requisicao('/lists', 'POST', { name }),
    excluirLista: id => requisicao(`/lists/${id}`, 'DELETE'),
    vincular: (id, jogo) => requisicao(`/lists/${id}/games/${jogo}`, 'POST'),
    desvincular: (id, jogo) => requisicao(`/lists/${id}/games/${jogo}`, 'DELETE'),
};

type ListaLocal = Lista & { jogos: string[] };
type Dados = { jogos: Jogo[]; listas: ListaLocal[] };

const exemplos: Dados = {
    jogos: [
        { id: 'trilha-neon', name: 'Trilha Neon', genre: 'Corrida', platform: 'PC', status: StatusJogo.Jogando, progress: 40, rating: 4, notes: 'Experimentar uma rota diferente na próxima sessão.', imageUrl: null, favorite: true },
        { id: 'ilha-tempo', name: 'Ilha do Tempo', genre: 'Aventura', platform: 'Console', status: StatusJogo.Desejado, progress: 0, rating: null, notes: null, imageUrl: null, favorite: false },
    ],
    listas: [{ id: 'para-o-fim-de-semana', name: 'Para o fim de semana', jogos: ['ilha-tempo'] }],
};

function ler(): Dados {
    const valor = localStorage.getItem(chave);
    if (!valor) return structuredClone(exemplos);
    const dados: unknown = JSON.parse(valor);
    if (typeof dados === 'object' && dados !== null && 'jogos' in dados && 'listas' in dados
        && Array.isArray(dados.jogos) && Array.isArray(dados.listas)) {
        return dados as Dados;
    }
    throw new Error('Os registros locais estão em um formato inválido.');
}

function gravar(dados: Dados): void {
    localStorage.setItem(chave, JSON.stringify(dados));
}

function encontrar<T extends { id: string }>(itens: T[], id: string): T {
    const item = itens.find(entrada => entrada.id === id);
    if (!item) throw new EntradaAusenteError('Registro inexistente.');
    return item;
}

const diarioLocal: Diario = {
    async jogos() { return ler().jogos; },
    async jogo(id) { return encontrar(ler().jogos, id); },
    async salvarJogo(entrada, id) {
        const dados = ler();
        if (id) encontrar(dados.jogos, id);
        const jogo = { ...entrada, id: id ?? crypto.randomUUID() };
        dados.jogos = id ? dados.jogos.map(item => item.id === id ? jogo : item) : [...dados.jogos, jogo];
        gravar(dados);
        return jogo;
    },
    async excluirJogo(id) {
        const dados = ler();
        encontrar(dados.jogos, id);
        dados.jogos = dados.jogos.filter(jogo => jogo.id !== id);
        dados.listas = dados.listas.map(lista => ({ ...lista, jogos: lista.jogos.filter(jogo => jogo !== id) }));
        gravar(dados);
    },
    async listas() { return ler().listas; },
    async lista(id) { return encontrar(ler().listas, id); },
    async jogosDaLista(id) {
        const dados = ler();
        const lista = encontrar(dados.listas, id);
        return dados.jogos.filter(jogo => lista.jogos.includes(jogo.id));
    },
    async salvarLista(name, id) {
        const dados = ler();
        const lista = id ? encontrar(dados.listas, id) : { id: crypto.randomUUID(), name, jogos: [] };
        if (!id) dados.listas.push(lista);
        lista.name = name;
        gravar(dados);
        return lista;
    },
    async excluirLista(id) {
        const dados = ler();
        encontrar(dados.listas, id);
        dados.listas = dados.listas.filter(lista => lista.id !== id);
        gravar(dados);
    },
    async vincular(id, jogo) {
        const dados = ler();
        const lista = encontrar(dados.listas, id);
        encontrar(dados.jogos, jogo);
        if (lista.jogos.includes(jogo)) throw new Error('O jogo já faz parte da lista.');
        lista.jogos.push(jogo);
        gravar(dados);
    },
    async desvincular(id, jogo) {
        const dados = ler();
        const lista = encontrar(dados.listas, id);
        lista.jogos = lista.jogos.filter(jogoId => jogoId !== jogo);
        gravar(dados);
    },
};

export const diario = usandoApi ? diarioApi : diarioLocal;
