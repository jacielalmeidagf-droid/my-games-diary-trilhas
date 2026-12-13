import { useEffect, useMemo, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { diario, EntradaAusenteError, statusJogo, StatusJogo, usandoApi } from './diario';
import type { Jogo, Lista } from './diario';
import { CartaoJogo, Destaques, FormularioJogo } from './Jogo';
import { filtrarJogos, FormularioLista, SelecionarJogo } from './Lista';
import { Confirmar, Modal } from './Modal';

type Rota =
    | { pagina: 'biblioteca' | 'listas' | 'perfil' }
    | { pagina: 'lista' | 'jogo'; id: string }
    | { pagina: 'ausente' };

type Dados = { jogos: Jogo[]; listas: Lista[]; lista?: Lista; jogo?: Jogo; vinculados: Jogo[] };
type Janela = 'novo-jogo' | 'editar-jogo' | 'excluir-jogo' | 'nova-lista' | 'renomear-lista' | 'excluir-lista' | 'vincular';

function interpretarRota(caminho: string): Rota {
    const limpo = caminho.replace(/\/$/, '');
    if (!limpo || limpo === '/games') return { pagina: 'biblioteca' };
    if (limpo === '/lists') return { pagina: 'listas' };
    if (limpo === '/profile') return { pagina: 'perfil' };
    const detalhe = limpo.match(/^\/(games|lists)\/([a-z0-9-]{1,128})$/i);
    if (detalhe) return { pagina: detalhe[1] === 'lists' ? 'lista' : 'jogo', id: detalhe[2] };
    return { pagina: 'ausente' };
}

async function carregar(rota: Rota): Promise<Dados> {
    if (rota.pagina === 'ausente') throw new EntradaAusenteError('Página inexistente.');
    const [jogos, listas] = await Promise.all([diario.jogos(), diario.listas()]);
    if (rota.pagina === 'lista') {
        const [lista, vinculados] = await Promise.all([diario.lista(rota.id), diario.jogosDaLista(rota.id)]);
        return { jogos, listas, lista, vinculados };
    }
    if (rota.pagina === 'jogo') return { jogos, listas, jogo: await diario.jogo(rota.id), vinculados: [] };
    return { jogos, listas, vinculados: [] };
}

function Perfil({ jogos, listas }: { jogos: Jogo[]; listas: Lista[] }) {
    const chaveNome = 'my-games-diary.perfil';
    const [nome, alterarNome] = useState(() => {
        try { return localStorage.getItem(chaveNome) ?? ''; } catch { return ''; }
    });
    const [mensagem, alterarMensagem] = useState('');

    function salvar(evento: FormEvent<HTMLFormElement>) {
        evento.preventDefault();
        try {
            localStorage.setItem(chaveNome, nome.trim());
            alterarNome(nome.trim());
            alterarMensagem('Nome do perfil salvo neste navegador.');
        } catch {
            alterarMensagem('O navegador não conseguiu salvar o perfil.');
        }
    }

    return <section className="painel max-w-lg">
        <h1>Perfil</h1>
        <p>{jogos.length} jogos · {jogos.filter(jogo => jogo.status === StatusJogo.Concluido).length} concluídos · {listas.length} listas</p>
        <form className="campos" onSubmit={salvar}>
            <label>Apelido no diário<input value={nome} onChange={evento => alterarNome(evento.target.value)} maxLength={60} /></label>
            <button type="submit" className="principal">Salvar perfil</button>
        </form>
        <p role="status">{mensagem}</p>
    </section>;
}

export default function MyGamesDiary() {
    const { pathname } = useLocation();
    const navegar = useNavigate();
    const rota = useMemo(() => interpretarRota(pathname), [pathname]);
    const [versao, atualizar] = useState(0);
    const [carregamento, alterarCarregamento] = useState<{ caminho: string; dados?: Dados; falha?: Error } | null>(null);
    const [erro, alterarErro] = useState('');
    const [aviso, alterarAviso] = useState('');
    const [ocupado, alterarOcupado] = useState(false);
    const [busca, alterarBusca] = useState('');
    const [filtro, alterarFiltro] = useState<StatusJogo | ''>('');
    const [plataforma, alterarPlataforma] = useState('');
    const [janela, alterarJanela] = useState<Janela | null>(null);
    const gravando = useRef(false);
    const atual = carregamento?.caminho === pathname ? carregamento : null;
    const dados = atual?.dados;
    const falha = atual?.falha;

    useEffect(() => {
        alterarJanela(null);
        alterarErro('');
    }, [pathname]);

    useEffect(() => {
        let ativo = true;
        carregar(rota).then(dados => {
            if (ativo) alterarCarregamento({ caminho: pathname, dados });
        }).catch((falha: unknown) => {
            if (ativo) alterarCarregamento({ caminho: pathname, falha: falha instanceof Error ? falha : new Error('Erro inesperado.') });
        });
        return () => { ativo = false; };
    }, [pathname, rota, versao]);

    function abrir(proxima: Janela | null) {
        alterarErro('');
        alterarJanela(proxima);
    }

    async function executar<T>(operacao: () => Promise<T>, mensagem: string, destino?: (resultado: T) => string) {
        if (gravando.current) return;
        gravando.current = true;
        alterarOcupado(true);
        alterarErro('');
        try {
            const resultado = await operacao();
            alterarAviso(mensagem);
            abrir(null);
            if (destino) navegar(destino(resultado));
            atualizar(anterior => anterior + 1);
        } catch (falha) {
            alterarErro(falha instanceof Error ? falha.message : 'Não foi possível salvar.');
        } finally {
            gravando.current = false;
            alterarOcupado(false);
        }
    }

    const fechar = () => abrir(null);
    let conteudo;
    if (falha instanceof EntradaAusenteError) {
        conteudo = <p role="alert">{falha.message} <Link to="/games">Voltar à biblioteca</Link></p>;
    } else if (falha) {
        conteudo = <div className="painel">
            <p className="erro" role="alert">Não foi possível carregar o diário. {falha.message}</p>
            <button type="button" onClick={() => { alterarCarregamento(null); atualizar(valor => valor + 1); }}>Tentar novamente</button>
        </div>;
    } else if (!dados) {
        conteudo = <p role="status">Carregando diário…</p>;
    } else if (dados.jogo) {
        const jogo = dados.jogo;
        conteudo = <section className="painel max-w-2xl" aria-label="Detalhes do jogo">
            <Link to="/games">← Biblioteca</Link>
            <h1>Detalhes do jogo</h1>
            <CartaoJogo key={jogo.imageUrl} jogo={jogo} detalhes />
            {jogo.notes && <div className="mt-4"><h2>Resenha ou anotações</h2><p className="whitespace-pre-wrap">{jogo.notes}</p></div>}
            <div className="acoes">
                <button type="button" onClick={() => abrir('editar-jogo')}>Editar jogo</button>
                <button type="button" className="perigo" onClick={() => abrir('excluir-jogo')}>Excluir jogo</button>
            </div>
            {janela === 'editar-jogo' && <Modal titulo="Editar jogo" ocupado={ocupado} erro={erro} fechar={fechar}>
                <FormularioJogo jogo={jogo} ocupado={ocupado} cancelar={fechar}
                    salvar={entrada => executar(() => diario.salvarJogo(entrada, jogo.id), 'Jogo atualizado.')} />
            </Modal>}
            {janela === 'excluir-jogo' && <Confirmar titulo="Excluir jogo" descricao={`Remover "${jogo.name}" da biblioteca e das listas?`}
                ocupado={ocupado} erro={erro} fechar={fechar}
                confirmar={() => executar(() => diario.excluirJogo(jogo.id), 'Jogo excluído.', () => '/games')} />}
        </section>;
    } else if (dados.lista) {
        const lista = dados.lista;
        const ids = new Set(dados.vinculados.map(jogo => jogo.id));
        conteudo = <section className="painel">
            <Link to="/lists">← Listas</Link>
            <h1>{lista.name}</h1>
            <div className="barra">
                <button type="button" className="principal" onClick={() => abrir('vincular')}>Adicionar jogo à lista</button>
                <button type="button" onClick={() => abrir('renomear-lista')}>Renomear</button>
                <button type="button" className="perigo" onClick={() => abrir('excluir-lista')}>Excluir lista</button>
            </div>
            {dados.vinculados.length ? <div className="grade">{dados.vinculados.map(jogo =>
                <CartaoJogo jogo={jogo} key={jogo.id} remover={ocupado ? undefined
                    : () => executar(() => diario.desvincular(lista.id, jogo.id), 'Vínculo removido.')} />)}</div>
                : <p className="vazio">Esta lista está vazia. Adicione um jogo da biblioteca para começar.</p>}
            {janela === 'vincular' && <SelecionarJogo jogos={dados.jogos.filter(jogo => !ids.has(jogo.id))} ocupado={ocupado}
                erro={erro} fechar={fechar}
                vincular={jogo => executar(() => diario.vincular(lista.id, jogo), 'Jogo adicionado à lista.')} />}
            {janela === 'renomear-lista' && <Modal titulo="Renomear lista" ocupado={ocupado} erro={erro} fechar={fechar}>
                <FormularioLista lista={lista} ocupado={ocupado} cancelar={fechar}
                    salvar={nome => executar(() => diario.salvarLista(nome, lista.id), 'Lista renomeada.')} />
            </Modal>}
            {janela === 'excluir-lista' && <Confirmar titulo="Excluir lista"
                descricao={`Excluir "${lista.name}"? Os jogos ficam na biblioteca.`} ocupado={ocupado} erro={erro} fechar={fechar}
                confirmar={() => executar(() => diario.excluirLista(lista.id), 'Lista excluída.', () => '/lists')} />}
        </section>;
    } else if (rota.pagina === 'listas') {
        conteudo = <section className="painel">
            <div className="barra justify-between">
                <h1>Listas personalizadas</h1>
                <button type="button" className="principal" onClick={() => abrir('nova-lista')}>Nova lista</button>
            </div>
            {dados.listas.length ? <div className="grade">{dados.listas.map(lista =>
                <article className="item" key={lista.id}><h3><Link to={`/lists/${lista.id}`}>{lista.name}</Link></h3></article>)}</div>
                : <p className="vazio">Você ainda não criou listas.</p>}
            {janela === 'nova-lista' && <Modal titulo="Nova lista" ocupado={ocupado} erro={erro} fechar={fechar}>
                <FormularioLista ocupado={ocupado} cancelar={fechar}
                    salvar={nome => executar(() => diario.salvarLista(nome), 'Lista criada.', nova => `/lists/${nova.id}`)} />
            </Modal>}
        </section>;
    } else if (rota.pagina === 'perfil') {
        conteudo = <Perfil jogos={dados.jogos} listas={dados.listas} />;
    } else {
        const plataformas = [...new Set(dados.jogos.map(jogo => jogo.platform))].sort();
        const visiveis = filtrarJogos(dados.jogos, busca).filter(jogo =>
            (!filtro || jogo.status === filtro) && (!plataforma || jogo.platform === plataforma));
        conteudo = <>
            <div className="barra justify-between">
                <h1>Biblioteca</h1>
                <button type="button" className="principal" onClick={() => abrir('novo-jogo')}>Novo jogo</button>
            </div>
            <Destaques jogos={dados.jogos} />
            <section className="painel">
                <h2>Todos os jogos</h2>
                <div className="barra">
                    <label>Buscar por título ou gênero<input type="search" value={busca} onChange={evento => alterarBusca(evento.target.value)} /></label>
                    <label>Filtrar por status<select value={filtro} onChange={evento => alterarFiltro(evento.target.value as StatusJogo | '')}>
                        <option value="">Todos</option>
                        {Object.entries(statusJogo).map(([valor, texto]) => <option key={valor} value={valor}>{texto}</option>)}
                    </select></label>
                    <label>Filtrar por plataforma<select value={plataforma} onChange={evento => alterarPlataforma(evento.target.value)}>
                        <option value="">Todas</option>
                        {plataformas.map(valor => <option key={valor}>{valor}</option>)}
                    </select></label>
                </div>
                {visiveis.length ? <div className="grade">{visiveis.map(jogo => <CartaoJogo jogo={jogo} key={jogo.id} />)}</div>
                    : <p className="vazio">{dados.jogos.length ? 'Nenhum jogo corresponde aos filtros.' : 'A biblioteca está vazia. Cadastre um jogo para começar.'}</p>}
            </section>
            {janela === 'novo-jogo' && <Modal titulo="Novo jogo" ocupado={ocupado} erro={erro} fechar={fechar}>
                <FormularioJogo ocupado={ocupado} cancelar={fechar}
                    salvar={entrada => executar(() => diario.salvarJogo(entrada), 'Jogo cadastrado.', novo => `/games/${novo.id}`)} />
            </Modal>}
        </>;
    }

    return <>
        <header className="topo">
            <Link className="marca" to="/games">MyGamesDiary</Link>
            <nav className="barra" aria-label="Navegação do diário">
                <Link to="/games" aria-current={['biblioteca', 'jogo'].includes(rota.pagina) ? 'page' : undefined}>Biblioteca</Link>
                <Link to="/lists" aria-current={['listas', 'lista'].includes(rota.pagina) ? 'page' : undefined}>Listas</Link>
                <Link to="/profile" aria-current={rota.pagina === 'perfil' ? 'page' : undefined}>Perfil</Link>
            </nav>
        </header>
        <main className="pagina">
            {!usandoApi && <p className="nota">Modo demonstração · Dados salvos neste navegador</p>}
            {erro && !janela && <p className="erro" role="alert">{erro}</p>}
            {aviso && <p role="status">{aviso}</p>}
            {conteudo}
        </main>
    </>;
}
