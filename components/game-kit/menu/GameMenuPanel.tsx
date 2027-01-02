"use client";

import { ChevronRight, CircleUserRound, Sparkles, X } from "lucide-react";
import Link from "next/link";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import AccountSheet from "@/components/account/AccountSheet";
import { useCloudStatus } from "@/components/account/cloudSync";
import { useAccount } from "@/components/account/useAccount";
import { GAMES } from "@/components/designs/design1/games";
import type { AccountGame } from "@/lib/account/games";
import { useFocusTrap } from "../useFocusTrap";
import Cover from "./Cover";
import HouseMark from "./HouseMark";
import type {
  GameMenuLook,
  GameMenuPanelProps,
  MenuAction,
  MenuSwitch,
} from "./types";

const ROW =
  "flex min-h-14 w-full touch-manipulation items-center gap-3.5 px-4 py-2 text-left";

/** React events cross a portal: a tap in here is never the game's tap. */
const keepIn = (event: { stopPropagation: () => void }) =>
  event.stopPropagation();

/**
 * The menu every game shares: the game's picture and name, then always the
 * same things in the same order (sound, the account, the game's own rows,
 * What's new, More games, the way home). The words, icons and behaviour are
 * the site's; the colours, letters and shapes are the game's
 * (`GameMenuLook`). See "Design language" in docs/games/foundation.md.
 */
export default function GameMenuPanel(props: GameMenuPanelProps) {
  const {
    look,
    lead,
    switches,
    soundNote,
    options = [],
    account,
    actions = [],
    onNews,
    newsTestId = "menu-news",
    danger,
    children,
    testId = "game-menu",
    onClose,
  } = props;
  const [isAccountOpen, setIsAccountOpen] = useState(false);
  const panel = useRef<HTMLDivElement>(null);
  const close = useRef<HTMLButtonElement>(null);
  const [opener] = useState(() =>
    document.activeElement instanceof HTMLElement
      ? document.activeElement
      : null
  );
  useFocusTrap(panel, () => (opener?.isConnected ? opener : null));

  useEffect(() => {
    close.current?.focus({ preventScroll: true });
  }, []);
  useEffect(() => {
    // The account sheet closes itself on Escape first.
    if (isAccountOpen) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      event.stopPropagation();
      onClose();
    };
    // On the way down: `keepIn` stops every key on its way back up.
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [onClose, isAccountOpen]);

  const name = GAMES.find((g) => g.id === look.slug)?.name;
  const row = `${ROW} ${look.row} ${look.focus}`;

  return createPortal(
    <div
      className={look.fonts}
      onClick={keepIn}
      onPointerDown={keepIn}
      onPointerUp={keepIn}
      onKeyDown={keepIn}
    >
      <div
        data-testid={`${testId}-backdrop`}
        onClick={onClose}
        // safe-area-ok: the dimmed game behind; nothing on it to reach
        className={`gm-fade fixed inset-0 z-[150] ${look.backdrop}`}
      />
      <div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-label={`${name} menu`}
        data-testid={testId}
        className={`fixed inset-y-0 right-0 z-[151] flex w-[min(100%,25rem)] flex-col overflow-x-hidden overflow-y-auto overscroll-contain select-none ${look.enter ?? "gm-slide"} ${look.page} ${look.panel}`}
      >
        <header className="relative h-[calc(11rem+env(safe-area-inset-top))] shrink-0 overflow-hidden short:h-28">
          <Cover slug={look.slug} isEager className="size-full object-cover" />
          <span
            aria-hidden="true"
            // safe-area-ok: a wash over the picture
            className={`pointer-events-none absolute inset-0 ${look.fade}`}
          />
          {look.ornament}
          <h2
            className={`absolute right-4 bottom-3 left-[1.25rem] leading-none ${look.title}`}
          >
            {name}
          </h2>
          <button
            ref={close}
            type="button"
            aria-label="Close menu"
            data-testid={`${testId}-close`}
            onClick={onClose}
            className={`absolute top-[max(0.75rem,env(safe-area-inset-top))] right-[max(0.75rem,env(safe-area-inset-right))] grid size-12 touch-manipulation place-items-center ${look.close} ${look.focus}`}
          >
            <X aria-hidden="true" className="size-6" />
          </button>
        </header>

        <div className="flex flex-1 flex-col gap-5 pt-4 pr-[max(1rem,env(safe-area-inset-right))] pb-[max(1rem,env(safe-area-inset-bottom))] pl-4">
          {lead && (
            <Section look={look}>
              <ActionRow action={lead} look={look} className={row} />
            </Section>
          )}
          {switches.length > 0 && (
            <Section
              look={look}
              // One switch that says Sound needs no heading saying it too.
              label={switches.length > 1 ? "Sound" : undefined}
            >
              {switches.map((s) => (
                <SwitchRow key={s.id} item={s} look={look} className={row} />
              ))}
            </Section>
          )}
          {soundNote}
          {options.length > 0 && (
            <Section look={look} label="Options">
              {options.map((s) => (
                <SwitchRow key={s.id} item={s} look={look} className={row} />
              ))}
            </Section>
          )}

          <Section look={look}>
            {account && (
              <AccountRow
                game={account}
                look={look}
                rowClass={row}
                onOpen={() => setIsAccountOpen(true)}
              />
            )}
            {actions.map((action) => (
              <ActionRow
                key={action.id}
                action={action}
                look={look}
                className={row}
              />
            ))}
            {onNews ? (
              <ActionRow
                action={{
                  id: "news",
                  icon: Sparkles,
                  label: "What's new",
                  value: `v${look.version}`,
                  onSelect: onNews,
                  testId: newsTestId,
                }}
                look={look}
                className={row}
              />
            ) : (
              <Link
                href={`/${look.slug}/versions`}
                data-testid={newsTestId}
                className={row}
              >
                <Sparkles
                  aria-hidden="true"
                  className={`size-6 shrink-0 ${look.icon}`}
                />
                <span className="min-w-0 flex-1">What&apos;s new</span>
                <span className={look.small}>v{look.version}</span>
                <ChevronRight
                  aria-hidden="true"
                  className={`size-5 shrink-0 ${look.icon}`}
                />
              </Link>
            )}
          </Section>

          {children}

          {danger && (
            <button
              type="button"
              data-testid={danger.testId}
              onClick={danger.onSelect}
              className={`${ROW} justify-center ${look.danger ?? look.row} ${look.focus}`}
            >
              {danger.label}
            </button>
          )}

          <section aria-label="More games" className="mt-auto">
            <div className="mb-2 flex items-baseline justify-between gap-4">
              <h3 className={look.label}>More games</h3>
              <a
                href="/games"
                data-testid="menu-console"
                className={`-my-3 touch-manipulation py-3 underline underline-offset-4 ${look.home} ${look.focus}`}
              >
                See them all
              </a>
            </div>
            <ul className="-mx-4 flex snap-x scroll-px-4 gap-3 overflow-x-auto px-4 pt-1 pb-8 -mb-5">
              {GAMES.filter((g) => g.id !== look.slug).map((g) => (
                <li key={g.id} className="w-36 shrink-0 snap-start">
                  {/* A whole page load: the next game starts clean, and this
                      one lets go of its sound and its 3D. */}
                  <a
                    href={g.href}
                    className={`block touch-manipulation ${look.focus} ${look.cover}`}
                  >
                    <Cover
                      slug={g.id}
                      className="aspect-[8/5] w-full object-cover"
                    />
                    <span className="block truncate px-2.5 py-1.5 text-sm leading-snug">
                      {g.name}
                    </span>
                  </a>
                </li>
              ))}
            </ul>
          </section>
          {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
          <a
            href="/"
            data-testid="menu-home"
            className={`flex min-h-12 touch-manipulation items-center justify-center gap-2.5 ${look.home} ${look.focus}`}
          >
            <HouseMark className="size-6" />
            gentryriggen.com
          </a>
        </div>
      </div>
      {isAccountOpen && account && (
        <AccountSheet game={account} onClose={() => setIsAccountOpen(false)} />
      )}
    </div>,
    document.body
  );
}

interface SectionProps {
  look: GameMenuLook;
  label?: string;
  children: ReactNode;
}

function Section({ look, label, children }: SectionProps) {
  return (
    <section aria-label={label}>
      {label && <h3 className={`mb-2 ${look.label}`}>{label}</h3>}
      <div className={`flex flex-col ${look.group}`}>{children}</div>
    </section>
  );
}

interface SwitchRowProps {
  item: MenuSwitch;
  look: GameMenuLook;
  className: string;
}

function SwitchRow({ item: s, look, className }: SwitchRowProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={s.isOn}
      data-testid={s.testId ?? `menu-${s.id}`}
      onClick={s.onToggle}
      className={className}
    >
      <s.icon
        aria-hidden="true"
        className={`size-6 shrink-0 ${look.icon} ${s.isOn ? "" : "opacity-45"}`}
      />
      <span className="min-w-0 flex-1">{s.label}</span>
      <span
        aria-hidden="true"
        className={`flex h-8 w-14 shrink-0 items-center p-1 transition-colors ${s.isOn ? look.trackOn : look.trackOff}`}
      >
        <span
          className={`size-6 transition-transform motion-reduce:transition-none ${s.isOn ? `translate-x-6 ${look.knobOn}` : look.knobOff}`}
        />
      </span>
    </button>
  );
}

interface ActionRowProps {
  action: MenuAction;
  look: GameMenuLook;
  className: string;
}

function ActionRow({ action, look, className }: ActionRowProps) {
  return (
    <button
      type="button"
      data-testid={action.testId ?? `menu-${action.id}`}
      onClick={action.onSelect}
      className={className}
    >
      <action.icon
        aria-hidden="true"
        className={`size-6 shrink-0 ${look.icon}`}
      />
      <span className="min-w-0 flex-1">
        <span className="block truncate">{action.label}</span>
        {action.detail && (
          <span className={`block truncate ${look.small}`}>
            {action.detail}
          </span>
        )}
      </span>
      {action.value && <span className={look.small}>{action.value}</span>}
      <ChevronRight
        aria-hidden="true"
        className={`size-5 shrink-0 ${look.icon}`}
      />
    </button>
  );
}

interface AccountRowProps {
  game: AccountGame;
  look: GameMenuLook;
  rowClass: string;
  onOpen: () => void;
}

function AccountRow({ game, look, rowClass, onOpen }: AccountRowProps) {
  const { session } = useAccount();
  const status = useCloudStatus(game);
  return (
    <button
      type="button"
      data-testid="account-button"
      data-signed-in={session ? "yes" : "no"}
      aria-label={session ? "Your account (signed in)" : "Sign in"}
      onClick={onOpen}
      className={rowClass}
    >
      <CircleUserRound
        aria-hidden="true"
        className={`size-6 shrink-0 ${look.icon}`}
      />
      <span className="min-w-0 flex-1">
        <span className="block">{session ? "Your account" : "Sign in"}</span>
        <span className={`block ${look.small}`}>
          {session
            ? status === "saving"
              ? "Saving…"
              : "Signed in"
            : "Keep your game on any device"}
        </span>
      </span>
      <ChevronRight
        aria-hidden="true"
        className={`size-5 shrink-0 ${look.icon}`}
      />
    </button>
  );
}
