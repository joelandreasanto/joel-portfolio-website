/* ============================================================================
   TOURIST TRAP — GAME TABLE
   Composes the in-game screen: top bar, the board (3D World Table or 2D
   Tactical Board, switchable live) with its toolbar (Ownership Map, view),
   the card reveal, the seasonal event banner and income toasts; the turn
   panel (incl. live auctions), the viewer's wallet, the Portfolio / Trades /
   Travelers / Chat / Ledger tabs in a right panel that folds into a slim
   rail on desktop; and every modal (Payment Drawer, Exchange Desk, Passport,
   tile inspector, Trade & Offer Table, Trip Receipt). Holds UI state only;
   all game state flows through the reducer.
   In an online room (`online` prop) this browser controls only its own
   seat: everyone else, human or bot, is shown as waiting, with presence.
   The table's sound (Foley and biome soundscapes) runs from here too.

   Patch 4A: the turn's feel and transparency. A roll is walked by hand
   (Space / → / Enter or a click on the path; Auto-Move walks it for you),
   the board dock carries Roll / Step / End Turn, the dice tumble over the
   board, every action gets a 2-second callout, the story overlay shows the
   deck to draw from, the face-up card and the taxi / exchange fare before
   any bill, the Current Tile card follows the active traveler, and the
   gear opens Live Settings mid-game.
   ============================================================================ */

import { Suspense, lazy, useCallback, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { useGameAudio } from '../audio/useGameAudio.js';
import { LEGAL_FIXER_FEE } from '../config/rules.js';
import { canDeclareBankruptcy } from '../engine/debt.js';
import { motionPath } from '../engine/movement.js';
import { cashOfPlayer, departureBonus } from '../engine/selectors.js';
import { incomingOffers } from '../engine/trading.js';
import { useAnimatedPositions } from '../hooks/useAnimatedPositions.js';
import { useStepKeys } from '../hooks/useStepKeys.js';
import { useTurnAlert } from '../hooks/useTurnAlert.js';
import Board2D from './board/Board2D.jsx';
import BoardToolbar from './board/BoardToolbar.jsx';
import OwnershipLegend from './board/OwnershipLegend.jsx';
import ChatPanel from './chat/ChatPanel.jsx';
import ActionCallout from './hud/ActionCallout.jsx';
import CurrentTileCard from './hud/CurrentTileCard.jsx';
import DiceRollOverlay from './hud/DiceRollOverlay.jsx';
import FinancialHUD from './hud/FinancialHUD.jsx';
import GameOverPanel from './hud/GameOverPanel.jsx';
import IncomeToasts from './hud/IncomeToasts.jsx';
import PlayerRoster from './hud/PlayerRoster.jsx';
import SeasonalBanner from './hud/SeasonalBanner.jsx';
import SidebarRail from './hud/SidebarRail.jsx';
import TopBar from './hud/TopBar.jsx';
import TurnDock from './hud/TurnDock.jsx';
import TurnPanel from './hud/TurnPanel.jsx';
import LedgerPanel from './ledger/LedgerPanel.jsx';
import PassportModal from './passport/PassportModal.jsx';
import PortfolioPanel from './property/PortfolioPanel.jsx';
import TileInspector from './property/TileInspector.jsx';
import TripReceipt from './receipt/TripReceipt.jsx';
import LiveSettings from './settings/LiveSettings.jsx';
import StoryOverlay from './story/StoryOverlay.jsx';
import TradeInbox from './trade/TradeInbox.jsx';
import TradeTable from './trade/TradeTable.jsx';
import ExchangeDesk from './wallet/ExchangeDesk.jsx';
import PaymentDrawer from './wallet/PaymentDrawer.jsx';
import WorldBoundary from './world/WorldBoundary.jsx';

// The 3D table (and Three.js with it) is its own chunk, fetched the first time it is shown.
const Board3D = lazy(() => import('./world/Board3D.jsx'));

const PAYMENT_TITLES = {
  purchase: 'Complete your purchase',
  fine: 'Fine',
  fee: 'Fee due',
  scam: 'You’ve been scammed',
  repair: 'Repair bill',
  card: 'Card payment',
};
/** Visitor fees ("rent" in code) are named after what the visitor pays for. */
const VISITOR_FEE_TITLES = { attraction: 'Ticket fee due', airport: 'Hub fee due', utility: 'Utility fee due' };

function paymentTitle(game, d) {
  if (d.category === 'rent') return VISITOR_FEE_TITLES[game.board.tiles[d.tileIndex]?.kind] || 'Visitor fee due';
  return PAYMENT_TITLES[d.category] || 'Payment due';
}

const TABS = [
  { id: 'portfolio', label: 'Portfolio' },
  { id: 'trades', label: 'Trades' },
  { id: 'travelers', label: 'Travelers' },
  { id: 'chat', label: 'Chat' },
  { id: 'ledger', label: 'Ledger' },
];

function recipientLabel(game, to) {
  if (to.kind === 'player') return game.players.find((p) => p.id === to.id)?.name ?? 'another traveler';
  return to.kind === 'pool' ? 'the Lounge pool' : 'the bank';
}

/**
 * The traveler on this device who must act right now (front decision owner,
 * or the current traveler on their turn). A live auction belongs to
 * everyone, so nobody is singled out while it runs.
 */
function actingHuman(game, isMine) {
  if (game.status !== 'playing') return null;
  const front = game.pending[0];
  if (front && front.type === 'auction') return null;
  if (front) {
    const owner = game.players.find((p) => p.id === front.playerId);
    return owner && isMine(owner) ? owner : null;
  }
  const cur = game.players[game.turn.current];
  const phase = game.turn.phase;
  return isMine(cur) && !cur.bankrupt && (phase === 'preRoll' || phase === 'moving' || phase === 'postRoll') ? cur : null;
}

/** Phones and small screens open on the 2D board; desktops on the 3D table. */
function defaultBoardView() {
  if (typeof window === 'undefined') return '2d';
  const coarse = window.matchMedia?.('(pointer: coarse)').matches;
  return coarse || window.innerWidth < 768 ? '2d' : '3d';
}

const defaultShadows = () => typeof window === 'undefined' || !window.matchMedia?.('(pointer: coarse)').matches;

/** Desktop layout (Tailwind `lg`): the side panel sits beside the board and can fold into a rail. */
const WIDE_QUERY = '(min-width: 1024px)';
const subscribeWide = (onChange) => {
  const mq = window.matchMedia?.(WIDE_QUERY);
  mq?.addEventListener('change', onChange);
  return () => mq?.removeEventListener('change', onChange);
};
const isWideNow = () => Boolean(window.matchMedia?.(WIDE_QUERY).matches);
const useWideLayout = () => useSyncExternalStore(subscribeWide, isWideNow, () => false);

const lastSeqOf = (list) => (list.length ? list[list.length - 1].seq : 0);

function Panel({ children, className = '' }) {
  return <section className={`rounded-2xl border border-[#2A303B] bg-[#181C22] p-3 ${className}`}>{children}</section>;
}

/**
 * @param {object} props
 * @param {object|null} [props.online] online room: { localId, seatStatus, code, connected, isOwner, botSpeed, onSetBotSpeed }
 */
export default function GameTable({ game, prefs, dispatch, onSetPref, onExit, online = null }) {
  const [selectedTile, setSelectedTile] = useState(null);
  const [dismissedPayment, setDismissedPayment] = useState(null);
  const [anytime, setAnytime] = useState(null); // { key, title, amount, reason, build(bills) }
  const [exchangeOpen, setExchangeOpen] = useState(false);
  const [passportFor, setPassportFor] = useState(null);
  const [viewerPick, setViewerPick] = useState(null);
  const [tab, setTab] = useState('portfolio');
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [lastHumanActor, setLastHumanActor] = useState(null);
  const [overDismissed, setOverDismissed] = useState(false);
  const [receiptOpen, setReceiptOpen] = useState(false);
  const [tradeTable, setTradeTable] = useState(null); // { key, partnerId, counter }
  const [worldOff, setWorldOff] = useState(null); // why the 3D table can't run here
  const [worldLoaded, setWorldLoaded] = useState(false);
  const [chatReadSeq, setChatReadSeq] = useState(() => lastSeqOf(game.chat));
  const tabsRef = useRef(null);
  const wide = useWideLayout();

  const isOnline = Boolean(online);
  const localId = online ? online.localId : null;
  // Seats this device plays: every human seat locally, only its own seat online.
  const isMine = useCallback((p) => (isOnline ? p.id === localId : !p.isBot), [isOnline, localId]);
  const humans = useMemo(() => game.players.filter((p) => isMine(p) && !p.bankrupt), [game.players, isMine]);
  const anyHuman = game.players.some(isMine);
  const acting = actingHuman(game, isMine);
  const viewer = acting ?? humans.find((h) => h.id === viewerPick) ?? humans[0] ?? null;
  const viewerId = viewer?.id ?? null;
  const multiHuman = humans.length > 1;
  const canAct = Boolean(viewer) && game.status === 'playing';

  // Human actions go through here so pass-and-play can tell when the device changes hands.
  // Patch 4A: a roll carries this device's Auto-Move choice (off: the traveler walks it by hand).
  const autoMove = Boolean(prefs.autoMove);
  const act = useCallback(
    (action) => {
      if (action.by) setLastHumanActor(action.by);
      dispatch(action.type === 'ROLL' && action.autoMove === undefined ? { ...action, autoMove } : action);
    },
    [dispatch, autoMove],
  );
  const handoffTo = multiHuman && acting && lastHumanActor && lastHumanActor !== acting.id ? acting.name : null;

  /* ------------------------------------------------------------ board */
  const display = useAnimatedPositions(game);
  // Patch 4A: the hand-walked roll. Its path and destination glow on both boards; a click walks there.
  const moving = game.turn.phase === 'moving' && game.status === 'playing';
  const walker = moving ? game.players[game.turn.current] : null;
  const myWalk = Boolean(walker) && isMine(walker) && !game.pending.length;
  const pathAhead = useMemo(() => (moving ? motionPath(game) : []), [moving, game]);
  const walk = useCallback((step) => walker && act({ type: 'STEP', by: walker.id, ...step }), [walker, act]);
  // Auto-Move switched on halfway through a walk finishes it.
  const setAutoMove = (on) => {
    onSetPref('autoMove', on);
    if (on && myWalk) walk({ all: true });
  };
  const setLivePref = (key, value) => (key === 'autoMove' ? setAutoMove(value) : onSetPref(key, value));
  const onBoardTile = useCallback(
    (index) => {
      if (myWalk && pathAhead.includes(index)) walk({ to: index });
      else setSelectedTile(index);
    },
    [myWalk, pathAhead, walk],
  );
  // The deck to draw from pulses on both boards; a click on it draws.
  const drawDecision = game.pending[0]?.type === 'drawCard' ? game.pending[0] : null;
  const drawOwner = drawDecision ? game.players.find((p) => p.id === drawDecision.playerId) : null;
  const drawDeck = drawDecision?.deck ?? null;
  const onDeckClick = useCallback(
    (deck) => {
      if (drawDecision && drawOwner && isMine(drawOwner) && deck === drawDecision.deck) {
        act({ type: 'DECIDE', by: drawOwner.id, decisionId: drawDecision.id, choice: 'draw' });
      }
    },
    [drawDecision, drawOwner, isMine, act],
  );
  const boardView = worldOff ? '2d' : (prefs.boardView ?? defaultBoardView());
  // Once built, the 3D table stays mounted (paused) so switching back is instant.
  if (boardView === '3d' && !worldLoaded) setWorldLoaded(true);
  // Patch 2: three camera modes; prefs saved as 'street' (Phase 4) open in 3rd person. Patch 6 adds Globe.
  const cameraMode = ['first', 'third', 'globe'].includes(prefs.camera3d) ? prefs.camera3d : prefs.camera3d === 'street' ? 'third' : 'overview';
  // Patch 6: the 2D board's cameras (Flat / Globe).
  const camera2d = prefs.camera2d === 'globe' ? 'globe' : 'flat';
  const globeView = boardView === '3d' ? cameraMode === 'globe' : camera2d === 'globe';
  // In a Globe view the arrow keys steer the camera, so a hand-walked roll steps with Space only.
  useStepKeys(myWalk && !settingsOpen, () => walk({}), () => walk({ all: true }), { arrows: !globeView });
  // Patch 6: picking the board view already showing (2D or 3D) resets its camera.
  const [viewReset, setViewReset] = useState({ '2d': 0, '3d': 0 });
  const onChangeView = (id) => {
    if (id === boardView) setViewReset((r) => ({ ...r, [id]: r[id] + 1 }));
    else onSetPref('boardView', id);
  };
  const shadows = prefs.shadows ? prefs.shadows === 'high' : defaultShadows();
  const ownershipMap = Boolean(prefs.ownershipMap);
  const collapsed = Boolean(prefs.sidebarCollapsed) && wide;
  const current = game.players[game.turn.current];
  const followId = viewerId ?? (current && !current.bankrupt ? current.id : null);
  const gateBonus = departureBonus(game);
  useGameAudio({ game, display, followId, isMine, prefs });
  useTurnAlert(Boolean(acting), acting && multiHuman ? `${acting.name}’s turn` : 'Your turn');
  const viewOptions = [
    { id: '2d', label: '2D', title: 'Tactical Board: crisp and quick, ideal for phones and trading' },
    { id: '3d', label: '3D', title: worldOff ?? 'World Table: monuments, day and night, 3rd- and 1st-person views', disabled: Boolean(worldOff) },
  ];

  /* ---------------------------------------------------- payment drawer */
  const front = game.pending[0] || null;
  const frontOwner = front ? game.players.find((p) => p.id === front.playerId) : null;
  const humanPayment = front && front.type === 'payment' && !front.free && frontOwner && isMine(frontOwner) ? front : null;
  const drawerOpen = Boolean(humanPayment) && dismissedPayment !== humanPayment.id && !anytime;

  const expandSidebar = () => onSetPref('sidebarCollapsed', false);
  const showTab = (id) => {
    setTab(id);
    if (collapsed) expandSidebar();
    requestAnimationFrame(() => tabsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
  };
  const openPortfolio = () => {
    if (humanPayment) setDismissedPayment(humanPayment.id);
    showTab('portfolio');
  };

  /* ------------------------------------------------------------ trading */
  const openTradeTable = (partnerId = null, counter = null) => setTradeTable({ key: `trade-${Date.now()}`, partnerId, counter });
  const offersWaiting = viewerId ? incomingOffers(game, viewerId).length : 0;

  /* ----------------------------------------------------------- chat */
  // The Chat tab only holds what travelers say; it badges messages from others until read.
  const lastChatSeq = lastSeqOf(game.chat);
  if (tab === 'chat' && !collapsed && chatReadSeq < lastChatSeq) setChatReadSeq(lastChatSeq);
  const chatUnread = game.chat.filter((m) => {
    if (m.seq <= chatReadSeq || (prefs.muteBots && m.bot)) return false;
    const author = game.players.find((p) => p.id === m.playerId);
    return !author || !isMine(author);
  }).length;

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

  const localSeats = game.players.filter(isMine).length;

  /* -------------------------------------------- collapsed sidebar rail */
  const railPrimary = (() => {
    if (game.status !== 'playing' || !anyHuman) return null;
    if (front) {
      if (front.type === 'auction') return { label: 'Bid', icon: '🔨', tone: 'warn', title: 'Live auction: open the panel to bid', onClick: expandSidebar };
      if (!frontOwner || !isMine(frontOwner)) return null;
      if (humanPayment) return { label: 'Pay', icon: '💸', tone: 'warn', title: 'Payment due: open the Payment Drawer', onClick: () => setDismissedPayment(null) };
      return { label: 'Decide', icon: '❗', tone: 'warn', title: 'A decision is waiting: open the panel', onClick: expandSidebar };
    }
    if (!isMine(current) || current.bankrupt) return null;
    if (game.turn.phase === 'preRoll') {
      if (current.inJail) return { label: 'Jail', icon: '⛓', tone: 'warn', title: 'In Foreign Jail: open the panel to roll, pay bail or use immunity', onClick: expandSidebar };
      return { label: 'Roll', icon: '🎲', tone: 'primary', title: 'Roll the dice', onClick: () => act({ type: 'ROLL', by: current.id }) };
    }
    if (game.turn.phase === 'moving') return { label: 'Step', icon: '▶', tone: 'primary', title: 'Walk one tile (Space)', onClick: () => act({ type: 'STEP', by: current.id }) };
    if (game.turn.phase === 'postRoll') return { label: 'End', icon: '⏭', tone: 'primary', title: 'End your turn', onClick: () => act({ type: 'END_TURN', by: current.id }) };
    return null;
  })();
  const dockPlayer = acting && acting.id === current.id && !game.pending.length ? acting : null;
  const activeId = current && !current.bankrupt ? current.id : null;
  const activeIndex = activeId ? (display[activeId]?.index ?? current.position) : null;
  const botSpeed = online ? online.botSpeed : prefs.botSpeed;
  const setBotSpeed = online ? (online.isOwner ? online.onSetBotSpeed : null) : (speed) => onSetPref('botSpeed', speed);

  const passportPlayer = passportFor ? game.players.find((p) => p.id === passportFor) : null;
  const over = game.status === 'over';

  return (
    <div className="tt-root flex min-h-screen flex-col bg-[#0B0D11] text-[#F1F5F9] lg:h-screen lg:overflow-hidden">
      <TopBar game={game} prefs={prefs} onSetPref={onSetPref} onExit={onExit} onEndTrip={() => dispatch({ type: 'END_TRIP' })} onOpenSettings={() => setSettingsOpen(true)} online={online} />

      <div className="flex flex-1 flex-col lg:min-h-0 lg:flex-row">
        <main className="relative aspect-square max-h-[78vh] w-full shrink-0 overflow-hidden lg:aspect-auto lg:max-h-none lg:min-h-0 lg:flex-1">
          <div className={boardView === '2d' ? 'h-full w-full' : 'hidden'}>
            <Board2D
              game={game}
              display={display}
              selectedTile={selectedTile}
              onSelectTile={onBoardTile}
              ownershipMap={ownershipMap}
              path={pathAhead}
              drawDeck={drawDeck}
              onDeckClick={onDeckClick}
              cameraMode={camera2d}
              onSetCamera={(mode) => onSetPref('camera2d', mode)}
              active={boardView === '2d'}
              resetSignal={viewReset['2d']}
            />
          </div>
          {worldLoaded && !worldOff && (
            <div className={boardView === '3d' ? 'absolute inset-0' : 'hidden'}>
              <WorldBoundary onError={setWorldOff}>
                <Suspense fallback={<p className="absolute inset-0 flex items-center justify-center text-sm text-[#94A3B8]">Building the 3D world…</p>}>
                  <Board3D
                    game={game}
                    display={display}
                    viewerId={viewerId}
                    followId={followId}
                    selectedTile={selectedTile}
                    onSelectTile={onBoardTile}
                    gateBonus={gateBonus}
                    path={pathAhead}
                    drawDeck={drawDeck}
                    onDeckClick={onDeckClick}
                    holoLabels={prefs.holoLabels !== false}
                    active={boardView === '3d'}
                    cameraMode={cameraMode}
                    resetSignal={viewReset['3d']}
                    shadows={shadows}
                    onSetCamera={(mode) => onSetPref('camera3d', mode)}
                    onSetShadows={(on) => onSetPref('shadows', on ? 'high' : 'off')}
                    onEmote={canAct ? (emoji) => act({ type: 'CHAT', by: viewerId, text: emoji }) : null}
                    onUnavailable={setWorldOff}
                    ownershipMap={ownershipMap}
                  />
                </Suspense>
              </WorldBoundary>
            </div>
          )}
          <div className="pointer-events-none absolute right-2 top-2 z-20 flex flex-col items-end gap-2">
            <div className="pointer-events-auto">
              <BoardToolbar
                ownershipMap={ownershipMap}
                onToggleOwnership={(on) => onSetPref('ownershipMap', on)}
                viewOptions={viewOptions}
                boardView={boardView}
                onChangeView={onChangeView}
              />
            </div>
            {ownershipMap && <OwnershipLegend game={game} viewerId={viewerId} open={Boolean(prefs.ownershipLegendOpen)} onToggle={(open) => onSetPref('ownershipLegendOpen', open)} />}
          </div>
          <SeasonalBanner game={game} />
          <ActionCallout game={game} />
          {game.status === 'playing' && (
            <CurrentTileCard
              game={game}
              playerId={activeId}
              index={activeIndex}
              onInspect={setSelectedTile}
              className={boardView === '3d' ? 'left-2 top-[7.25rem]' : 'left-2 top-11 sm:top-[4.25rem]'}
            />
          )}
          <IncomeToasts game={game} isMine={isMine} namedOwner={localSeats > 1} />
          <DiceRollOverlay roll={game.lastRoll} flightDie={game.settings.flightDie} players={game.players} />
          <TurnDock game={game} player={dockPlayer} dispatch={act} />
          <StoryOverlay game={game} isMine={isMine} dispatch={act} />
        </main>

        <aside
          className={`tt-scroll tt-sidebar flex flex-col gap-3 border-t border-[#2A303B] bg-[#0F1217] p-3 lg:shrink-0 lg:overflow-y-auto lg:border-l lg:border-t-0 ${
            collapsed ? 'lg:w-[76px] lg:overflow-x-hidden lg:px-2.5' : 'lg:w-[400px] xl:w-[440px]'
          }`}
        >
          {collapsed && (
            <div className="hidden lg:block">
              <SidebarRail
                onExpand={expandSidebar}
                primary={railPrimary}
                cash={viewer ? cashOfPlayer(viewer) : null}
                cashOwner={viewer?.id ?? null}
                chatUnread={chatUnread}
                offersWaiting={offersWaiting}
              />
            </div>
          )}
          <div className={`flex flex-col gap-3 ${collapsed ? 'lg:hidden' : ''}`}>
            <div className="hidden items-center justify-between lg:flex">
              <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#3B4352]">Table panel</span>
              <button
                type="button"
                onClick={() => onSetPref('sidebarCollapsed', true)}
                className="inline-flex items-center gap-1 rounded-lg border border-[#2A303B] px-2 py-0.5 text-[11px] text-[#94A3B8] hover:border-[#5EEAD4]/60 hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#5EEAD4]/70"
                title="Collapse the side panel and give the board the whole screen"
              >
                Collapse
                <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M9 6l6 6-6 6" />
                </svg>
              </button>
            </div>
            <Panel>
              {over ? (
                <GameOverPanel game={game} onNewTrip={onExit} onOpenReceipt={() => setReceiptOpen(true)} />
              ) : (
                <TurnPanel
                  game={game}
                  dispatch={act}
                  onOpenDrawer={() => setDismissedPayment(null)}
                  onInspect={setSelectedTile}
                  handoffTo={handoffTo}
                  viewerId={viewerId}
                  onOpenTrades={() => showTab('trades')}
                  isMine={isMine}
                  seatStatus={online?.seatStatus}
                  autoMove={autoMove}
                  onSetAutoMove={setAutoMove}
                />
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
                  onOpenTrade={() => openTradeTable()}
                  locked={Boolean(acting) && multiHuman}
                />
              ) : (
                <p className="text-sm text-[#94A3B8]">
                  {online
                    ? 'You’re out of this trip. Watch the others play it out, or leave the table from the top bar.'
                    : 'You’re out of this trip. The bots play on: watch who takes the Grand Tour, or end the trip from the top bar.'}
                </p>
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
                    className={`relative flex-1 rounded-lg px-1 py-1.5 text-xs font-medium transition-colors ${tab === t.id ? 'bg-[#1E2229] text-[#5EEAD4]' : 'text-[#94A3B8] hover:text-white'}`}
                  >
                    {t.label}
                    {t.id === 'trades' && offersWaiting > 0 && (
                      <span className="absolute -right-0.5 -top-1 min-w-[1rem] rounded-full bg-[#818CF8] px-1 text-[10px] font-semibold leading-4 text-[#0B0D11]" aria-label={`${offersWaiting} waiting`}>
                        {offersWaiting}
                      </span>
                    )}
                    {t.id === 'chat' && chatUnread > 0 && tab !== 'chat' && (
                      <span className="absolute -right-0.5 -top-1 min-w-[1rem] rounded-full bg-[#FB7185] px-1 text-[10px] font-semibold leading-4 text-[#0B0D11]" aria-label={`${chatUnread} unread`}>
                        {chatUnread > 9 ? '9+' : chatUnread}
                      </span>
                    )}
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
              {tab === 'trades' && (
                <TradeInbox
                  game={game}
                  viewerId={viewerId}
                  canAct={canAct}
                  onNewOffer={(partnerId) => openTradeTable(partnerId)}
                  onCounter={(offer) => openTradeTable(offer.from, offer)}
                  onRespond={(offer, response) => act({ type: 'RESPOND_TRADE', by: viewerId, tradeId: offer.id, response })}
                  onWithdraw={(offer) => act({ type: 'WITHDRAW_TRADE', by: viewerId, tradeId: offer.id })}
                />
              )}
              {tab === 'travelers' && (
                <PlayerRoster game={game} viewerId={viewerId} onOpenPassport={setPassportFor} onOfferTrade={canAct ? (id) => openTradeTable(id) : null} seatStatus={online?.seatStatus} />
              )}
              {tab === 'chat' && (
                <ChatPanel
                  game={game}
                  viewer={viewer}
                  canChat={canAct}
                  showAs={multiHuman}
                  prefs={prefs}
                  onSetPref={onSetPref}
                  onSend={(text) => act({ type: 'CHAT', by: viewerId, text })}
                />
              )}
              {tab === 'ledger' && <LedgerPanel game={game} viewerId={viewerId} />}
            </Panel>

            <p className="px-1 pb-1 text-center font-mono text-[10px] uppercase tracking-[0.18em] text-[#3B4352]">Tourist Trap · by Joel Santo</p>
          </div>
        </aside>
      </div>

      {/* ------------------------------------------------------- modals */}
      {humanPayment && (
        <PaymentDrawer
          open={drawerOpen}
          decisionKey={humanPayment.id}
          onClose={() => setDismissedPayment(humanPayment.id)}
          title={paymentTitle(game, humanPayment)}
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
          raiseCash={{
            game,
            playerId: frontOwner.id,
            onMortgage: (tileIndex) => act({ type: 'MORTGAGE', by: frontOwner.id, tileIndex }),
            onSellUpgrade: (setId) => act({ type: 'SELL_UPGRADE', by: frontOwner.id, setId }),
          }}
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

      <TileInspector
        open={selectedTile !== null}
        onClose={() => setSelectedTile(null)}
        game={game}
        index={selectedTile}
        viewerId={viewerId}
        canAct={canAct}
        onMortgage={(tileIndex) => act({ type: 'MORTGAGE', by: viewerId, tileIndex })}
        onSellUpgrade={(setId) => act({ type: 'SELL_UPGRADE', by: viewerId, setId })}
        onUnmortgage={(tileIndex, cost) => {
          // The Payment Drawer takes over (the inspector would sit on top of it).
          setSelectedTile(null);
          onUnmortgage(tileIndex, cost);
        }}
      />

      {tradeTable && viewer && (
        <TradeTable
          key={tradeTable.key}
          open
          onClose={() => setTradeTable(null)}
          game={game}
          viewerId={viewerId}
          initial={tradeTable}
          onSubmit={act}
        />
      )}

      <LiveSettings
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        prefs={prefs}
        onSetPref={setLivePref}
        botSpeed={botSpeed === 'fast' ? 'fast' : 'relaxed'}
        onSetBotSpeed={setBotSpeed}
        shadows={shadows}
      />

      <TripReceipt
        open={over && (receiptOpen || !overDismissed)}
        onClose={() => {
          setOverDismissed(true);
          setReceiptOpen(false);
        }}
        game={game}
        onNewTrip={onExit}
      />
    </div>
  );
}
