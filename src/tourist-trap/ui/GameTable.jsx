/* ============================================================================
   TOURIST TRAP — GAME TABLE
   Composes the in-game screen: top bar, 2D board with the card reveal, the
   turn panel, the viewer's wallet, portfolio / travelers / trip log tabs, and
   every modal (Payment Drawer, Exchange Desk, Passport, tile inspector).
   Holds UI state only; all game state flows through the reducer.
   ============================================================================ */

import { useCallback, useMemo, useRef, useState } from 'react';
import { LEGAL_FIXER_FEE } from '../config/rules.js';
import { canDeclareBankruptcy } from '../engine/debt.js';
import Board2D from './board/Board2D.jsx';
import CardReveal from './cards/CardReveal.jsx';
import MicroLabel from './common/MicroLabel.jsx';
import Modal from './common/Modal.jsx';
import EventFeed from './hud/EventFeed.jsx';
import FinancialHUD from './hud/FinancialHUD.jsx';
import GameOverPanel from './hud/GameOverPanel.jsx';
import PlayerRoster from './hud/PlayerRoster.jsx';
import TopBar from './hud/TopBar.jsx';
import TurnPanel from './hud/TurnPanel.jsx';
import PassportModal from './passport/PassportModal.jsx';
import PortfolioPanel from './property/PortfolioPanel.jsx';
import TileInspector from './property/TileInspector.jsx';
import ExchangeDesk from './wallet/ExchangeDesk.jsx';
import PaymentDrawer from './wallet/PaymentDrawer.jsx';

const PAYMENT_TITLES = {
  purchase: 'Complete your purchase',
  rent: 'Rent is due',
  fine: 'Fine',
  fee: 'Fee due',
  scam: 'You’ve been scammed',
  repair: 'Repair bill',
  card: 'Card payment',
};

const TABS = [
  { id: 'portfolio', label: 'Portfolio' },
  { id: 'travelers', label: 'Travelers' },
  { id: 'log', label: 'Trip log' },
];

function recipientLabel(game, to) {
  if (to.kind === 'player') return game.players.find((p) => p.id === to.id)?.name ?? 'another traveler';
  return to.kind === 'pool' ? 'the Lounge pool' : 'the bank';
}

/** The human who must act right now (front decision owner, or the current human on their turn). */
function actingHuman(game) {
  if (game.status !== 'playing') return null;
  const front = game.pending[0];
  if (front) {
    const owner = game.players.find((p) => p.id === front.playerId);
    return owner && !owner.isBot ? owner : null;
  }
  const cur = game.players[game.turn.current];
  return !cur.isBot && !cur.bankrupt && (game.turn.phase === 'preRoll' || game.turn.phase === 'postRoll') ? cur : null;
}

function Panel({ children, className = '' }) {
  return <section className={`rounded-2xl border border-[#2A303B] bg-[#181C22] p-3 ${className}`}>{children}</section>;
}

export default function GameTable({ game, prefs, dispatch, onSetPref, onExit }) {
  const [selectedTile, setSelectedTile] = useState(null);
  const [dismissedPayment, setDismissedPayment] = useState(null);
  const [anytime, setAnytime] = useState(null); // { key, title, amount, reason, build(bills) }
  const [exchangeOpen, setExchangeOpen] = useState(false);
  const [passportFor, setPassportFor] = useState(null);
  const [viewerPick, setViewerPick] = useState(null);
  const [tab, setTab] = useState('portfolio');
  const [cardSeen, setCardSeen] = useState(0);
  const [lastHumanActor, setLastHumanActor] = useState(null);
  const [overDismissed, setOverDismissed] = useState(false);
  const tabsRef = useRef(null);

  const humans = useMemo(() => game.players.filter((p) => !p.isBot && !p.bankrupt), [game.players]);
  const anyHuman = game.players.some((p) => !p.isBot);
  const acting = actingHuman(game);
  const viewer = acting ?? humans.find((h) => h.id === viewerPick) ?? humans[0] ?? null;
  const viewerId = viewer?.id ?? null;
  const multiHuman = humans.length > 1;
  const canAct = Boolean(viewer) && game.status === 'playing';

  // Human actions go through here so pass-and-play can tell when the device changes hands.
  const act = useCallback(
    (action) => {
      if (action.by) setLastHumanActor(action.by);
      dispatch(action);
    },
    [dispatch],
  );
  const handoffTo = multiHuman && acting && lastHumanActor && lastHumanActor !== acting.id ? acting.name : null;

  /* ---------------------------------------------------- payment drawer */
  const front = game.pending[0] || null;
  const frontOwner = front ? game.players.find((p) => p.id === front.playerId) : null;
  const humanPayment = front && front.type === 'payment' && !front.free && frontOwner && !frontOwner.isBot ? front : null;
  const drawerOpen = Boolean(humanPayment) && dismissedPayment !== humanPayment.id && !anytime;

  const openPortfolio = () => {
    if (humanPayment) setDismissedPayment(humanPayment.id);
    setTab('portfolio');
    requestAnimationFrame(() => tabsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
  };

  const openAnytime = (spec) => setAnytime({ key: `${spec.title}-${Date.now()}`, ...spec });
  const onUpgrade = (setId, cost) => {
    const set = game.board.sets.find((s) => s.id === setId);
    openAnytime({
      title: 'Upgrade VIP tier',
      amount: cost,
      reason: `Next VIP Ticket Tier for the ${set?.name ?? 'route'}`,
      build: (bills) => ({ type: 'UPGRADE_SET', by: viewerId, setId, bills }),
    });
  };
  const onUnmortgage = (tileIndex, cost) =>
    openAnytime({
      title: 'Lift mortgage',
      amount: cost,
      reason: `Buy back ${game.board.tiles[tileIndex].name} from the bank`,
      build: (bills) => ({ type: 'UNMORTGAGE', by: viewerId, tileIndex, bills }),
    });
  const onLegalFixer = () => {
    setPassportFor(null);
    openAnytime({
      title: 'Hire the Legal Fixer',
      amount: LEGAL_FIXER_FEE,
      reason: 'Scrub one Red Flag from your passport',
      build: (bills) => ({ type: 'LEGAL_FIXER', by: viewerId, bills }),
    });
  };

  /* ---------------------------------------------------------- card */
  const lastCard = game.lastCard && game.lastCard.seq > cardSeen ? game.lastCard : null;
  const lastCardSeq = game.lastCard?.seq ?? 0;
  const dismissCard = useCallback(() => setCardSeen(lastCardSeq), [lastCardSeq]);
  const cardPlayer = lastCard ? game.players.find((p) => p.id === lastCard.playerId) : null;

  const passportPlayer = passportFor ? game.players.find((p) => p.id === passportFor) : null;
  const over = game.status === 'over';

  return (
    <div className="tt-root flex min-h-screen flex-col bg-[#0B0D11] text-[#F1F5F9] lg:h-screen lg:overflow-hidden">
      <TopBar game={game} prefs={prefs} onSetPref={onSetPref} onExit={onExit} onEndTrip={() => dispatch({ type: 'END_TRIP' })} />

      <div className="flex flex-1 flex-col lg:min-h-0 lg:flex-row">
        <main className="relative aspect-square max-h-[78vh] w-full shrink-0 overflow-hidden lg:aspect-auto lg:max-h-none lg:min-h-0 lg:flex-1">
          <Board2D game={game} selectedTile={selectedTile} onSelectTile={setSelectedTile} />
          <CardReveal lastCard={lastCard} playerName={cardPlayer?.name ?? ''} onDismiss={dismissCard} />
        </main>

        <aside className="tt-scroll flex flex-col gap-3 border-t border-[#2A303B] bg-[#0F1217] p-3 lg:w-[400px] lg:shrink-0 lg:overflow-y-auto lg:border-l lg:border-t-0 xl:w-[440px]">
          <Panel>
            {over ? (
              <GameOverPanel game={game} onNewTrip={onExit} />
            ) : (
              <TurnPanel game={game} dispatch={act} onOpenDrawer={() => setDismissedPayment(null)} onInspect={setSelectedTile} handoffTo={handoffTo} />
            )}
          </Panel>

          <Panel>
            {viewer || !anyHuman ? (
              <FinancialHUD
                game={game}
                playerId={viewerId}
                humans={humans}
                onSwitchViewer={setViewerPick}
                onOpenExchange={() => setExchangeOpen(true)}
                onOpenPassport={() => setPassportFor(viewerId)}
                locked={Boolean(acting) && multiHuman}
              />
            ) : (
              <p className="text-sm text-[#94A3B8]">You’re out of this trip. The bots play on: watch who takes the Grand Tour, or end the trip from the top bar.</p>
            )}
          </Panel>

          <Panel className="scroll-mt-3">
            <div ref={tabsRef} className="mb-3 flex gap-1 rounded-xl border border-[#2A303B] bg-[#0F1217] p-1" role="tablist" aria-label="Table panels">
              {TABS.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  role="tab"
                  aria-selected={tab === t.id}
                  onClick={() => setTab(t.id)}
                  className={`flex-1 rounded-lg px-2 py-1.5 text-xs font-medium transition-colors ${tab === t.id ? 'bg-[#1E2229] text-[#5EEAD4]' : 'text-[#94A3B8] hover:text-white'}`}
                >
                  {t.label}
                </button>
              ))}
            </div>
            {tab === 'portfolio' &&
              (viewer ? (
                <PortfolioPanel
                  game={game}
                  playerId={viewerId}
                  canAct={canAct}
                  onUpgrade={onUpgrade}
                  onSellUpgrade={(setId) => act({ type: 'SELL_UPGRADE', by: viewerId, setId })}
                  onMortgage={(tileIndex) => act({ type: 'MORTGAGE', by: viewerId, tileIndex })}
                  onUnmortgage={onUnmortgage}
                  onInspect={setSelectedTile}
                />
              ) : (
                <p className="text-sm text-[#64748B]">No human traveler to manage. Tap a tile on the board to inspect it.</p>
              ))}
            {tab === 'travelers' && <PlayerRoster game={game} viewerId={viewerId} onOpenPassport={setPassportFor} />}
            {tab === 'log' && <EventFeed game={game} limit={60} />}
          </Panel>

          <p className="px-1 pb-1 text-center font-mono text-[10px] uppercase tracking-[0.18em] text-[#3B4352]">Tourist Trap · by Joël Santo</p>
        </aside>
      </div>

      {/* ------------------------------------------------------- modals */}
      {humanPayment && (
        <PaymentDrawer
          open={drawerOpen}
          decisionKey={humanPayment.id}
          onClose={() => setDismissedPayment(humanPayment.id)}
          title={PAYMENT_TITLES[humanPayment.category] || 'Payment due'}
          amount={humanPayment.amount}
          reason={humanPayment.reason}
          recipientLabel={recipientLabel(game, humanPayment.to)}
          payerName={frontOwner.name}
          wallet={frontOwner.wallet}
          exactMatchEnabled={game.settings.exactMatch}
          optional={humanPayment.optional}
          onPay={(bills) => act({ type: 'PAY', by: frontOwner.id, decisionId: humanPayment.id, bills })}
          onCancel={() => act({ type: 'CANCEL_PAYMENT', by: frontOwner.id, decisionId: humanPayment.id })}
          canBankrupt={canDeclareBankruptcy(game, frontOwner.id, humanPayment)}
          onBankrupt={() => act({ type: 'DECLARE_BANKRUPTCY', by: frontOwner.id, decisionId: humanPayment.id })}
          onOpenPortfolio={openPortfolio}
        />
      )}

      {anytime && viewer && (
        <PaymentDrawer
          open
          decisionKey={anytime.key}
          onClose={() => setAnytime(null)}
          title={anytime.title}
          amount={anytime.amount}
          reason={anytime.reason}
          recipientLabel="the bank"
          payerName={viewer.name}
          wallet={viewer.wallet}
          exactMatchEnabled={game.settings.exactMatch}
          optional
          onPay={(bills) => {
            act(anytime.build(bills));
            setAnytime(null);
          }}
          onCancel={() => setAnytime(null)}
          canBankrupt={false}
        />
      )}

      {viewer && (
        <ExchangeDesk
          open={exchangeOpen}
          onClose={() => setExchangeOpen(false)}
          wallet={viewer.wallet}
          playerName={viewer.name}
          onExchange={(give, receive) => act({ type: 'EXCHANGE', by: viewerId, give, receive })}
        />
      )}

      {passportPlayer && (
        <PassportModal
          open
          onClose={() => setPassportFor(null)}
          game={game}
          playerId={passportPlayer.id}
          canAct={canAct && passportPlayer.id === viewerId}
          onLegalFixer={onLegalFixer}
          onImmunityScrub={() => act({ type: 'IMMUNITY_SCRUB', by: viewerId })}
        />
      )}

      <TileInspector open={selectedTile !== null} onClose={() => setSelectedTile(null)} game={game} index={selectedTile} />

      <Modal open={over && !overDismissed} onClose={() => setOverDismissed(true)} kicker="End of trip" title="Final standings" width="max-w-md">
        <GameOverPanel game={game} onNewTrip={onExit} />
        <p className="mt-3 text-center text-xs text-[#64748B]">
          <MicroLabel tone="dim">Close to look back over the board</MicroLabel>
        </p>
      </Modal>
    </div>
  );
}
