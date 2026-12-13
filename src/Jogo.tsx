import { useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Link } from 'react-router-dom';
import { StatusJogo, statusJogo, urlCapa } from './diario';
import type { EntradaJogo, Jogo } from './diario';

const notas = ['1', '2', '3', '4', '5'] as const;
const esquema = z.object({
    name: z.string().trim().min(1, 'Informe o título.').max(150),
    platform: z.string().trim().max(80),
    genre: z.string().trim().max(80),
    status: z.enum(StatusJogo),
    progress: z.number({ error: 'Informe o progresso.' }).int('Use um número inteiro.').min(0).max(100),
    rating: z.union([z.literal(''), z.enum(notas)]),
    notes: z.string().trim().max(5000),
    imageUrl: z.string().trim().max(2048).refine(valor => {
        if (!valor) return true;
        try { return ['http:', 'https:'].includes(new URL(valor).protocol); }
        catch { return false; }
    }, 'Use uma URL HTTP ou HTTPS.'),
    favorite: z.boolean(),
});
type Campos = z.infer<typeof esquema>;

function valorDaNota(nota: number | null | undefined): Campos['rating'] {
    return notas.find(valor => Number(valor) === nota) ?? '';
}

export function FormularioJogo({ jogo, ocupado, salvar, cancelar }: {
    jogo?: Jogo;
    ocupado: boolean;
    salvar: (entrada: EntradaJogo) => void;
    cancelar: () => void;
}) {
    const { register, control, handleSubmit, formState: { errors } } = useForm<Campos>({
        resolver: zodResolver(esquema),
        defaultValues: {
            name: jogo?.name ?? '',
            platform: jogo?.platform ?? 'PC',
            genre: jogo?.genre ?? '',
            status: jogo?.status ?? StatusJogo.Jogando,
            progress: jogo?.progress ?? 0,
            rating: valorDaNota(jogo?.rating),
            notes: jogo?.notes ?? '',
            imageUrl: urlCapa(jogo?.imageUrl ?? null) ?? '',
            favorite: jogo?.favorite ?? false,
        },
    });
    const status = useWatch({ control, name: 'status' });
    const valorAtual = useWatch({ control, name: 'progress' });
    const fixo = status === StatusJogo.Desejado || status === StatusJogo.Concluido;
    const percentual = fixo ? (status === StatusJogo.Concluido ? 100 : 0) : valorAtual;

    function enviar(campos: Campos) {
        const progress = campos.status === StatusJogo.Desejado ? 0
            : campos.status === StatusJogo.Concluido ? 100
                : campos.progress;
        salvar({
            ...campos,
            status: progress === 100 ? StatusJogo.Concluido : campos.status,
            platform: campos.platform || 'PC',
            genre: campos.genre || null,
            imageUrl: campos.imageUrl || null,
            notes: campos.notes || null,
            rating: campos.rating ? Number(campos.rating) : null,
            progress,
        });
    }

    return <form noValidate onSubmit={handleSubmit(enviar)}>
        <fieldset className="campos campos-sem-borda" disabled={ocupado}>
            <label>Título<input {...register('name')} maxLength={150} required autoFocus
                aria-invalid={!!errors.name} aria-describedby={errors.name ? 'erro-titulo' : undefined} /></label>
            {errors.name && <p className="erro" id="erro-titulo">{errors.name.message}</p>}
            <div className="campos-duplos">
                <label>Plataforma<input {...register('platform')} maxLength={80} /></label>
                <label>Gênero<input {...register('genre')} maxLength={80} /></label>
            </div>
            <label>Status<select {...register('status')}>
                {Object.entries(statusJogo).map(([valor, texto]) => <option key={valor} value={valor}>{texto}</option>)}
            </select></label>
            <label>Progresso ({percentual}%)
                <input {...register('progress', { valueAsNumber: true })} type="range" min="0" max="100"
                    hidden={fixo} aria-label="Progresso" />
            </label>
            {errors.progress && <p className="erro">{errors.progress.message}</p>}
            <label>Nota<select {...register('rating')}>
                <option value="">Sem nota</option>
                {notas.map(nota => <option key={nota} value={nota}>{nota} de 5</option>)}
            </select></label>
            <label>Link da capa<input {...register('imageUrl')} type="url" maxLength={2048}
                aria-invalid={!!errors.imageUrl} aria-describedby={errors.imageUrl ? 'erro-capa' : undefined} /></label>
            {errors.imageUrl && <p className="erro" id="erro-capa">{errors.imageUrl.message}</p>}
            <label>Resenha ou anotações<textarea {...register('notes')} rows={3} maxLength={5000} /></label>
            <label className="linha"><input type="checkbox" {...register('favorite')} /> Favorito</label>
            <div className="acoes">
                <button type="button" onClick={cancelar}>Cancelar</button>
                <button type="submit" className="principal">{ocupado ? 'Salvando…' : 'Salvar jogo'}</button>
            </div>
        </fieldset>
    </form>;
}

export function CartaoJogo({ jogo, remover, detalhes = false }: { jogo: Jogo; remover?: () => void; detalhes?: boolean }) {
    const capa = urlCapa(jogo.imageUrl);
    const [capaComErro, alterarErro] = useState(false);
    return <article className="item">
        <div className="capa" aria-hidden="true">{capa && !capaComErro
            ? <img src={capa} alt="" referrerPolicy="no-referrer" onError={() => alterarErro(true)} />
            : jogo.name.slice(0, 2).toUpperCase()}</div>
        <h3>{detalhes ? jogo.name : <Link to={`/games/${jogo.id}`}>{jogo.name}</Link>}</h3>
        <p className="nota">{[jogo.genre, jogo.platform, statusJogo[jogo.status]].filter(Boolean).join(' · ')}</p>
        <progress aria-label={`Progresso de ${jogo.name}`} value={jogo.progress} max={100} />
        <p>{jogo.progress}%{jogo.rating != null ? ` · Nota ${jogo.rating}/5` : ''}{jogo.favorite ? ' · Favorito' : ''}</p>
        {remover && <button type="button" aria-label={`Desvincular ${jogo.name}`} onClick={remover}>Desvincular</button>}
    </article>;
}

export function Destaques({ jogos }: { jogos: Jogo[] }) {
    const favoritos = jogos.filter(jogo => jogo.favorite);
    const destaques = (favoritos.length ? favoritos : jogos.filter(jogo => jogo.status === StatusJogo.Jogando)).slice(0, 3);

    if (!destaques.length) return null;
    return <section className="painel mb-5">
        <h2>{favoritos.length ? 'Favoritos' : 'Em andamento'}</h2>
        <div className="grade">{destaques.map(jogo => <CartaoJogo key={jogo.id} jogo={jogo} />)}</div>
    </section>;
}
