'use client'

/**
 * Loja: lê tudo do Supabase e grava chamando o banco. Nenhuma conta de nível, bonificação ou ranking é feita aqui.
 * Toda ação devolve true se deu certo; se não, mostra o motivo na tela e devolve false (ou undefined).
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import type { Acesso, Campanha, Consorcio, Dados, Etapa, Evento, Funcao, Indicacao, Nivel, Parceiro, Permissoes, PosicaoRanking, RegrasPrograma, Sessao, Tela, Usuario } from './tipos'
import { supabase } from './supabase'
import { carregar, dadosVazios, DIREITO_DO_BANCO, lerSessao } from './carregar'
import { acessoDe, soDigitos } from './regras'
import { useAvisar } from '@/components/ds/Avisos'

export type NovaIndicacao = Pick<Indicacao, 'parceiroId' | 'nome' | 'telefone' | 'quemE' | 'email' | 'credito' | 'genero' | 'idade' | 'tipoBem'>
export type DadosParceiro = Pick<Parceiro, 'nome' | 'telefone' | 'email' | 'cidade'> & { nascimento?: string }
export type DadosCampanha = Omit<Campanha, 'id' | 'imagem' | 'imagemPath' | 'publicadaEm' | 'apuradaEm'> & { id?: string; arquivo?: File }

interface Loja {
  pronto: boolean
  dados: Dados
  sessao: Sessao | null
  /** Devolve a mensagem de erro, ou nada se entrou. */
  entrar: (email: string, senha: string) => Promise<string | undefined>
  sair: () => Promise<void>
  recarregar: () => Promise<void>

  criarIndicacao: (nova: NovaIndicacao, autor: 'raul' | 'parceiro') => Promise<boolean>
  atualizarIndicacao: (id: string, patch: Partial<NovaIndicacao>) => Promise<boolean>
  excluirIndicacao: (id: string) => Promise<boolean>
  /** Etapas do dia a dia. Fechado e pago só saem de contrato e pagamento. */
  moverEtapa: (id: string, etapa: Etapa) => Promise<boolean>
  registrarEvento: (id: string, ev: Pick<Evento, 'tipo' | 'texto' | 'visivelParceiro' | 'canal'>) => Promise<boolean>
  alternarVisibilidade: (eventoId: string, visivel: boolean) => Promise<boolean>

  registrarContrato: (indicacaoId: string, c: { valor: number; contratadoEm: string; primeiroVencimento: string }) => Promise<boolean>
  corrigirContrato: (contratoId: string, valor: number) => Promise<boolean>
  excluirContrato: (contratoId: string) => Promise<boolean>
  /** Sem data, reabre. */
  cancelarContrato: (contratoId: string, em: string | null) => Promise<boolean>
  /** Sem data, regulariza. */
  marcarContratoEmAtraso: (contratoId: string, desde: string | null) => Promise<boolean>
  /** Sem data, desfaz. */
  confirmarParcela: (contratoId: string, numero: number, em: string | null) => Promise<boolean>
  /** Sem data, desfaz. */
  registrarPagamento: (pagamentoId: string, em: string | null) => Promise<boolean>
  /** Sem valor, volta ao calculado. */
  ajustarBonificacao: (bonificacaoId: string, valor: number | null, motivo?: string) => Promise<boolean>

  /** Devolve o id do parceiro novo. */
  criarParceiro: (p: DadosParceiro) => Promise<string | undefined>
  atualizarParceiro: (id: string, patch: Partial<Omit<DadosParceiro, 'email'>> & { bloqueado?: boolean }) => Promise<boolean>
  excluirParceiro: (id: string) => Promise<boolean>
  /** E-mail de login e senha do parceiro. Só o administrador. */
  mudarAcesso: (id: string, a: { email?: string; senha?: string }) => Promise<boolean>
  trocarFoto: (id: string, arquivo: File) => Promise<boolean>
  /** Gera um link novo (o anterior deixa de valer). O código fica em `parceiro.convite` até sair da página. */
  gerarConvite: (parceiroId: string) => Promise<boolean>
  salvarConsorcio: (parceiroId: string, c: Omit<Consorcio, 'id' | 'atrasos'> & { id?: string }) => Promise<boolean>
  excluirConsorcio: (id: string) => Promise<boolean>
  registrarAtraso: (consorcioId: string, vencimento: string) => Promise<boolean>
  /** Sem data, reabre o atraso. */
  regularizarAtraso: (atrasoId: string, em: string | null) => Promise<boolean>
  excluirAtraso: (atrasoId: string) => Promise<boolean>
  concederNivel: (parceiroId: string, nivelId: string, motivo: string) => Promise<boolean>
  liberarCampanha: (parceiroId: string, campanhaId: string, liberar: boolean) => Promise<boolean>

  salvarCampanha: (c: DadosCampanha) => Promise<string | undefined>
  publicarCampanha: (id: string) => Promise<boolean>
  removerCampanha: (id: string) => Promise<boolean>
  lerRanking: (campanhaId: string) => Promise<PosicaoRanking[]>
  marcarSugestoesLidas: () => Promise<boolean>

  salvarNiveis: (niveis: Nivel[]) => Promise<boolean>
  salvarPermissoes: (p: Permissoes) => Promise<boolean>
  salvarRegras: (r: RegrasPrograma) => Promise<boolean>
  salvarRecorrencia: (f: Dados['recorrencia']) => Promise<boolean>
  salvarEtapasPagamento: (e: { percentual: number; parcelaGatilho: number }[]) => Promise<boolean>
  salvarUsuario: (u: { id?: string; nome: string; email: string; funcao: Funcao; ativo: boolean; senha?: string }) => Promise<boolean>
  removerUsuario: (id: string) => Promise<boolean>

  marcarTourVisto: () => Promise<boolean>
  enviarSugestao: (texto: string) => Promise<boolean>
  queroSerCliente: () => Promise<boolean>
  marcarNotificacoesLidas: () => Promise<boolean>
}

const Ctx = createContext<Loja | null>(null)

const TABELAS_AO_VIVO = ['notificacoes', 'indicacoes', 'indicacao_eventos', 'contratos', 'pagamentos', 'campanhas', 'parceiros']

type Resposta = { error: { message: string; code?: string } | null }

/** As mensagens escritas no banco já são para a pessoa; as técnicas ganham uma tradução. */
export function mensagemDeErro(e: unknown): string {
  const { message = '', code = '' } = (e ?? {}) as { message?: string; code?: string }
  if (code === 'P0001') return message
  if (code === '42501') return 'Seu acesso não permite fazer isso.'
  if (code === '23505') return message.includes('email') ? 'Já existe um cadastro com este e-mail.' : 'Já existe um registro igual a este.'
  if (code === '23503') return 'Este registro tem histórico ligado a ele e não pode ser excluído.'
  if (code === '23514') return message.includes('telefone') ? 'Confira o telefone: precisa ter DDD e número.' : 'Algum valor está fora do permitido. Confira os campos.'
  if (message.includes('Failed to fetch') || message.includes('NetworkError')) return 'Sem conexão. Confira a internet e tente de novo.'
  if (!code && message) return message
  return 'Não deu para concluir. Tente de novo.'
}

/** Dia no fuso da pessoa (AAAA-MM-DD). */
export function soDia(d: string | Date) {
  if (typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d)) return d
  const x = new Date(d)
  return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`
}
const diaOuNada = (d?: string | null) => (d ? soDia(d) : null)

function colunasIndicacao(p: Partial<NovaIndicacao>) {
  const o: Record<string, unknown> = {}
  if ('parceiroId' in p) o.parceiro_id = p.parceiroId
  if (p.nome !== undefined) o.nome = p.nome.trim()
  if (p.telefone !== undefined) o.telefone = soDigitos(p.telefone)
  if (p.quemE !== undefined) o.quem_e = p.quemE
  if ('email' in p) o.email = p.email?.trim() || null
  if ('credito' in p) o.credito = p.credito || null
  if ('genero' in p) o.genero = p.genero || null
  if ('idade' in p) o.idade = p.idade ?? null
  if ('tipoBem' in p) o.tipo_bem = p.tipoBem ?? null
  return o
}

async function enviarArquivo(balde: 'campanhas' | 'fotos', pasta: string, arquivo: File) {
  const ext = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' }[arquivo.type]
  if (!ext) throw new Error('Use uma foto em JPG, PNG ou WebP.')
  if (arquivo.size > (balde === 'fotos' ? 2 : 5) * 1024 * 1024) throw new Error(`A foto pode ter até ${balde === 'fotos' ? 2 : 5} MB.`)
  const caminho = `${pasta}/${crypto.randomUUID()}.${ext}`
  const { error } = await supabase.storage.from(balde).upload(caminho, arquivo, { contentType: arquivo.type })
  if (error) throw error
  return caminho
}

async function servidor(metodo: 'POST' | 'PATCH' | 'DELETE', caminho: string, corpo: unknown) {
  const { data } = await supabase.auth.getSession()
  const r = await fetch(caminho, { method: metodo, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${data.session?.access_token ?? ''}` }, body: JSON.stringify(corpo) })
  if (!r.ok) throw new Error(((await r.json().catch(() => null)) as { erro?: string } | null)?.erro ?? 'Não deu para concluir. Tente de novo.')
}

export function LojaProvider({ children }: { children: ReactNode }) {
  const avisar = useAvisar()
  const [dados, setDados] = useState<Dados>(dadosVazios)
  const [sessao, setSessao] = useState<Sessao | null>(null)
  const [pronto, setPronto] = useState(false)
  const [convites, setConvites] = useState<Record<string, string>>({})
  const pedido = useRef(0)

  const recarregar = useCallback(async () => {
    const n = ++pedido.current
    const d = await carregar()
    // só vale a leitura mais recente
    if (n === pedido.current) setDados(d)
  }, [])

  /** Confere quem é a pessoa logada e carrega o que ela pode ver. */
  const abrir = useCallback(
    async (usuarioId: string) => {
      const s = await lerSessao(usuarioId)
      if (!s) {
        await supabase.auth.signOut({ scope: 'local' })
        return false
      }
      await recarregar()
      setSessao(s)
      return true
    },
    [recarregar],
  )

  const limpar = useCallback(() => {
    pedido.current++
    setSessao(null)
    setDados(dadosVazios())
    setConvites({})
  }, [])

  useEffect(() => {
    let vivo = true
    void (async () => {
      try {
        const { data } = await supabase.auth.getSession()
        // o link de "Recuperar senha" abre uma sessão só para trocar a senha
        if (data.session && vivo) await abrir(data.session.user.id)
      } catch (e) {
        avisar(mensagemDeErro(e), { tipo: 'erro' })
      } finally {
        if (vivo) setPronto(true)
      }
    })()
    const { data: ouvinte } = supabase.auth.onAuthStateChange((evento) => {
      if (evento === 'SIGNED_OUT') limpar()
    })
    return () => {
      vivo = false
      ouvinte.subscription.unsubscribe()
    }
  }, [abrir, limpar, avisar])

  // tempo real: outra pessoa mexeu, ou a aba voltou para a frente
  useEffect(() => {
    if (!sessao) return
    let espera: ReturnType<typeof setTimeout> | undefined
    const agendar = () => {
      clearTimeout(espera)
      espera = setTimeout(() => void recarregar().catch(() => {}), 400)
    }
    const canal = supabase.channel('rc-connect')
    for (const table of TABELAS_AO_VIVO) canal.on('postgres_changes', { event: '*', schema: 'public', table }, agendar)
    canal.subscribe()
    const aoVoltar = () => document.visibilityState === 'visible' && agendar()
    document.addEventListener('visibilitychange', aoVoltar)
    return () => {
      clearTimeout(espera)
      document.removeEventListener('visibilitychange', aoVoltar)
      void supabase.removeChannel(canal)
    }
  }, [sessao, recarregar])

  const loja = useMemo<Loja>(() => {
    /** Executa, recarrega e avisa se falhar. */
    async function fazer<T>(fn: () => Promise<T>): Promise<T | undefined> {
      try {
        const r = await fn()
        await recarregar()
        return r
      } catch (e) {
        avisar(mensagemDeErro(e), { tipo: 'erro' })
        return undefined
      }
    }
    const ok = (fn: () => PromiseLike<Resposta>) =>
      fazer(async () => {
        const { error } = await fn()
        if (error) throw error
        return true
      }).then(Boolean)
    /** Para update e delete: o banco não reclama quando a permissão esconde a linha, então confere se mudou algo. */
    const okLinha = (fn: () => PromiseLike<Resposta & { data: unknown[] | null }>) =>
      fazer(async () => {
        const { error, data } = await fn()
        if (error) throw error
        if (!data?.length) throw { code: '42501' }
        return true
      }).then(Boolean)
    const rpc = (nome: string, args?: Record<string, unknown>) => ok(() => supabase.rpc(nome, args))

    return {
      pronto,
      dados: Object.keys(convites).length ? { ...dados, parceiros: dados.parceiros.map((p) => (convites[p.id] ? { ...p, convite: convites[p.id] } : p)) } : dados,
      sessao,
      recarregar,
      async entrar(email, senha) {
        try {
          const { data, error } = await supabase.auth.signInWithPassword({ email: email.trim().toLowerCase(), password: senha })
          if (error) return error.code === 'invalid_credentials' ? 'E-mail ou senha não conferem.' : error.status === 429 ? 'Muitas tentativas. Espere alguns minutos.' : mensagemDeErro({ message: error.message, code: error.message.includes('fetch') ? '' : 'auth' })
          if (!(await abrir(data.user.id))) return 'Seu acesso está bloqueado ou foi desativado. Fale com o Raul.'
        } catch (e) {
          return mensagemDeErro(e)
        }
      },
      async sair() {
        await supabase.auth.signOut({ scope: 'local' })
        limpar()
      },

      criarIndicacao: (nova, autor) =>
        ok(() => supabase.from('indicacoes').insert({ ...colunasIndicacao(nova), origem: autor === 'raul' ? 'equipe' : 'parceiro', consentimento_em: autor === 'parceiro' ? new Date().toISOString() : null })),
      atualizarIndicacao: (id, patch) => okLinha(() => supabase.from('indicacoes').update(colunasIndicacao(patch)).eq('id', id).select('id')),
      excluirIndicacao: (id) => okLinha(() => supabase.from('indicacoes').delete().eq('id', id).select('id')),
      moverEtapa: (id, etapa) => rpc('mover_etapa', { p_indicacao: id, p_etapa: etapa }),
      registrarEvento: (id, ev) => ok(() => supabase.from('indicacao_eventos').insert({ indicacao_id: id, tipo: ev.tipo, texto: ev.texto, visivel_parceiro: ev.visivelParceiro, canal: ev.canal ?? null })),
      alternarVisibilidade: (eventoId, visivel) => okLinha(() => supabase.from('indicacao_eventos').update({ visivel_parceiro: visivel }).eq('id', eventoId).select('id')),

      registrarContrato: (id, c) => rpc('registrar_contrato', { p_indicacao: id, p_valor: c.valor, p_contratado_em: soDia(c.contratadoEm), p_primeiro_vencimento: soDia(c.primeiroVencimento) }),
      corrigirContrato: (id, valor) => rpc('corrigir_contrato', { p_contrato: id, p_valor: valor }),
      excluirContrato: (id) => rpc('excluir_contrato', { p_contrato: id }),
      cancelarContrato: (id, em) => rpc('cancelar_contrato', { p_contrato: id, p_em: diaOuNada(em) }),
      marcarContratoEmAtraso: (id, desde) => rpc('marcar_contrato_em_atraso', { p_contrato: id, p_desde: diaOuNada(desde) }),
      confirmarParcela: (id, numero, em) => rpc('confirmar_parcela', { p_contrato: id, p_numero: numero, p_pago_em: diaOuNada(em) }),
      registrarPagamento: (id, em) => rpc('registrar_pagamento', { p_pagamento: id, p_em: diaOuNada(em) }),
      ajustarBonificacao: (id, valor, motivo) => rpc('ajustar_bonificacao', { p_bonificacao: id, p_valor: valor, p_motivo: motivo ?? null }),

      criarParceiro: (p) =>
        fazer(async () => {
          const { data, error } = await supabase
            .from('parceiros')
            .insert({ nome: p.nome.trim(), telefone: soDigitos(p.telefone), email: p.email.trim().toLowerCase(), cidade: p.cidade.trim() || null, nascimento: diaOuNada(p.nascimento), criado_por: sessao?.usuarioId })
            .select('id')
            .single()
          if (error) throw error
          return data.id as string
        }),
      atualizarParceiro: (id, p) => {
        const o: Record<string, unknown> = {}
        if (p.nome !== undefined) o.nome = p.nome.trim()
        if (p.telefone !== undefined) o.telefone = soDigitos(p.telefone)
        if (p.cidade !== undefined) o.cidade = p.cidade.trim() || null
        if ('nascimento' in p) o.nascimento = diaOuNada(p.nascimento)
        if (p.bloqueado !== undefined) o.bloqueado = p.bloqueado
        return okLinha(() => supabase.from('parceiros').update(o).eq('id', id).select('id'))
      },
      excluirParceiro: (id) => fazer(async () => (await servidor('DELETE', '/api/parceiro', { id }), true)).then(Boolean),
      mudarAcesso: (id, a) => fazer(async () => (await servidor('PATCH', '/api/parceiro', { id, ...a }), true)).then(Boolean),
      trocarFoto: (id, arquivo) =>
        fazer(async () => {
          const antiga = dados.parceiros.find((p) => p.id === id)?.fotoPath
          const caminho = await enviarArquivo('fotos', id, arquivo)
          const eu = dados.parceiros.find((p) => p.id === id)
          const { error } =
            sessao?.papel === 'parceiro'
              ? await supabase.rpc('atualizar_meu_perfil', { p_telefone: eu?.telefone, p_cidade: eu?.cidade ?? '', p_nascimento: diaOuNada(eu?.nascimento), p_foto_path: caminho })
              : await supabase.from('parceiros').update({ foto_path: caminho }).eq('id', id)
          if (error) throw error
          if (antiga) await supabase.storage.from('fotos').remove([antiga])
          return true
        }).then(Boolean),
      async gerarConvite(id) {
        const { data, error } = await supabase.rpc('criar_convite', { p_parceiro: id })
        if (error) {
          avisar(mensagemDeErro(error), { tipo: 'erro' })
          return false
        }
        setConvites((c) => ({ ...c, [id]: data as string }))
        return true
      },
      salvarConsorcio: (parceiroId, c) => {
        const linha = { valor_carta: c.valorCarta ?? null, valor_parcela: c.valorParcela ?? null, contratado_em: soDia(c.contratadoEm), situacao: c.situacao, encerrado_em: c.situacao === 'ativo' ? null : diaOuNada(c.encerradoEm) }
        return c.id ? okLinha(() => supabase.from('consorcios').update(linha).eq('id', c.id!).select('id')) : ok(() => supabase.from('consorcios').insert({ ...linha, parceiro_id: parceiroId }))
      },
      excluirConsorcio: (id) => okLinha(() => supabase.from('consorcios').delete().eq('id', id).select('id')),
      registrarAtraso: (id, vencimento) => ok(() => supabase.from('atrasos').insert({ consorcio_id: id, vencimento: soDia(vencimento), registrado_por: sessao?.usuarioId })),
      regularizarAtraso: (id, em) => okLinha(() => supabase.from('atrasos').update({ regularizado_em: diaOuNada(em) }).eq('id', id).select('id')),
      excluirAtraso: (id) => okLinha(() => supabase.from('atrasos').delete().eq('id', id).select('id')),
      concederNivel: (parceiroId, nivelId, motivo) => rpc('conceder_nivel', { p_parceiro: parceiroId, p_nivel: nivelId, p_motivo: motivo }),
      liberarCampanha: (parceiroId, campanhaId, liberar) =>
        liberar
          ? ok(() => supabase.from('campanha_liberacoes').insert({ parceiro_id: parceiroId, campanha_id: campanhaId, liberado_por: sessao?.usuarioId }))
          : okLinha(() => supabase.from('campanha_liberacoes').delete().eq('parceiro_id', parceiroId).eq('campanha_id', campanhaId).select('campanha_id')),

      salvarCampanha: (c) =>
        fazer(async () => {
          const linha: Record<string, unknown> = {
            nome: c.nome.trim(),
            premio: c.premio.trim(),
            descricao: c.descricao.trim(),
            tipo_premio: c.tipoPremio,
            valor_premio: c.valorPremio ?? null,
            periodicidade: c.periodicidade,
            renovar: c.periodicidade !== 'avulsa' && c.renovar,
            inicio: soDia(c.inicio),
            fim: soDia(c.fim),
            ganhadores: c.ganhadores,
            min_conversoes: c.minConversoes,
          }
          if (c.arquivo) linha.imagem_path = await enviarArquivo('campanhas', 'premios', c.arquivo)
          const { data, error } = c.id ? await supabase.from('campanhas').update(linha).eq('id', c.id).select('id').single() : await supabase.from('campanhas').insert(linha).select('id').single()
          if (error) throw error.code === 'PGRST116' ? { code: '42501' } : error
          const id = data.id as string
          const antes = dados.campanhas.find((x) => x.id === id)?.niveis ?? []
          const tirar = antes.filter((n) => !c.niveis.includes(n))
          const por = c.niveis.filter((n) => !antes.includes(n))
          // primeiro acrescenta: sem nenhuma linha, a campanha valeria para todos
          if (por.length) {
            const r = await supabase.from('campanha_niveis').insert(por.map((nivel_id) => ({ campanha_id: id, nivel_id })))
            if (r.error) throw r.error
          }
          if (tirar.length) {
            const r = await supabase.from('campanha_niveis').delete().eq('campanha_id', id).in('nivel_id', tirar)
            if (r.error) throw r.error
          }
          return id
        }),
      publicarCampanha: (id) => rpc('publicar_campanha', { p_campanha: id }),
      removerCampanha: (id) => okLinha(() => supabase.from('campanhas').delete().eq('id', id).select('id')),
      async lerRanking(id) {
        const { data, error } = await supabase.rpc('ranking_campanha', { p_campanha: id })
        if (error) throw error
        return ((data ?? []) as { posicao: number; nome: string; conversoes: number; situacao: PosicaoRanking['situacao']; descontadas: number | null; eu: boolean; parceiro_id: string | null }[]).map((r) => ({ ...r, descontadas: r.descontadas ?? undefined, parceiroId: r.parceiro_id ?? undefined }))
      },
      marcarSugestoesLidas: () => ok(() => supabase.from('sugestoes_campanha').update({ lida_em: new Date().toISOString() }).is('lida_em', null)),

      salvarNiveis: (niveis) =>
        fazer(async () => {
          const ids = new Set(niveis.map((n) => n.id))
          const existe = new Set(dados.niveis.map((n) => n.id))
          for (const n of dados.niveis.filter((x) => !ids.has(x.id))) {
            const { error } = await supabase.from('niveis').delete().eq('id', n.id)
            if (error) throw error
          }
          const linha = (n: Nivel) => ({ nome: n.nome.trim(), min_conversoes: n.minFechadas, valor_por_100k: n.valorPor100k, cor: n.cor, ilustracao: n.ilustracao ?? 'medalha', beneficios: n.premios })
          // de cima para baixo quando a exigência sobe, e de baixo para cima quando desce: a exigência é única
          const antes = new Map(dados.niveis.map((n) => [n.id, n.minFechadas]))
          const mudam = niveis.filter((n) => existe.has(n.id))
          const sobem = mudam.filter((n) => n.minFechadas > antes.get(n.id)!).sort((a, b) => b.minFechadas - a.minFechadas)
          const resto = mudam.filter((n) => n.minFechadas <= antes.get(n.id)!).sort((a, b) => a.minFechadas - b.minFechadas)
          for (const n of [...sobem, ...resto]) {
            const { error } = await supabase.from('niveis').update(linha(n)).eq('id', n.id)
            if (error) throw error
          }
          const novos = niveis.filter((n) => !existe.has(n.id))
          if (novos.length) {
            const { error } = await supabase.from('niveis').insert(novos.map(linha))
            if (error) throw error
          }
          return true
        }).then(Boolean),
      salvarPermissoes: (p) =>
        ok(() => supabase.from('permissoes').upsert((Object.keys(p) as (keyof Permissoes)[]).flatMap((funcao) => (Object.keys(p[funcao]) as Tela[]).map((tela) => ({ funcao, tela, acesso: p[funcao][tela] }))))),
      salvarRegras: (r) =>
        fazer(async () => {
          for (const tipo of ['programa', 'campanhas'] as const) {
            if (r[tipo].trim() === dados.regras[tipo].trim()) continue
            const { error } = await supabase.rpc('publicar_documento', { p_tipo: tipo, p_texto: r[tipo] })
            if (error) throw error
          }
          const a = await supabase.from('configuracoes').update({ tolerancia_inadimplencia_dias: r.inadimplencia.toleranciaDias, atualizado_em: new Date().toISOString() }).eq('id', true).select('id')
          if (a.error) throw a.error
          if (!a.data.length) throw { code: '42501' }
          const b = await supabase.from('direitos_inadimplencia').upsert(
            (Object.keys(DIREITO_DO_BANCO) as (keyof typeof DIREITO_DO_BANCO)[]).map((d) => ({ direito: DIREITO_DO_BANCO[d], vale_na_tolerancia: r.inadimplencia.direitos[d].tolerancia, vale_depois: r.inadimplencia.direitos[d].depois })),
          )
          if (b.error) throw b.error
          return true
        }).then(Boolean),
      salvarRecorrencia: (f) => rpc('salvar_recorrencia', { p_faixas: f.map((x) => ({ min_conversoes: x.minConversoes, adicional_pct: x.adicionalPct })) }),
      salvarEtapasPagamento: (e) => rpc('salvar_etapas_pagamento', { p_etapas: e.map((x) => ({ percentual: x.percentual, parcela_gatilho: x.parcelaGatilho })) }),
      salvarUsuario: (u) => fazer(async () => (await servidor(u.id ? 'PATCH' : 'POST', '/api/equipe', u), true)).then(Boolean),
      removerUsuario: (id) => fazer(async () => (await servidor('DELETE', '/api/equipe', { id }), true)).then(Boolean),

      marcarTourVisto: () => rpc('concluir_tour'),
      enviarSugestao: (texto) => rpc('sugerir_campanha', { p_texto: texto }),
      queroSerCliente: () => rpc('quero_ser_cliente'),
      marcarNotificacoesLidas: () => ok(() => supabase.from('notificacoes').update({ lida_em: new Date().toISOString() }).is('lida_em', null)),
    }
  }, [dados, sessao, pronto, convites, recarregar, abrir, limpar, avisar])

  return <Ctx.Provider value={loja}>{children}</Ctx.Provider>
}

export function useLoja() {
  const l = useContext(Ctx)
  if (!l) throw new Error('useLoja fora do LojaProvider')
  return l
}

/** Parceiro logado (se a sessão for de parceiro). */
export function useParceiroAtual() {
  const { dados, sessao } = useLoja()
  return sessao?.papel === 'parceiro' ? dados.parceiros.find((p) => p.id === sessao.parceiroId) : undefined
}

const NINGUEM: Usuario = { id: '', nome: '', email: '', funcao: 'financeiro', ativo: false }

/** Quem está usando o lado do Raul. */
export function useUsuarioAtual(): Usuario {
  const { dados, sessao } = useLoja()
  return dados.usuarios.find((u) => u.id === sessao?.usuarioId) ?? NINGUEM
}

/** Só o admin mexe nas regras do programa (níveis, bonificações, campanhas, equipe). */
export function usePodeEditarPrograma() {
  const { sessao } = useLoja()
  const u = useUsuarioAtual()
  return sessao?.papel === 'raul' && u.funcao === 'admin'
}

/** O que o usuário do lado do Raul pode fazer nesta tela, pela matriz de permissões. */
export function useAcesso(tela: Tela): Acesso {
  const { sessao, dados } = useLoja()
  const u = useUsuarioAtual()
  if (sessao?.papel !== 'raul' || !u.ativo) return 'nenhum'
  return acessoDe(dados.permissoes, u.funcao, tela)
}
