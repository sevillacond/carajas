import React, { useMemo, useState } from 'react';
import { BadgeCheck, Plus, Star, Wrench } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { useAuth } from '../../context/AuthContext';
import { ASSETS } from '../../data/demoData';
import {
  createServiceRequest,
  recommendProvider,
  reviewServiceRequest,
} from '../../services/communityService';
import {
  PROVIDER_CATEGORIES,
  type Provider,
  type ServiceRequest,
} from '../../types/domain';
import { DemoNotice, ImageWithFallback, Modal } from '../common/UI';

export const ProvidersView: React.FC = () => {
  const {
    providers,
    setProviders,
    serviceRequests,
    setServiceRequests,
    requireAuth,
    pushToast,
  } = useApp();
  const { firebaseUser, profile } = useAuth();

  const [categoryFilter, setCategoryFilter] = useState<string>('Todas');
  const [tab, setTab] = useState<'guia' | 'solicitacoes'>('guia');

  const [recommendOpen, setRecommendOpen] = useState(false);
  const [recName, setRecName] = useState('');
  const [recCategory, setRecCategory] = useState<string>(PROVIDER_CATEGORIES[0]);
  const [recSpecialty, setRecSpecialty] = useState('');
  const [recArea, setRecArea] = useState('Núcleo Urbano Carajás');
  const [recPhone, setRecPhone] = useState('');
  const [recPrice, setRecPrice] = useState('');
  const [recConsent, setRecConsent] = useState(false);

  const [quoteProvider, setQuoteProvider] = useState<Provider | null>(null);
  const [quoteCategory, setQuoteCategory] = useState<string>(PROVIDER_CATEGORIES[0]);
  const [quoteDesc, setQuoteDesc] = useState('');
  const [quoteDate, setQuoteDate] = useState('');
  const [quoteBudget, setQuoteBudget] = useState('');
  const [quoteOpen, setQuoteOpen] = useState(false);

  const [reviewReq, setReviewReq] = useState<ServiceRequest | null>(null);
  const [ratingVal, setRatingVal] = useState(5);
  const [reviewComment, setReviewComment] = useState('');

  const [busy, setBusy] = useState(false);

  const filtered = useMemo(
    () =>
      providers.filter((p) =>
        categoryFilter === 'Todas' ? true : p.category === categoryFilter,
      ),
    [providers, categoryFilter],
  );

  const handleRecommend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser) return;
    if (!recConsent) {
      pushToast('Confirme a autorização do profissional antes de publicar (LGPD).', 'error');
      return;
    }
    setBusy(true);
    try {
      const created = await recommendProvider({
        recommendedByUid: firebaseUser.uid,
        recommendedByName: profile?.displayName || firebaseUser.displayName || 'Morador',
        name: recName,
        category: recCategory,
        specialty: recSpecialty,
        serviceArea: recArea,
        authorizedPhone: recPhone,
        priceHint: recPrice,
        consentConfirmed: recConsent,
      });
      setProviders((prev) => [created, ...prev]);
      setRecommendOpen(false);
      setRecName('');
      setRecSpecialty('');
      setRecPhone('');
      setRecPrice('');
      setRecConsent(false);
      pushToast('Indicação registrada. O cadastro aguarda verificação administrativa.', 'success');
    } catch (error) {
      pushToast(error instanceof Error ? error.message : 'Erro ao indicar prestador.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleCreateQuote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser) return;
    setBusy(true);
    try {
      const req = await createServiceRequest({
        userId: firebaseUser.uid,
        userName: profile?.displayName || firebaseUser.displayName || 'Morador',
        providerId: quoteProvider?.id,
        providerName: quoteProvider?.name,
        category: quoteProvider ? quoteProvider.category : quoteCategory,
        description: quoteDesc,
        preferredDate: quoteDate,
        estimatedBudgetBrl: Number(quoteBudget || 0),
      });
      setServiceRequests((prev) => [req, ...prev]);
      setQuoteOpen(false);
      setQuoteProvider(null);
      setQuoteDesc('');
      setQuoteBudget('');
      setTab('solicitacoes');
      pushToast('Solicitação de orçamento enviada com sucesso.', 'success');
    } catch {
      pushToast('Não foi possível registrar sua solicitação.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewReq) return;
    setBusy(true);
    try {
      await reviewServiceRequest(reviewReq.id, ratingVal, reviewComment);
      setServiceRequests((prev) =>
        prev.map((r) =>
          r.id === reviewReq.id
            ? { ...r, status: 'concluida', rating: ratingVal, reviewComment }
            : r,
        ),
      );
      setReviewReq(null);
      setReviewComment('');
      pushToast('Avaliação registrada com sucesso.', 'success');
    } catch {
      pushToast('Não foi possível salvar a avaliação.', 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 flex flex-col justify-between">
          <div>
            <p className="text-xs font-medium text-[#087D65] dark:text-emerald-400">
              15 categorias locais · Avaliações diferenciadas
            </p>
            <h1 className="mt-1 text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
              Guia de prestadores
            </h1>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              Encontre profissionais recomendados ou verificados, solicite orçamentos e indique prestadores de confiança com consentimento expresso para divulgação de dados (LGPD).
            </p>
          </div>
          <div className="mt-5 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => {
                if (!requireAuth()) return;
                setQuoteProvider(null);
                setQuoteOpen(true);
              }}
              className="inline-flex items-center gap-2 min-h-[42px] px-4 rounded-xl bg-[#087D65] text-white text-xs font-semibold hover:bg-[#066552] transition-colors whitespace-nowrap"
            >
              <Wrench className="w-4 h-4" />
              Solicitar orçamento
            </button>
            <button
              type="button"
              onClick={() => {
                if (!requireAuth()) return;
                setRecommendOpen(true);
              }}
              className="inline-flex items-center gap-2 min-h-[42px] px-4 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              Indicar profissional
            </button>
          </div>
        </div>
        <div className="lg:col-span-5 rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 min-h-[200px]">
          <ImageWithFallback
            src={ASSETS.providerElectrician}
            alt="Profissional de manutenção elétrica com ferramentas organizadas"
            className="w-full h-full object-cover"
            label="Prestadores locais"
          />
        </div>
      </div>

      <DemoNotice compact />

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="inline-flex items-center p-1 bg-slate-200/70 dark:bg-slate-800 rounded-xl self-start">
          <button
            type="button"
            onClick={() => setTab('guia')}
            className={`px-4 py-1.5 min-h-[36px] text-xs font-medium rounded-lg transition-colors whitespace-nowrap ${
              tab === 'guia'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            Profissionais ({providers.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('solicitacoes')}
            className={`px-4 py-1.5 min-h-[36px] text-xs font-medium rounded-lg transition-colors whitespace-nowrap ${
              tab === 'solicitacoes'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            Minhas solicitações ({serviceRequests.length})
          </button>
        </div>

        {tab === 'guia' && (
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            aria-label="Filtrar por categoria"
            className="min-h-[42px] px-3.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white"
          >
            <option value="Todas">Todas as 15 categorias</option>
            {PROVIDER_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        )}
      </div>

      {tab === 'guia' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.length === 0 && (
            <div className="md:col-span-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-10 text-center">
              <p className="text-sm text-slate-600 dark:text-slate-300">
                Ainda não há prestadores em "{categoryFilter}". Seja o primeiro a indicar um profissional de confiança.
              </p>
            </div>
          )}
          {filtered.map((p) => (
            <article
              key={p.id}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {p.category} · {p.verified ? 'Verificado' : 'Indicado (em validação)'}
                      {p.isDemo ? ' · Demo' : ''}
                    </p>
                    <h2 className="mt-1 text-base font-bold text-slate-900 dark:text-white inline-flex items-center gap-1.5">
                      {p.name}
                      {p.verified && <BadgeCheck className="w-4 h-4 text-[#087D65] shrink-0" />}
                    </h2>
                  </div>
                  <div className="text-right shrink-0 tabular-nums">
                    <p className="inline-flex items-center gap-1 text-sm font-semibold text-slate-900 dark:text-white">
                      <Star className="w-4 h-4 text-[#D97706] fill-[#D97706]" />
                      {p.ratingAvg > 0 ? p.ratingAvg.toFixed(1) : 'Novo'}
                    </p>
                    <p className="text-[11px] text-slate-500">{p.completedJobs} concluídos</p>
                  </div>
                </div>
                <p className="mt-2 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  {p.specialty}
                </p>
                <div className="mt-3 space-y-1 text-xs text-slate-500 dark:text-slate-400">
                  <p>Área: {p.serviceArea}</p>
                  {p.priceHint && <p>Referência: {p.priceHint}</p>}
                  {p.certifications && <p>Certificações: {p.certifications}</p>}
                  {p.availability && <p>Disponibilidade: {p.availability}</p>}
                  {p.recommendedByName && <p>Indicado por: {p.recommendedByName}</p>}
                </div>
              </div>

              <div className="mt-4 pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3">
                <span className="text-xs text-slate-500 dark:text-slate-400 truncate">
                  {p.authorizedPhone || 'Contato via orçamento'}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    if (!requireAuth()) return;
                    setQuoteProvider(p);
                    setQuoteCategory(p.category);
                    setQuoteOpen(true);
                  }}
                  className="min-h-[40px] px-4 rounded-xl bg-[#087D65] text-white text-xs font-medium hover:bg-[#066552] transition-colors whitespace-nowrap shrink-0"
                >
                  Pedir orçamento
                </button>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className="space-y-3">
          {!firebaseUser && (
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-8 text-center">
              <p className="text-sm text-slate-600 dark:text-slate-300">
                Entre com sua conta para acompanhar suas solicitações de orçamento e avaliações.
              </p>
            </div>
          )}
          {firebaseUser && serviceRequests.length === 0 && (
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-8 text-center">
              <p className="text-sm text-slate-600 dark:text-slate-300">
                Você ainda não enviou nenhuma solicitação de serviço.
              </p>
            </div>
          )}
          {serviceRequests.map((req) => (
            <div
              key={req.id}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {req.category} · Status: {req.status}
                  {req.verifiedExecution ? ' · Execução verificada' : ''}
                </p>
                <p className="mt-1 text-sm font-semibold text-slate-900 dark:text-white">
                  {req.providerName || 'Solicitação aberta para orçamentos'}
                </p>
                <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">{req.description}</p>
                {req.reviewComment && (
                  <p className="mt-2 text-xs text-[#087D65] dark:text-emerald-400">
                    Sua avaliação ({req.rating}/5): "{req.reviewComment}"
                  </p>
                )}
              </div>
              {req.status !== 'concluida' && req.status !== 'cancelada' && (
                <button
                  type="button"
                  onClick={() => setReviewReq(req)}
                  className="min-h-[40px] px-4 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
                >
                  Concluir e avaliar
                </button>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Quote Request Modal */}
      <Modal
        open={quoteOpen}
        onClose={() => setQuoteOpen(false)}
        title={quoteProvider ? `Orçamento — ${quoteProvider.name}` : 'Publicar solicitação de serviço'}
        subtitle="Descreva sua necessidade para receber propostas e agendar atendimento."
      >
        <form onSubmit={(e) => void handleCreateQuote(e)} className="space-y-4">
          {!quoteProvider && (
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Categoria
              </label>
              <select
                value={quoteCategory}
                onChange={(e) => setQuoteCategory(e.target.value)}
                className="w-full min-h-[44px] px-3 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white"
              >
                {PROVIDER_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
          )}
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              Descrição do serviço
            </label>
            <textarea
              required
              minLength={10}
              maxLength={1000}
              rows={3}
              value={quoteDesc}
              onChange={(e) => setQuoteDesc(e.target.value)}
              placeholder="Explique o problema, local e urgência..."
              className="w-full p-3 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Data preferencial
              </label>
              <input
                type="date"
                value={quoteDate}
                onChange={(e) => setQuoteDate(e.target.value)}
                className="w-full min-h-[44px] px-3 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Orçamento estimado (R$)
              </label>
              <input
                type="number"
                min={0}
                value={quoteBudget}
                onChange={(e) => setQuoteBudget(e.target.value)}
                placeholder="Opcional"
                className="w-full min-h-[44px] px-3 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white tabular-nums"
              />
            </div>
          </div>
          <button
            type="submit"
            disabled={busy}
            className="w-full min-h-[48px] rounded-xl bg-[#087D65] text-white text-sm font-semibold hover:bg-[#066552] disabled:opacity-60"
          >
            {busy ? 'Enviando...' : 'Enviar solicitação'}
          </button>
        </form>
      </Modal>

      {/* Recommend Provider Modal */}
      <Modal
        open={recommendOpen}
        onClose={() => setRecommendOpen(false)}
        title="Indicar profissional"
        subtitle="O indicado poderá assumir o cadastro após validação da administração."
      >
        <form onSubmit={(e) => void handleRecommend(e)} className="space-y-4">
          <input
            type="text"
            required
            minLength={2}
            value={recName}
            onChange={(e) => setRecName(e.target.value)}
            placeholder="Nome do profissional ou empresa"
            className="w-full min-h-[44px] px-3 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white"
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <select
              value={recCategory}
              onChange={(e) => setRecCategory(e.target.value)}
              className="w-full min-h-[44px] px-3 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white"
            >
              {PROVIDER_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
            <input
              type="text"
              required
              value={recArea}
              onChange={(e) => setRecArea(e.target.value)}
              placeholder="Área de atendimento"
              className="w-full min-h-[44px] px-3 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white"
            />
          </div>
          <input
            type="text"
            required
            value={recSpecialty}
            onChange={(e) => setRecSpecialty(e.target.value)}
            placeholder="Especialidades e serviços prestados"
            className="w-full min-h-[44px] px-3 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white"
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              type="text"
              value={recPhone}
              onChange={(e) => setRecPhone(e.target.value)}
              placeholder="Telefone autorizado (opcional)"
              className="w-full min-h-[44px] px-3 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white"
            />
            <input
              type="text"
              value={recPrice}
              onChange={(e) => setRecPrice(e.target.value)}
              placeholder="Faixa de preço indicativa"
              className="w-full min-h-[44px] px-3 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white"
            />
          </div>
          <label className="flex items-start gap-2.5 text-xs text-slate-600 dark:text-slate-300 cursor-pointer">
            <input
              type="checkbox"
              checked={recConsent}
              onChange={(e) => setRecConsent(e.target.checked)}
              className="mt-0.5 w-4 h-4 accent-[#087D65]"
            />
            <span>
              Declaro que o profissional autorizou a divulgação dessas informações na plataforma (LGPD — RF-05).
            </span>
          </label>
          <button
            type="submit"
            disabled={busy}
            className="w-full min-h-[48px] rounded-xl bg-[#087D65] text-white text-sm font-semibold hover:bg-[#066552] disabled:opacity-60"
          >
            {busy ? 'Publicando...' : 'Enviar indicação'}
          </button>
        </form>
      </Modal>

      {/* Review Modal */}
      <Modal
        open={Boolean(reviewReq)}
        onClose={() => setReviewReq(null)}
        title="Concluir e avaliar serviço"
      >
        <form onSubmit={(e) => void handleReviewSubmit(e)} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              Nota (1 a 5)
            </label>
            <input
              type="range"
              min={1}
              max={5}
              value={ratingVal}
              onChange={(e) => setRatingVal(Number(e.target.value))}
              className="w-full accent-[#087D65]"
            />
            <p className="text-center font-mono text-lg font-bold text-slate-900 dark:text-white tabular-nums">
              {ratingVal} / 5
            </p>
          </div>
          <textarea
            rows={3}
            maxLength={500}
            value={reviewComment}
            onChange={(e) => setReviewComment(e.target.value)}
            placeholder="Conte como foi o atendimento..."
            className="w-full p-3 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white"
          />
          <button
            type="submit"
            disabled={busy}
            className="w-full min-h-[48px] rounded-xl bg-[#087D65] text-white text-sm font-semibold hover:bg-[#066552] disabled:opacity-60"
          >
            Registrar avaliação
          </button>
        </form>
      </Modal>
    </div>
  );
};
