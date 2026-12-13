import { useState } from 'react';
import type { FormEvent } from 'react';
import type { Jogo, Lista } from './diario';
import { Modal } from './Modal';

export function normalizar(texto: string): string {
    return texto.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLocaleLowerCase('pt-BR').trim();
}

export function filtrarJogos(jogos: Jogo[], consulta: string): Jogo[] {
    const termo = normalizar(consulta);
    return jogos.filter(jogo => normalizar(`${jogo.name} ${jogo.genre ?? ''}`).includes(termo));
}

export function FormularioLista({ lista, ocupado, salvar, cancelar }: {
    lista?: Lista;
    ocupado: boolean;
    salvar: (nome: string) => void;
    cancelar: () => void;
}) {
    const [nome, alterarNome] = useState(lista?.name ?? '');
    const [erro, alterarErro] = useState('');

    function enviar(evento: FormEvent<HTMLFormElement>) {
        evento.preventDefault();
        if (nome.trim()) {
            alterarErro('');
            salvar(nome.trim());
        } else {
            alterarErro('Informe o nome da lista.');
        }
    }

    return <form className="campos" onSubmit={enviar}>
        <label>Nome da lista<input value={nome} onChange={evento => alterarNome(evento.target.value)}
            maxLength={150} required autoFocus disabled={ocupado} /></label>
        {erro && <p className="erro" role="alert">{erro}</p>}
        <div className="acoes">
            <button type="button" disabled={ocupado} onClick={cancelar}>Cancelar</button>
            <button type="submit" className="principal" disabled={ocupado}>{ocupado ? 'Salvando…' : 'Salvar lista'}</button>
        </div>
    </form>;
}

export function SelecionarJogo({ jogos, ocupado, erro, fechar, vincular }: {
    jogos: Jogo[];
    ocupado: boolean;
    erro: string;
    fechar: () => void;
    vincular: (id: string) => void;
}) {
    const [consulta, alterarConsulta] = useState('');
    const [selecionado, selecionar] = useState('');
    const visiveis = filtrarJogos(jogos, consulta);
    const selecionadoVisivel = visiveis.some(jogo => jogo.id === selecionado);

    return <Modal titulo="Adicionar jogo à lista" ocupado={ocupado} erro={erro} fechar={fechar}>
        <form className="campos" onSubmit={evento => {
            evento.preventDefault();
            if (selecionadoVisivel) vincular(selecionado);
        }}>
            <label>Buscar por nome ou gênero<input type="search" value={consulta}
                onChange={evento => alterarConsulta(evento.target.value)} autoFocus /></label>
            {visiveis.length === 0 && <p className="vazio">Nenhum jogo disponível para esta busca.</p>}
            {visiveis.map(jogo => <label className="linha" key={jogo.id}>
                <input type="radio" name="jogo" checked={jogo.id === selecionado} onChange={() => selecionar(jogo.id)} />
                {jogo.name}
            </label>)}
            <div className="acoes">
                <button type="button" disabled={ocupado} onClick={fechar}>Cancelar</button>
                <button type="submit" className="principal" disabled={ocupado || !selecionadoVisivel}>Vincular jogo</button>
            </div>
        </form>
    </Modal>;
}
