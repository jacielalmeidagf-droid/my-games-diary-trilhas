import { useEffect, useRef } from 'react';
import type { ReactNode } from 'react';

export function Modal({ titulo, ocupado, erro, fechar, children }: {
    titulo: string;
    ocupado: boolean;
    erro?: string;
    fechar: () => void;
    children: ReactNode;
}) {
    const dialogo = useRef<HTMLDialogElement>(null);

    useEffect(() => {
        const elemento = dialogo.current;
        elemento?.showModal();
        return () => elemento?.close();
    }, []);

    return <dialog ref={dialogo} className="painel" aria-labelledby="titulo-dialogo"
        onCancel={evento => { evento.preventDefault(); if (!ocupado) fechar(); }}>
        <header className="barra justify-between">
            <h2 id="titulo-dialogo">{titulo}</h2>
            <button type="button" aria-label="Fechar janela" disabled={ocupado} onClick={fechar}>✕</button>
        </header>
        {erro && <p className="erro" role="alert">{erro}</p>}
        {children}
    </dialog>;
}

export function Confirmar({ titulo, descricao, ocupado, erro, fechar, confirmar }: {
    titulo: string;
    descricao: string;
    ocupado: boolean;
    erro?: string;
    fechar: () => void;
    confirmar: () => void;
}) {
    return <Modal titulo={titulo} ocupado={ocupado} erro={erro} fechar={fechar}>
        <p>{descricao}</p>
        <div className="acoes">
            <button type="button" disabled={ocupado} onClick={fechar} autoFocus>Cancelar</button>
            <button className="perigo" type="button" disabled={ocupado} onClick={confirmar}>
                {ocupado ? 'Excluindo…' : 'Confirmar exclusão'}
            </button>
        </div>
    </Modal>;
}
