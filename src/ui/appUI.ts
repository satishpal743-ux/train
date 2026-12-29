import {
  CLASS_ORDER,
  CLASS_SPECS,
  COACH_DEFS,
  findFreeLowerBerth,
  formatBayTitle,
  formatINR,
  formatReadableDate,
  type Gender,
  getCoachBerths,
  TRAINS,
  type ViewMode,
} from '../data/trainData';
import type { TripStore } from '../state/store';
import { renderHorizontalPlanHtml, renderVerticalPlanHtml } from './berthPlan';
import { dateDotIcon, hourIconSvg, waveCutSvg } from './icons';
import { downloadTicketAsPng } from './ticketExport';

const FALLBACK_PHOTOS: Record<string, string> = {
  morning: 'screenshots/01-hero.jpg',
  sunset: 'screenshots/03-sunset.jpg',
  blue: 'screenshots/04-night.jpg',
  night: 'screenshots/04-night.jpg',
  train: 'screenshots/05-choose-a-coach.jpg',
  coach_SL: 'screenshots/06-open-coach.jpg',
  coach_3A: 'screenshots/06-open-coach.jpg',
  coach_2A: 'screenshots/06-open-coach.jpg',
  coach_1A: 'screenshots/09-first-class-coach.jpg',
  coach_CC: 'screenshots/11-chair-car.jpg',
  inside_SL: 'screenshots/07-sleeper-bay.jpg',
  inside_3A: 'screenshots/07-sleeper-bay.jpg',
  inside_2A: 'screenshots/08-ac-two-tier.jpg',
  inside_1A: 'screenshots/10-first-class-cabin.jpg',
  inside_CC: 'screenshots/12-chair-car-inside.jpg',
};

export interface AppUIHooks {
  onMobileCoachScroll: (norm: number) => void;
  captureFrame: () => string | null;
  isWebGL: () => boolean;
}

export class AppUI {
  private root: HTMLElement;
  private scrimBottom: HTMLElement;
  private fallbackEl: HTMLElement;
  private toastRegion: HTMLElement;
  private store: TripStore;
  private hooks: AppUIHooks;
  private tripModalOpen = false;
  private savedModalOpen = false;
  private lastFocusedInputId: string | null = null;
  private lastVerticalScrollTop = 0;

  constructor(
    root: HTMLElement,
    scrimBottom: HTMLElement,
    fallbackEl: HTMLElement,
    toastRegion: HTMLElement,
    store: TripStore,
    hooks: AppUIHooks
  ) {
    this.root = root;
    this.scrimBottom = scrimBottom;
    this.fallbackEl = fallbackEl;
    this.toastRegion = toastRegion;
    this.store = store;
    this.hooks = hooks;

    this.store.onToast((msg) => this.showToast(msg));
  }

  private showToast(msg: string): void {
    const el = document.createElement('div');
    el.className = 'toast';
    el.textContent = msg;
    this.toastRegion.appendChild(el);
    setTimeout(() => el.remove(), 3400);
  }

  private updateFallbackBackdrop(): void {
    if (this.hooks.isWebGL()) {
      this.fallbackEl.hidden = true;
      return;
    }
    const s = this.store.state;
    const coach = this.store.getCoach();
    let photo = FALLBACK_PHOTOS[s.train.hourKey] ?? 'screenshots/01-hero.jpg';
    if (s.view === 'train') photo = FALLBACK_PHOTOS.train;
    else if (s.view === 'coach' || s.view === 'form') {
      photo = FALLBACK_PHOTOS[`coach_${coach.classCode}`] ?? 'screenshots/06-open-coach.jpg';
    } else if (s.view === 'inside') {
      photo = FALLBACK_PHOTOS[`inside_${coach.classCode}`] ?? 'screenshots/07-sleeper-bay.jpg';
    } else if (s.view === 'ticket') {
      photo = 'screenshots/01-hero.jpg';
    }
    this.fallbackEl.hidden = false;
    this.fallbackEl.style.backgroundImage = `url('${photo}')`;
  }

  private getProgressLeft(view: ViewMode): string {
    switch (view) {
      case 'sea':
        return '4%';
      case 'train':
        return '27%';
      case 'coach':
      case 'inside':
        return '50%';
      case 'form':
        return '73%';
      case 'ticket':
        return '96%';
    }
  }

  private renderTopBar(): string {
    const s = this.store.state;
    const showCoachStrip = s.view === 'coach' || s.view === 'form';
    const rightLabel =
      s.view === 'ticket'
        ? 'My ticket'
        : s.savedTickets.length > 0
          ? `Tickets (${s.savedTickets.length})`
          : 'Tickets';

    let stripHtml = '';
    if (showCoachStrip) {
      stripHtml = `<nav class="coach-strip" aria-label="Coaches on this train">${COACH_DEFS.map((c) => {
        const active = c.id === s.coachId;
        const full =
          c.bookable && c.classCode !== 'PC' && c.classCode !== 'V1'
            ? s.train.fullOverrides[c.classCode]
            : undefined;
        const free = c.bookable ? this.store.getFreeCount(c.id) : null;
        return `<button type="button" class="coach-strip-item ${active ? 'is-active' : ''}" data-screen="berth" data-open-coach="${c.id}" ${
          c.bookable ? '' : 'disabled'
        }>
          <strong>${c.label}</strong>
          ${c.bookable ? `<span>${full ? full.status : free}</span>` : ''}
        </button>`;
      }).join('')}</nav>`;
    }

    return `<header class="top-bar ${showCoachStrip ? 'has-strip' : ''}">
      <button type="button" class="brand-btn" data-screen="trip">TIDELINE</button>
      ${stripHtml}
      <button type="button" class="top-right-btn" data-screen="ticket">${rightLabel}</button>
    </header>`;
  }

  private renderProgressRail(): string {
    const s = this.store.state;
    return `<div class="progress-rail">
      <div class="rail-track">
        <div class="rail-train" style="left: ${this.getProgressLeft(s.view)};">
          <i class="rail-car"></i>
          <i class="rail-car"></i>
          <i class="rail-car engine"></i>
        </div>
      </div>
      <div class="rail-labels">
        <button type="button" class="rail-stop" style="left: 4%;" data-screen="trip">Trip</button>
        <button type="button" class="rail-stop" style="left: 27%;" data-screen="coach">Coach</button>
        <button type="button" class="rail-stop" style="left: 50%;" data-screen="berth">Berth</button>
        <button type="button" class="rail-stop" style="left: 73%;" data-action="go-form">Passengers</button>
        <button type="button" class="rail-stop" style="left: 96%;" data-screen="ticket">Ticket</button>
      </div>
    </div>`;
  }

  private renderSeaView(): string {
    const s = this.store.state;
    return `<section class="hero-content">
      <div class="hero-left">
        <h2 class="hero-title">Cross the<br/>sea by train</h2>
        <p class="hero-sub">${s.from} to ${s.to}, over one long, low bridge.</p>
        <div class="hero-actions">
          <button type="button" class="btn-lime" data-screen="coach">Book a berth</button>
          <button type="button" class="btn-link-white" data-action="toggle-overview">
            ${s.showOverviewAngle ? 'Beside the engine' : 'See the train'}
          </button>
        </div>
      </div>
      <div class="train-picker" role="radiogroup" aria-label="Choose a daily train">
        <div class="train-picker-kicker">Leaves ${s.from}</div>
        ${TRAINS.map((t) => {
          const active = t.id === s.train.id;
          const displayTime = active ? s.departure : t.departs;
          return `<button type="button" class="train-row ${active ? 'is-active' : ''}" data-pick-train="${t.id}" role="radio" aria-checked="${active}">
            <div class="train-row-meta">
              ${
                active
                  ? `<strong>${t.name}</strong><span>On the sea bridge at ${t.bridgeTime}</span>`
                  : ''
              }
            </div>
            <div class="train-row-time">
              ${hourIconSvg(t.hourKey)}
              <span>${displayTime}</span>
            </div>
          </button>`;
        }).join('')}
      </div>
    </section>`;
  }

  private renderTrainView(): string {
    const s = this.store.state;
    const activeCoach = this.store.getCoach();
    const classAvail = this.store.getClassAvailability(s.classCode);
    const openDisabled = classAvail.status !== 'open';
    return `<section class="train-view-content">
      <h2 class="view-headline">Choose a coach</h2>
      <div class="class-cards" role="tablist" aria-label="Travel classes">
        ${CLASS_ORDER.map((cc) => {
          const spec = CLASS_SPECS[cc];
          const av = this.store.getClassAvailability(cc);
          const active = cc === s.classCode;
          const availLabel =
            av.status === 'open'
              ? `${av.free} free`
              : av.status === 'RAC'
                ? `RAC ${av.statusCount}`
                : `WL ${av.statusCount}`;
          const availClass =
            av.status === 'RAC' ? 'is-rac' : av.status === 'WL' ? 'is-wl' : '';
          return `<button type="button" class="class-card ${active ? 'is-active' : ''}" data-pick-class="${cc}" role="tab" aria-selected="${active}">
            <strong>${cc}</strong>
            <span class="cc-price">${formatINR(spec.totalFare)}</span>
            <span class="cc-avail ${availClass}">${availLabel}</span>
          </button>`;
        }).join('')}
      </div>
      <div class="train-actions">
        <button type="button" class="btn-lime" data-screen="berth">
          ${
            openDisabled
              ? `${classAvail.status} ${classAvail.statusCount} · Waitlist`
              : `Open ${activeCoach.label}`
          }
        </button>
        <button type="button" class="btn-link-white" data-screen="trip">Change the trip</button>
      </div>
      <div class="drag-hint">↔&nbsp; Drag along the train</div>
    </section>`;
  }

  private renderCoachView(): string {
    const s = this.store.state;
    const coach = this.store.getCoach();
    const cc = coach.classCode === 'PC' || coach.classCode === 'V1' ? 'SL' : coach.classCode;
    const spec = CLASS_SPECS[cc];
    const taken = s.availability[coach.id] ?? new Set<number>();
    const berths = getCoachBerths(cc);
    const chosenDefs = s.selectedBerths
      .map((n) => berths.find((b) => b.number === n))
      .filter((b): b is NonNullable<typeof b> => Boolean(b));
    const total = spec.totalFare * Math.max(1, s.selectedBerths.length);
    const first = chosenDefs[0];
    const freeCount = this.store.getFreeCount(coach.id);

    const summaryText =
      chosenDefs.length === 0
        ? 'Tap any free berth'
        : chosenDefs.length === 1
          ? `${chosenDefs[0].number} ${chosenDefs[0].kind}`
          : chosenDefs.map((b) => b.number).join(', ');

    return `<section class="berth-panel-wrap">
      <div class="berth-panel">
        <div class="bp-left">
          <div>
            <div class="bp-coach-head">
              <strong>${coach.label}</strong>
              <span>${spec.name}</span>
            </div>
            <p class="bp-hint">${
              s.suggestedOnOpen
                ? 'Picked for you. Tap another to change.'
                : `${freeCount} free, ${formatINR(spec.totalFare)} each. Tap a white berth.`
            }</p>
          </div>
          <div class="stepper" aria-label="Number of passengers">
            <button type="button" data-action="pax-minus" ${s.peopleCount <= 1 ? 'disabled' : ''}>−</button>
            <span>${s.peopleCount} ${s.peopleCount === 1 ? 'person' : 'people'}</span>
            <button type="button" data-action="pax-plus" ${s.peopleCount >= 6 ? 'disabled' : ''}>+</button>
          </div>
          <div class="bp-legend">
            <span class="bp-swatch"><i></i>Free</span>
            <span class="bp-swatch is-taken"><i></i>Taken</span>
            <span class="bp-swatch is-yours"><i></i>Yours</span>
          </div>
        </div>

        <div class="bp-matrix-scroll">
          ${renderHorizontalPlanHtml(cc, taken, s.selectedBerths)}
        </div>

        <div class="bp-vertical" id="bp-vertical-scroll">
          ${renderVerticalPlanHtml(cc, taken, s.selectedBerths)}
        </div>

        <div class="bp-right">
          <div class="bp-price">
            <strong>${formatINR(total)}</strong>
            <span>${summaryText}</span>
          </div>
          <div class="bp-actions">
            ${
              first
                ? `<button type="button" class="btn-link-dark" data-action="go-inside">View from ${first.number}</button>`
                : `<span></span>`
            }
            <button type="button" class="btn-lime" data-action="go-form" ${
              s.selectedBerths.length === 0 ? 'disabled' : ''
            }>Continue</button>
          </div>
        </div>
      </div>
    </section>`;
  }

  private renderInsideView(): string {
    const s = this.store.state;
    const coach = this.store.getCoach();
    const cc = coach.classCode === 'PC' || coach.classCode === 'V1' ? 'SL' : coach.classCode;
    const spec = CLASS_SPECS[cc];
    const bNum = s.selectedBerths[0] ?? 1;
    const b = getCoachBerths(cc).find((x) => x.number === bNum);
    const bayTitle = b ? formatBayTitle(cc, b.bayIndex) : 'Your bay';

    return `<section class="inside-content">
      <h2 class="inside-title">${bayTitle}</h2>
      <p class="inside-sub">${bNum} ${b?.kind ?? 'Berth'} &nbsp; ${formatINR(spec.totalFare)}</p>
      <div class="inside-actions">
        <button type="button" class="btn-lime" data-action="go-form">Continue</button>
        <button type="button" class="btn-link-white" data-screen="berth">Back up</button>
      </div>
      <div class="drag-hint">↔&nbsp; Drag to look around</div>
    </section>`;
  }

  private renderFormView(): string {
    const s = this.store.state;
    const coach = this.store.getCoach();
    const cc = coach.classCode === 'PC' || coach.classCode === 'V1' ? 'SL' : coach.classCode;
    const spec = CLASS_SPECS[cc];
    const berths = getCoachBerths(cc);
    const taken = s.availability[coach.id] ?? new Set<number>();
    const count = Math.max(1, s.passengers.length);
    const baseTotal = spec.baseFare * count;
    const resTotal = spec.reservationFee * count;
    const gstTotal = spec.gst * count;
    const grandTotal = spec.totalFare * count;

    return `<section class="form-layer">
      <form class="paper-form" id="passenger-form" novalidate>
        <div class="pf-top">
          <div class="pf-brand">
            <strong>TIDELINE</strong>
            <span>Passengers</span>
          </div>
          <button type="button" class="pf-close" data-screen="berth" aria-label="Back to coach">×</button>
        </div>

        <div class="pf-trip">
          <strong>${s.from} to ${s.to}</strong>
          ${s.train.number} ${s.train.name}, ${formatReadableDate(s.date)}, ${s.departure}<br/>
          ${spec.name}, coach ${coach.label}<br/>
          Held for you while you fill this in.
        </div>

        ${s.passengers
          .map((pax, idx) => {
            const b = berths.find((x) => x.number === pax.berthNumber);
            const ageVal = Number(pax.age);
            const isSeniorNonLower =
              !Number.isNaN(ageVal) &&
              ageVal >= 60 &&
              b &&
              b.kind !== 'Lower' &&
              b.kind !== 'Side lower' &&
              b.kind !== 'Window';
            const lowerOffer = isSeniorNonLower
              ? findFreeLowerBerth(coach, taken, s.selectedBerths)
              : null;

            return `<div class="pf-pax-card">
              <div class="pf-berth-badge">
                <strong>${pax.berthNumber}</strong>
                <span>${b?.kind ?? 'Berth'}</span>
              </div>
              <div class="pf-fields">
                <div class="pf-name-age">
                  <div>
                    <label class="field-label" for="pax-name-${idx}">Name, as on the ID</label>
                    <input class="field-input" id="pax-name-${idx}" type="text" value="${this.escapeAttr(
                      pax.name
                    )}" placeholder="Asha Menon" data-pax-idx="${idx}" data-pax-field="name" autocomplete="name" />
                    ${
                      s.formErrors[`${idx}-name`]
                        ? `<p class="field-error">${s.formErrors[`${idx}-name`]}</p>`
                        : ''
                    }
                  </div>
                  <div>
                    <label class="field-label" for="pax-age-${idx}">Age</label>
                    <input class="field-input" id="pax-age-${idx}" type="number" min="1" max="115" value="${this.escapeAttr(
                      pax.age
                    )}" placeholder="34" data-pax-idx="${idx}" data-pax-field="age" />
                    ${
                      s.formErrors[`${idx}-age`]
                        ? `<p class="field-error">${s.formErrors[`${idx}-age`]}</p>`
                        : ''
                    }
                  </div>
                </div>
                <div class="gender-seg" role="group" aria-label="Gender">
                  ${(['Female', 'Male', 'Other'] as Gender[])
                    .map(
                      (g) => `<button type="button" class="${
                        pax.gender === g ? 'is-active' : ''
                      }" data-pax-gender-idx="${idx}" data-pax-gender="${g}">${g}</button>`
                    )
                    .join('')}
                </div>
                ${
                  lowerOffer
                    ? `<div class="senior-offer">
                        <span>Free lower berth ${lowerOffer.number} available for comfort.</span>
                        <button type="button" data-swap-pax="${idx}" data-swap-berth="${lowerOffer.number}">Switch</button>
                      </div>`
                    : ''
                }
              </div>
            </div>`;
          })
          .join('')}

        <div class="pf-mobile">
          <span class="field-label" style="margin:0;">Mobile</span>
          <div>
            <div class="pf-mobile-wrap">
              <span>+91</span>
              <input class="field-input" id="pax-mobile" type="tel" inputmode="numeric" maxlength="12" value="${this.escapeAttr(
                s.mobile
              )}" placeholder="98765 43210" data-mobile-input="1" />
            </div>
            ${s.formErrors.mobile ? `<p class="field-error">${s.formErrors.mobile}</p>` : ''}
          </div>
        </div>

        <div class="pf-fares">
          <div class="pf-fare-row">
            <span>Fare, ${count} ${count === 1 ? 'person' : 'people'}</span>
            <strong>${formatINR(baseTotal)}</strong>
          </div>
          <div class="pf-fare-row">
            <span>Reservation</span>
            <strong>${formatINR(resTotal)}</strong>
          </div>
          <div class="pf-fare-row">
            <span>GST, 5 %</span>
            <strong>${formatINR(gstTotal)}</strong>
          </div>
        </div>

        <div class="pf-perf">
          <div class="pf-total-bar">
            <div class="pf-total-price">
              <strong>${formatINR(grandTotal)}</strong>
              <span>${count} ${cc === 'CC' ? (count === 1 ? 'seat' : 'seats') : count === 1 ? 'berth' : 'berths'} in ${coach.label}</span>
            </div>
            <button type="submit" class="btn-lime">Book ticket</button>
            ${waveCutSvg('pf-wave-cut')}
          </div>
          <p class="pf-disclaimer">Sample train, no payment. Names stay on this device.</p>
        </div>
      </form>
    </section>`;
  }

  private renderTicketView(): string {
    const tk = this.store.state.activeTicket ?? this.store.ensureActiveTicket();
    const first = tk.passengers[0];
    const isFallback = !this.hooks.isWebGL();

    return `<section class="ticket-stage">
      <div class="ticket-outer">
        <div class="ticket-main-shell">
          <!-- Punched transparent rounded window showing the LIVE rolling 3D train behind it! -->
          <div class="ticket-window-frame">
            <div class="ticket-window-hole">
              ${
                isFallback
                  ? `<img class="ticket-fallback-view" src="screenshots/01-hero.jpg" alt="Tideline train crossing the sea bridge" />`
                  : ''
              }
            </div>
          </div>

          <div class="ticket-body">
            <div class="tk-head">
              <strong>TIDELINE</strong>
              <span>PNR ${tk.pnr}</span>
            </div>
            <div class="tk-route">
              <div class="tk-stop">
                <time>${tk.departs}</time>
                <strong>${tk.from}</strong>
              </div>
              <div class="tk-stop">
                <time>${tk.arrives}${tk.arrivesNextDay ? '<sup>+1</sup>' : ''}</time>
                <strong>${tk.to}</strong>
              </div>
            </div>
            <div class="tk-meta">
              <span class="tk-date">${dateDotIcon()} ${formatReadableDate(tk.date)}</span><br/>
              ${tk.trainNumber} ${tk.trainName}, ${tk.className},<br/>
              ${formatINR(tk.totalFare)}
            </div>
            <div class="tk-pax-list">
              ${tk.passengers
                .map(
                  (p) => `<div class="tk-pax-row">
                    <span>${p.name}</span>
                    <span>${p.age} ${p.gender[0]} &nbsp; ${tk.coachId} ${p.berthNumber} ${p.shortCode}</span>
                  </div>`
                )
                .join('')}
            </div>
            <div class="tk-foot">Sample ticket, not valid for travel.</div>
          </div>
        </div>

        <button type="button" class="ticket-stub ${tk.torn ? 'is-torn' : ''}" data-action="tear-stub" title="${
          tk.torn ? 'Stub torn' : 'Tap to tear off stub'
        }">
          ${waveCutSvg('tk-stub-wave')}
          <div>
            <div class="tk-stub-coach">${tk.coachId}</div>
            <div class="tk-stub-seat">${first?.berthNumber ?? ''}</div>
            <div class="tk-stub-type">${
              tk.passengers.length > 1 ? `+${tk.passengers.length - 1} more` : first?.kind ?? 'Berth'
            }</div>
            <div class="tk-stub-time">${tk.departs}</div>
          </div>
          <div>
            <div class="tk-stub-status">Confirmed</div>
            ${tk.torn ? '' : `<div class="tk-stub-hint">Tap to tear</div>`}
          </div>
        </button>
      </div>

      <div class="ticket-actions">
        <button type="button" class="btn-lime" data-action="save-ticket">Save as picture</button>
        <button type="button" class="btn-link-white" data-screen="coach" data-action="book-another">Another ticket</button>
      </div>
    </section>`;
  }

  private renderModals(): string {
    const s = this.store.state;
    if (this.tripModalOpen) {
      return `<div class="popover-backdrop" data-modal-close="trip">
        <form class="trip-popover" id="trip-edit-form">
          <h3>Change the trip</h3>
          <div class="popover-grid">
            <div>
              <label class="field-label" for="trip-from">From</label>
              <input class="field-input" id="trip-from" value="${this.escapeAttr(s.from)}" />
            </div>
            <div>
              <label class="field-label" for="trip-to">To</label>
              <input class="field-input" id="trip-to" value="${this.escapeAttr(s.to)}" />
            </div>
          </div>
          <div class="popover-grid">
            <div>
              <label class="field-label" for="trip-date">Date</label>
              <input class="field-input" id="trip-date" type="date" value="${this.escapeAttr(s.date)}" />
            </div>
            <div>
              <label class="field-label" for="trip-pax">Passengers</label>
              <select class="field-input" id="trip-pax">
                ${[1, 2, 3, 4, 5, 6]
                  .map((n) => `<option value="${n}" ${n === s.peopleCount ? 'selected' : ''}>${n} ${n === 1 ? 'person' : 'people'}</option>`)
                  .join('')}
              </select>
            </div>
          </div>
          <div style="display:flex; justify-content:flex-end; gap:14px; margin-top:16px;">
            <button type="button" class="btn-link-dark" data-action="close-modals">Cancel</button>
            <button type="submit" class="btn-lime">Update trip</button>
          </div>
        </form>
      </div>`;
    }

    if (this.savedModalOpen) {
      return `<div class="popover-backdrop" data-modal-close="saved">
        <div class="trip-popover">
          <h3>Saved sample tickets</h3>
          ${
            s.savedTickets.length === 0
              ? `<p style="font-size:0.9rem; color:var(--ink-muted); margin:0 0 18px;">No tickets yet. Pick a coach and berth to book your first sample crossing.</p>`
              : `<div class="saved-list">${s.savedTickets
                  .map(
                    (t) => `<button type="button" class="saved-item" data-view-pnr="${t.pnr}">
                      <div>
                        <strong style="display:block; font-family:var(--font-display); font-size:1.15rem;">${t.from} → ${t.to}</strong>
                        <span style="font-size:0.78rem; color:var(--ink-muted);">${t.trainNumber} · ${formatReadableDate(t.date)} · ${t.coachId}</span>
                      </div>
                      <strong style="font-family:var(--font-display); font-size:1.1rem;">${t.pnr}</strong>
                    </button>`
                  )
                  .join('')}</div>`
          }
          <div style="display:flex; justify-content:flex-end;">
            <button type="button" class="btn-lime" data-action="close-modals">Close</button>
          </div>
        </div>
      </div>`;
    }

    return '';
  }

  private escapeAttr(str: string): string {
    return str.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
  }

  public render(reason = ''): void {
    // Preserve active text input focus & cursor position while typing in passenger form!
    if (reason === 'formInput') {
      return;
    }

    const activeEl = document.activeElement as HTMLElement | null;
    this.lastFocusedInputId = activeEl?.id || null;

    const vertEl = document.getElementById('bp-vertical-scroll');
    if (vertEl) this.lastVerticalScrollTop = vertEl.scrollTop;

    const s = this.store.state;
    this.updateFallbackBackdrop();

    this.scrimBottom.classList.toggle('is-soft', s.view === 'coach' || s.view === 'form');
    this.scrimBottom.classList.toggle('is-hidden', s.view === 'ticket');

    let body = '';
    switch (s.view) {
      case 'sea':
        body = this.renderSeaView();
        break;
      case 'train':
        body = this.renderTrainView();
        break;
      case 'coach':
        body = this.renderCoachView();
        break;
      case 'inside':
        body = this.renderInsideView();
        break;
      case 'form':
        body = this.renderFormView();
        break;
      case 'ticket':
        body = this.renderTicketView();
        break;
    }

    this.root.innerHTML = `${this.renderTopBar()}${body}${this.renderProgressRail()}${this.renderModals()}`;
    this.bindEvents();

    // Restore vertical scroll position on mobile berth plan & wire live camera scrub sync!
    const nextVert = document.getElementById('bp-vertical-scroll');
    if (nextVert) {
      nextVert.scrollTop = reason === 'openCoach' ? nextVert.scrollHeight * 0.4 : this.lastVerticalScrollTop;
      nextVert.addEventListener('scroll', () => {
        const maxScroll = Math.max(1, nextVert.scrollHeight - nextVert.clientHeight);
        this.hooks.onMobileCoachScroll(nextVert.scrollTop / maxScroll);
      });
    }

    if (this.lastFocusedInputId && (reason === 'seniorCheck' || reason === 'gender')) {
      const target = document.getElementById(this.lastFocusedInputId) as HTMLInputElement | null;
      target?.focus();
    }
  }

  private bindEvents(): void {
    // Unified setview() wiring for every [data-screen] navigation/action button
    this.root.querySelectorAll<HTMLElement>('[data-screen]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const screen = btn.dataset.screen;
        if (!screen) return;
        if (btn.dataset.openCoach) {
          this.store.openCoach(btn.dataset.openCoach);
          return;
        }
        if (btn.dataset.action === 'book-another') {
          this.store.bookAnother();
          return;
        }
        this.store.setview(screen);
      });
    });

    // Train hour selection (updates state.departure in sync)
    this.root.querySelectorAll<HTMLElement>('[data-pick-train]').forEach((btn) => {
      btn.addEventListener('click', () => this.store.setTrain(btn.dataset.pickTrain!));
    });

    // Class cards
    this.root.querySelectorAll<HTMLElement>('[data-pick-class]').forEach((btn) => {
      btn.addEventListener('click', () =>
        this.store.selectClass(btn.dataset.pickClass as any)
      );
    });

    // Berth chips
    this.root.querySelectorAll<HTMLElement>('[data-berth]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const num = Number(btn.dataset.berth);
        this.store.toggleBerth(num);
      });
    });

    // Common actions (skip buttons already routed via data-screen to avoid double firing)
    this.root.querySelectorAll<HTMLElement>('[data-action]').forEach((btn) => {
      if (btn.dataset.screen) return;
      btn.addEventListener('click', () => {
        const act = btn.dataset.action;
        if (act === 'toggle-overview') this.store.toggleOverviewAngle();
        else if (act === 'pax-minus') this.store.setPeopleCount(this.store.state.peopleCount - 1);
        else if (act === 'pax-plus') this.store.setPeopleCount(this.store.state.peopleCount + 1);
        else if (act === 'go-inside') this.store.setview('inside');
        else if (act === 'go-form') this.store.setview('form');
        else if (act === 'tear-stub') this.store.tearTicketStub();
        else if (act === 'close-modals') {
          this.tripModalOpen = false;
          this.savedModalOpen = false;
          this.render('modal');
        } else if (act === 'save-ticket' && this.store.state.activeTicket) {
          const snap = this.hooks.captureFrame();
          downloadTicketAsPng(this.store.state.activeTicket, snap).then(() => {
            this.store.toast('Ticket picture saved!');
          });
        }
      });
    });

    // Modal backdrop close
    this.root.querySelectorAll<HTMLElement>('[data-modal-close]').forEach((bd) => {
      bd.addEventListener('click', (e) => {
        if (e.target === bd) {
          this.tripModalOpen = false;
          this.savedModalOpen = false;
          this.render('modal');
        }
      });
    });

    // Saved tickets view
    this.root.querySelectorAll<HTMLElement>('[data-view-pnr]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.savedModalOpen = false;
        this.store.viewSavedTicket(btn.dataset.viewPnr!);
      });
    });

    // Trip edit form submit
    const tripForm = document.getElementById('trip-edit-form');
    if (tripForm) {
      tripForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const from = (document.getElementById('trip-from') as HTMLInputElement).value;
        const to = (document.getElementById('trip-to') as HTMLInputElement).value;
        const date = (document.getElementById('trip-date') as HTMLInputElement).value;
        const pax = Number((document.getElementById('trip-pax') as HTMLSelectElement).value);
        this.tripModalOpen = false;
        this.store.updateTripDetails(from, to, date, pax);
      });
    }

    // Passenger form inputs (keep smooth typing without destroying focus!)
    this.root.querySelectorAll<HTMLInputElement>('[data-pax-field]').forEach((input) => {
      input.addEventListener('input', () => {
        const idx = Number(input.dataset.paxIdx);
        const field = input.dataset.paxField as 'name' | 'age';
        this.store.updatePassengerField(idx, field, input.value);
        // Re-render only when age crosses 60 threshold so senior lower-berth offer appears live!
        if (field === 'age') {
          const val = Number(input.value);
          if (val === 60 || (val >= 60 && !this.root.querySelector('.senior-offer'))) {
            this.render('seniorCheck');
          }
        }
      });
    });

    this.root.querySelectorAll<HTMLElement>('[data-pax-gender]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.dataset.paxGenderIdx);
        this.store.updatePassengerField(idx, 'gender', btn.dataset.paxGender!);
        this.render('gender');
      });
    });

    this.root.querySelectorAll<HTMLElement>('[data-swap-berth]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.store.swapBerthForPassenger(
          Number(btn.dataset.swapPax),
          Number(btn.dataset.swapBerth)
        );
      });
    });

    const mob = this.root.querySelector<HTMLInputElement>('[data-mobile-input]');
    if (mob) {
      mob.addEventListener('input', () => {
        this.store.updateMobile(mob.value);
      });
    }

    const paxForm = document.getElementById('passenger-form');
    if (paxForm) {
      paxForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const firstErrId = this.store.validateAndBook();
        if (firstErrId) {
          const el = document.getElementById(firstErrId);
          el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
          el?.focus();
        }
      });
    }
  }
}
