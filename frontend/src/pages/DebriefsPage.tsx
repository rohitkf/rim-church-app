import { useMemo, useState } from "react";
import { FloatingServiceTitle } from "../components/FloatingServiceTitle";
import { Lifespan } from '../components/Lifespan'
import { READER_LOCALE } from '../lib/readerLocale'
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "../auth/AuthContext";
import { usePermissions } from "../lib/usePermissions";
import { QueryState } from "../components/QueryState";
import { PageHeader } from "../components/Surface";
import { TeamMark } from "../components/TeamMark";
import { fetchDepartments, fetchServices } from "../lib/queries";
import { todayIso } from "../lib/monthGrid";
import { DayHeading } from "../components/DayHeading";
import { serviceDays } from "../lib/callTimes";
import { formatServiceDay, shortServiceDay } from "../lib/sunday";
import { useAppSettings, useDisplay } from "../lib/appSettings";
import { useErrorText } from "../lib/useErrorText";
import { useConfirmAction } from "../components/ConfirmAction";
import { Chevron, useExpanded } from "../components/Collapsible";
import { serviceAnchor, useServiceFocus } from "../lib/serviceLinks";
import { ServiceCountdown } from "../components/ServiceCountdown";
import { ServiceSections } from "../components/ServiceSections";
import { sectionServices } from "../lib/serviceSections";
import { shiftIsoDays } from "../lib/rotaWindow";
import { useMyTeams } from "../lib/useMyTeams";
import { useFinishedServices } from "../lib/useFinishedServices";
import { useNow } from "../lib/useNow";
import { formatMinutes } from "../lib/lifespan";
import { formatRelativeTime } from "../lib/relativeTime";
import {
  DEBRIEFS_KEY,
  addDebriefItem,
  daysLeft,
  debriefExpiresAt,
  debriefFor,
  debriefWindow,
  memberMayChangeItem,
  deleteDebrief,
  deleteDebriefItem,
  fetchDebriefs,
  isExpired,
  itemProgress,
  nextSortOrder,
  setDebriefItemDone,
  updateDebriefItem,
  type DebriefItem,
} from "../lib/debriefs";
import { formatRange } from "../lib/dateRange";
import { serviceTeams } from "../lib/teamKind";
import { Named } from '../components/Named'
import { showToast } from '../lib/toast'

/**
 * What each team said after the service.
 *
 * Every team talks afterwards — what ran late, what nobody could hear, who
 * needs showing how to do the thing that went wrong. That conversation has
 * been living in people's heads and in four separate WhatsApp groups, so
 * the head who was away misses it and none of it carries into next week.
 *
 * Written by whoever runs the team, read by everybody: a debrief is how a
 * church learns about itself, and minutes only one team can read mean the
 * same problem gets solved twice.
 *
 * And they go. Minutes are working notes — they say the radio mic was dead
 * again and name whoever forgot the batteries — so they are kept for a
 * month and then deleted, by a nightly job rather than by anybody
 * remembering. The window is a setting; the clock runs from the service,
 * so every team's minutes for one Sunday expire together. The page says so
 * out loud rather than letting the words vanish unannounced.
 *
 * Written as a list rather than a paragraph, because that is what a
 * debrief is: six people remembering the morning out of order, each thing
 * separate, some of them somebody's to deal with before next Sunday. A box
 * of prose cannot say which of those got done; a list with ticks can, and
 * the ones still outstanding sit at the top where they are awkward.
 */

/** How far ahead the page lists services: three weeks, like the set lists. */

const fullName = (p: { first_name: string; last_name: string }) =>
  `${p.first_name} ${p.last_name}`;

/**
 * One line of the debrief.
 *
 * The tick is the whole point of the list, so it is the first thing on the
 * row and a real checkbox rather than something that merely looks like
 * one. A done item stays readable — struck through, not greyed to nothing
 * — because "we already dealt with that" is information too.
 */
function ItemRow({
  item,
  mayTick,
  mayChange,
  onToggle,
  onSave,
  onRemove,
  saving,
}: {
  item: DebriefItem;
  /** Ticking is the Head's: whoever runs the team decides it is dealt with. */
  mayTick: boolean;
  /** Editing and removing: a Head, or the member who wrote it (0120). */
  mayChange: boolean;
  onToggle: (done: boolean) => void;
  /** `saved` is called once it is in: the box keeps the words until then. */
  onSave: (fields: { body: string }, saved: () => void) => void;
  onRemove: () => void;
  saving: boolean;
}) {
  const [editing, setEditing] = useState(false);
  const [body, setBody] = useState(item.body);
  const done = !!item.done_at;

  if (editing) {
    return (
      <li className="rounded-[var(--radius-chip)] bg-raised p-2.5 hairline">
        <input
          value={body}
          onChange={(e) => setBody(e.target.value)}
          maxLength={1000}
          autoFocus
          aria-label="Edit this item"
          className="w-full bg-transparent text-body-sm text-on-surface focus:outline-none"
        />
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={saving || !body.trim()}
            onClick={() => onSave({ body }, () => setEditing(false))}
            className="rounded-full bg-primary px-3 py-1.5 text-label-md font-semibold text-on-primary hover:opacity-90 disabled:opacity-60"
          >
            Save
          </button>
          <button
            type="button"
            onClick={() => {
              setBody(item.body);
              setEditing(false);
            }}
            className="tap text-label-md text-on-surface-faint hover:text-accent-blue-soft hover:underline"
          >
            Cancel
          </button>
        </div>
      </li>
    );
  }

  /*
   * The thing said gets the whole width, and whose it is and what can be
   * done to it go underneath. Kept on one line they squeeze the sentence
   * into three words a line on a phone, which is where a debrief is
   * actually read.
   */
  return (
    <li className="py-2">
      <div className="flex items-start gap-2.5">
        <input
          type="checkbox"
          checked={done}
          disabled={!mayTick}
          aria-label={
            done ? `Put back: ${item.body}` : `Tick off: ${item.body}`
          }
          onChange={(e) => onToggle(e.target.checked)}
          className="mt-0.5 h-4 w-4 shrink-0 accent-[var(--color-primary)] disabled:opacity-50"
        />
        <span
          className={`min-w-0 flex-1 break-words text-body-sm ${done ? "text-on-surface-faint line-through" : "text-on-surface"}`}
        >
          {item.body}
        </span>
      </div>
      {(item.author || mayChange) && (
        <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 pl-[26px]">
          {item.author && (
            <span className="rounded-full bg-raised px-2 py-0.5 font-mono text-label-sm text-on-surface-variant">
              <Named text={fullName(item.author)} />
            </span>
          )}
          {mayChange && (
            <>
              <button
                type="button"
                onClick={() => setEditing(true)}
                className="tap text-label-sm text-on-surface-faint hover:text-accent-blue-soft hover:underline"
              >
                Edit
              </button>
              <button
                type="button"
                onClick={onRemove}
                aria-label={`Remove: ${item.body}`}
                className="tap text-label-sm text-on-surface-faint hover:text-error hover:underline"
              >
                Remove
              </button>
            </>
          )}
        </div>
      )}
    </li>
  );
}

/**
 * Adding the next thing.
 *
 * It stays open and empties itself after each one, because a debrief comes
 * out in a rush and a form that has to be re-opened between items loses
 * the fourth and fifth things anybody said.
 */
function ItemComposer({
  adding,
  onAdd,
  shutNote,
}: {
  adding: boolean;
  /** `added` is called once it is in: the box keeps the words until then. */
  onAdd: (fields: { body: string }, added: () => void) => void;
  /** Set while the team's window is shut: the box shows, greyed, with this said. */
  shutNote?: string | null;
}) {
  const shut = !!shutNote;
  const [body, setBody] = useState("");

  const submit = () => {
    if (shut || adding || !body.trim()) return;
    // Emptied only of what was sent: somebody may be typing the next one already.
    onAdd({ body }, () => setBody((now) => (now === body ? "" : now)));
  };

  return (
    <div className="mt-3">
    {shutNote && <p className="mb-1.5 text-label-md text-on-surface-variant">{shutNote}</p>}
    <div className="flex items-center gap-2">
      <input
        value={body}
        disabled={shut}
        onChange={(e) => setBody(e.target.value)}
        onKeyDown={(e) => {
          // Enter adds it: this is a list being typed at speed, not a form
          // being filled in.
          if (e.key === "Enter") {
            e.preventDefault();
            submit();
          }
        }}
        maxLength={1000}
        aria-label="Add a debrief item"
        placeholder="What went well, what did not, or what somebody has to do."
        className="min-w-0 flex-1 rounded-[var(--radius-chip)] bg-raised px-3 py-2 text-body-sm text-on-surface hairline placeholder:text-on-surface-faint focus:outline-none focus:ring-1 focus:ring-secondary disabled:opacity-60"
      />
      <button
        type="button"
        disabled={shut || adding || !body.trim()}
        onClick={submit}
        className="shrink-0 rounded-full bg-primary px-4 py-2 text-label-md font-semibold text-on-primary hover:opacity-90 disabled:opacity-60"
      >
        {adding ? "Adding…" : "Add"}
      </button>
    </div>
    </div>
  );
}

/**
 * When the team can write, with a clock either side: counting down to the
 * service ending, then to the team's window closing.
 */
function TeamWindowLine({
  w,
  minutes,
}: {
  w: ReturnType<typeof debriefWindow>;
  minutes: number;
}) {
  if (w.state === "unplanned")
    return <>Open to the team for {formatMinutes(minutes)} once the service has ended.</>;
  if (w.state === "before")
    return (
      <ServiceCountdown
        startsAt={new Date(w.opensAt!).toISOString()}
        label="until the team can write"
        until="opens"
      />
    );
  if (w.state === "open")
    return (
      <ServiceCountdown
        startsAt={new Date(w.closesAt!).toISOString()}
        label="left for the team to write"
        until="closes"
      />
    );
  return <>Closed to the team {formatRelativeTime(new Date(w.closesAt!).toISOString())}</>;
}

export function DebriefsPage() {
  const { session } = useAuth();
  // Writing a debrief, and adding to one, are the church's to grant
  // (Settings › Access & Privileges).
  const { can, watches } = usePermissions();
  const { teamIds } = useMyTeams();
  const settings = useAppSettings();
  // How far ahead services are listed — the church's choice.
  const aheadDays = useDisplay().windows.debriefAheadDays;
  const errorText = useErrorText();
  const queryClient = useQueryClient();
  const today = todayIso();
  const myId = session?.user.id;
  const { ask, dialog } = useConfirmAction();
  const { isExpanded, toggle } = useExpanded();
  // The service a link from its running order asked for (lib/serviceLinks): it arrives open.
  const focusId = useServiceFocus();

  const [error, setError] = useState<string | null>(null);

  const servicesQuery = useQuery({
    queryKey: ["services"],
    queryFn: fetchServices,
  });
  const departmentsQuery = useQuery({
    queryKey: ["departments"],
    queryFn: fetchDepartments,
    // Written after a service, by the teams that served at it (0421).
    select: serviceTeams,
  });

  /*
   * The services worth showing: the ones that have happened and whose
   * minutes are still being kept. Anything older has been deleted, so
   * listing it would be a heading over an empty space for ever.
   */
  const services = useMemo(
    () =>
      (servicesQuery.data ?? [])
        .filter(
          (s) =>
            // Three weeks ahead, like the set lists, so the coming Sunday
            // is on the page before it happens; behind, as long as the
            // minutes are kept.
            s.date <= shiftIsoDays(today, aheadDays) &&
            !isExpired(s.date, settings.debrief_retention_days, today),
        )
        .sort((a, b) => b.date.localeCompare(a.date)),
    [servicesQuery.data, today, settings.debrief_retention_days, aheadDays],
  );

  // When each service ended, on the same clock as every other page; the
  // five-second tick is for the box that unlocks as the service ends.
  const timing = useFinishedServices(
    useMemo(() => services.map((s) => s.id), [services]),
  );
  const now = useNow(5_000);
  const windowOf = (serviceId: string) =>
    debriefWindow(
      timing.endsAt(serviceId),
      settings.debrief_open_minutes_after,
      now,
    );

  /*
   * Today's services while their teams can still write in them, and
   * Finished below — the two of the four sections a debrief can have,
   * since nothing is written about a service that has not happened.
   */
  // Today's services only on the day; anything earlier is under Finished,
  // which arrives open while a team can still write there — last night's
  // service, whose twelve hours run on past midnight.
  const debriefSections = useMemo(
    () =>
      sectionServices(
        services,
        today,
        (s) => s.date < today || windowOf(s.id).state === "closed",
      ),
    // windowOf reads timing, settings and the clock.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [services, today, timing, settings.debrief_open_minutes_after, now],
  );
  const finishedStillOpen = debriefSections.finished.some(
    (s) => windowOf(s.id).state === "open",
  );
  // Open by default: today's; else one its team can still write in; else
  // the next one.
  const firstOpenId =
    (
      debriefSections.today[0] ??
      debriefSections.finished.find((s) => windowOf(s.id).state === "open") ??
      debriefSections.next[0]
    )?.id ?? null;

  const debriefsQuery = useQuery({
    queryKey: [...DEBRIEFS_KEY, services.map((s) => s.id).join(",")],
    queryFn: () => fetchDebriefs(services.map((s) => s.id)),
    enabled: services.length > 0,
    // Another service joining the list must not take the page, and what is being typed, away while it is read.
    placeholderData: keepPreviousData,
  });
  const debriefs = debriefsQuery.data ?? [];

  const refresh = () => {
    setError(null);
    return queryClient.invalidateQueries({ queryKey: DEBRIEFS_KEY });
  };
  // The line is at the top of a long page, so it is said where they are as well.
  const complain = (fallback: string) => (err: unknown) => {
    const text = errorText(err, fallback);
    setError(text);
    showToast(text, "error", 6000);
  };
  /** A refusal can mean the page is behind: read the list again too. */
  const complainAndRead = (fallback: string) => (err: unknown) => {
    complain(fallback)(err);
    void queryClient.invalidateQueries({ queryKey: DEBRIEFS_KEY });
  };

  const add = useMutation({
    mutationFn: (fields: {
      debriefId: string | null;
      serviceId: string;
      departmentId: string | null;
      body: string;
      sortOrder: number;
    }) => addDebriefItem({ ...fields, createdBy: myId! }),
    onSuccess: refresh,
    onError: complain("Could not add that item."),
  });

  const edit = useMutation({
    mutationFn: (fields: { id: string; body: string }) =>
      updateDebriefItem(fields.id, fields),
    onSuccess: refresh,
    onError: complain("Could not change that item."),
  });

  const tick = useMutation({
    mutationFn: (fields: { id: string; done: boolean }) =>
      setDebriefItemDone(fields.id, fields.done, myId!),
    onSuccess: refresh,
    onError: complainAndRead("Could not tick that item off."),
  });

  const removeItem = useMutation({
    // The debrief row exists only to hold items, so the last one out takes
    // it along rather than leaving an empty card behind.
    mutationFn: (fields: { id: string; lastOne: string | null }) =>
      deleteDebriefItem(fields.id, fields.lastOne),
    onSuccess: refresh,
    onError: complainAndRead("Could not remove that item."),
  });

  const remove = useMutation({
    mutationFn: (id: string) => deleteDebrief(id),
    onSuccess: refresh,
    onError: complainAndRead("Could not remove those minutes."),
  });

  /** Whoever the church lets write the team's debrief: any time, anything. */
  const leads = (departmentId: string) => can("debrief.manage", { departmentId });
  /** Whoever may add to it otherwise: their own points, in the window. */
  const onTeam = (departmentId: string) =>
    !leads(departmentId) && can("debrief.contribute", { departmentId });
  /** Overwatch writes its own debrief of each service, in the window (0187), as its cell in the grid says (0214). */
  const watching = watches("debriefs");

  return (
    <div>
      <PageHeader
        title="Debriefs"
        description="What each team said afterwards — written by whoever runs the team, read by everybody, and kept for a while."
      />
      <Lifespan page="debriefs" className="mb-4" />

      {error && (
        <p className="mt-4 rounded-[var(--radius-chip)] bg-error-container px-3 py-2 text-body-sm text-on-error-container">
          {error}
        </p>
      )}

      <QueryState
        isLoading={servicesQuery.isLoading || departmentsQuery.isLoading || debriefsQuery.isLoading}
        // Only a list never read: one that could not be read again keeps what is here, and what is being typed.
        error={servicesQuery.error || departmentsQuery.error || (debriefsQuery.isLoadingError ? debriefsQuery.error : null)}
        isEmpty={services.length === 0}
        emptyMessage="Nothing to debrief yet — minutes appear here once a service has happened."
      >
        <ServiceSections
          sections={debriefSections}
          finishedId="finished-debriefs"
          finishedOpen={finishedStillOpen}
          render={(list) => (
        <div className="flex flex-col gap-8">
          {/* By day, newest first: two services on one Sunday are one
              morning to write up, under one date, not two headings. */}
          {serviceDays(list)
            .reverse()
            .map((day) => {
              const left = daysLeft(
                day.date,
                settings.debrief_retention_days,
                today,
              );
              const until = debriefExpiresAt(
                day.date,
                settings.debrief_retention_days,
              );
              return (
                <section key={day.date} aria-label={formatServiceDay(day.date)}>
                  <DayHeading
                    date={day.date}
                    today={today}
                    count={day.services.length}
                  />
                  {/*
                  How long these have left, said as a number of days rather
                  than a ticking clock: a month is not something anybody
                  watches by the second, and "27 days left" is what somebody
                  deciding whether to write it up now actually needs.
                */}
                  <p className="mt-1.5 text-label-md text-on-surface-faint">
                    {left <= 1 ? (
                      <span className="text-accent-orange-soft">
                        Deleted after today —{" "}
                        {formatRange(day.date, null, today)} minutes are on
                        their last day.
                      </span>
                    ) : (
                      <>
                        Kept until{" "}
                        <span className="font-mono">
                          {until.toLocaleDateString(READER_LOCALE, {
                            day: "numeric",
                            month: "short",
                          })}
                        </span>{" "}
                        · {left} days left
                      </>
                    )}
                  </p>
                  <div className="mt-3 flex flex-col gap-4">
                    {day.services.map((service) => {
                      const written = (departmentsQuery.data ?? []).filter(
                        (d) =>
                          (debriefFor(debriefs, service.id, d.id)?.items ?? [])
                            .length > 0,
                      ).length;
                      // Open by default while it is the most recent one: that is the
                      // service anybody is here to write up.
                      const open =
                        (service.id === firstOpenId || service.id === focusId) !==
                        isExpanded(service.id);

                      return (
                        <section
                          key={service.id}
                          id={serviceAnchor(service.id)}
                          className="rounded-[var(--radius-card)] bg-surface-lowest p-5 hairline sm:p-6"
                        >
                          <button
                            type="button"
                            onClick={() => toggle(service.id)}
                            aria-expanded={open}
                            aria-controls={`debrief-teams-${service.id}`}
                            // Stacked on a phone, always: left to wrap, a short
                            // name kept its count beside it and a long one
                            // dropped it underneath, card by card.
                            className="flex w-full flex-col items-start gap-y-1 text-left sm:flex-row sm:flex-wrap sm:items-baseline sm:justify-between sm:gap-x-3"
                          >
                            <span className="min-w-0 break-words text-headline-md">
                              {service.service_type}
                            </span>
                            <span className="flex items-baseline gap-2.5">
                              <span className="font-mono text-label-sm text-on-surface-faint">
                                {written}/{(departmentsQuery.data ?? []).length}{" "}
                                written
                              </span>
                              <Chevron open={open} />
                            </span>
                          </button>
                          {teamIds.length > 0 && (
                            <div className="mt-1.5 text-label-md text-on-surface-faint">
                              <TeamWindowLine
                                w={windowOf(service.id)}
                                minutes={settings.debrief_open_minutes_after}
                              />
                            </div>
                          )}

                          <div>
                          {/* Which service this is, once its heading has scrolled away. */}
                          {open && (
                            <FloatingServiceTitle
                              title={service.service_type}
                              detail={shortServiceDay(service.date)}
                            />
                          )}
                          <ul
                            id={`debrief-teams-${service.id}`}
                            hidden={!open}
                            className="mt-4 flex flex-col gap-3"
                          >
                            {[
                              ...(departmentsQuery.data ?? []).map((d) => ({
                                id: d.id as string | null,
                                name: d.name,
                                color: d.color,
                              })),
                              // Overwatch's own write-up, last: shown once it
                              // has something, and to Overwatch to write it.
                              { id: null, name: "Overwatch", color: null },
                            ]
                              .filter(
                                (row) =>
                                  row.id !== null ||
                                  watching ||
                                  !!debriefFor(debriefs, service.id, null),
                              )
                              .map((dept) => {
                              const ow = dept.id === null;
                              const debrief = debriefFor(
                                debriefs,
                                service.id,
                                dept.id,
                              );
                              const items = debrief?.items ?? [];
                              const { done, total } = itemProgress(items);
                              const w = windowOf(service.id);
                              // Overwatch runs its own write-up, but only
                              // while the window is open (the database's
                              // overwatch_may_write_debrief).
                              const lead = ow
                                ? watching && w.state === "open"
                                : leads(dept.id!);
                              const member = ow ? watching : onTeam(dept.id!);
                              const memberOpen = member && w.state === "open";
                              return (
                                <li
                                  key={dept.id ?? "overwatch"}
                                  aria-label={ow ? "Overwatch" : undefined}
                                  className="rounded-[var(--radius-row)] bg-surface-muted p-3.5 hairline"
                                >
                                  <div className="flex flex-wrap items-center justify-between gap-2">
                                    <span className="flex min-w-0 items-center gap-2">
                                      <TeamMark color={dept.color} />
                                      <span className="text-body-md font-medium text-on-surface">
                                        {dept.name}
                                      </span>
                                      {total > 0 && (
                                        <span className="font-mono text-label-sm text-on-surface-faint">
                                          {done}/{total} done
                                        </span>
                                      )}
                                    </span>
                                    {lead && debrief && items.length > 0 && (
                                      <button
                                        type="button"
                                        onClick={() =>
                                          ask({
                                            title: `Remove ${dept.name}'s debrief?`,
                                            body: "Every item on it goes, for everybody. Nothing else about the service changes.",
                                            confirmLabel: "Remove",
                                            onConfirm: () =>
                                              remove.mutate(debrief.id),
                                          })
                                        }
                                        className="tap text-label-md text-on-surface-faint hover:text-error hover:underline"
                                      >
                                        Remove all
                                      </button>
                                    )}
                                  </div>

                                  {items.length > 0 ? (
                                    <ul className="mt-1.5 flex flex-col divide-y divide-[var(--color-hairline)]">
                                      {items.map((item) => (
                                        <ItemRow
                                          key={item.id}
                                          item={item}
                                          mayTick={lead}
                                          mayChange={
                                            lead ||
                                            (memberOpen &&
                                              memberMayChangeItem(item, myId))
                                          }
                                          onToggle={(isDone) =>
                                            tick.mutate({
                                              id: item.id,
                                              done: isDone,
                                            })
                                          }
                                          saving={edit.isPending}
                                          onSave={(fields, saved) =>
                                            edit.mutate(
                                              { id: item.id, ...fields },
                                              { onSuccess: saved },
                                            )
                                          }
                                          onRemove={() =>
                                            removeItem.mutate({
                                              id: item.id,
                                              // Only whoever runs the team can take
                                              // the debrief row itself away.
                                              lastOne:
                                                lead && items.length === 1
                                                  ? debrief!.id
                                                  : null,
                                            })
                                          }
                                        />
                                      ))}
                                    </ul>
                                  ) : (
                                    <p className="mt-1.5 text-label-md text-on-surface-faint">
                                      {lead || member
                                        ? "Nothing written up yet."
                                        : ow
                                          ? "Nothing from Overwatch yet."
                                          : `Nothing written up yet — anyone on the team can add to it for ${formatMinutes(settings.debrief_open_minutes_after)} after the service.`}
                                    </p>
                                  )}

                                  {/* Minutes typed by the previous build, before the
                            list replaced the box. Shown so nobody's words
                            vanish; nothing writes this any more. */}
                                  {debrief?.minutes && (
                                    <p className="mt-2 whitespace-pre-wrap break-words text-body-sm text-on-surface-variant">
                                      {debrief.minutes}
                                    </p>
                                  )}

                                  {(lead || member) && (
                                    <ItemComposer
                                      shutNote={
                                        lead || memberOpen
                                          ? null
                                          : ow
                                            ? w.state === "closed"
                                              ? "Closed to Overwatch."
                                              : "You can add to this once the service ends."
                                            : w.state === "closed"
                                              ? "Closed to the team — their Head can still add to it."
                                              : "You can add to this once the service ends."
                                      }
                                      adding={add.isPending}
                                      onAdd={(fields, added) =>
                                        add.mutate(
                                          {
                                            debriefId: debrief?.id ?? null,
                                            serviceId: service.id,
                                            departmentId: dept.id,
                                            sortOrder: nextSortOrder(items),
                                            ...fields,
                                          },
                                          { onSuccess: added },
                                        )
                                      }
                                    />
                                  )}
                                </li>
                              );
                            })}
                          </ul>
                          </div>
                        </section>
                      );
                    })}
                  </div>
                </section>
              );
            })}
        </div>
          )}
        />
      </QueryState>

      {dialog}
    </div>
  );
}
