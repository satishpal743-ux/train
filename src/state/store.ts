import {
  CLASS_SPECS,
  COACH_DEFS,
  type CoachDefinition,
  defaultTravelDate,
  type Gender,
  generateAvailability,
  generatePNR,
  getCoachBerths,
  suggestBerths,
  type TrainClassCode,
  type TrainSchedule,
  TRAINS,
  type ViewMode,
} from '../data/trainData';

export interface PassengerEntry {
  berthNumber: number;
  name: string;
  age: string;
  gender: Gender;
}

export interface BookedTicket {
  pnr: string;
  from: string;
  to: string;
  date: string;
  trainId: string;
  trainNumber: string;
  trainName: string;
  departs: string;
  arrives: string;
  arrivesNextDay: boolean;
  classCode: TrainClassCode;
  className: string;
  coachId: string;
  totalFare: number;
  mobile: string;
  passengers: {
    berthNumber: number;
    kind: string;
    shortCode: string;
    name: string;
    age: string;
    gender: Gender;
  }[];
  createdAt: number;
  torn?: boolean;
}

export interface TripState {
  from: string;
  to: string;
  date: string;
  departure: string;
  train: TrainSchedule;
  classCode: TrainClassCode;
  coachId: string;
  peopleCount: number;
  selectedBerths: number[];
  passengers: PassengerEntry[];
  mobile: string;
  view: ViewMode;
  availability: Record<string, Set<number>>;
  suggestedOnOpen: boolean;
  showOverviewAngle: boolean;
  activeTicket: BookedTicket | null;
  savedTickets: BookedTicket[];
  formErrors: Record<string, string>;
}

type Listener = (state: TripState, reason: string) => void;

const STORAGE_KEY = 'tideline_saved_tickets_v1';

function loadSavedTickets(): BookedTicket[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function persistSavedTickets(tickets: BookedTicket[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(tickets.slice(0, 12)));
  } catch {
    // ignore storage quota errors
  }
}

export class TripStore {
  public state: TripState;
  private listeners = new Set<Listener>();
  private toastListeners = new Set<(msg: string) => void>();

  constructor() {
    const defaultTrain = TRAINS[0];
    const defaultDate = defaultTravelDate();
    const saved = loadSavedTickets();
    this.state = {
      from: 'Chennai Egmore',
      to: 'Rameswaram',
      date: defaultDate,
      departure: defaultTrain.departs,
      train: defaultTrain,
      classCode: 'SL',
      coachId: 'S2',
      peopleCount: 1,
      selectedBerths: [],
      passengers: [],
      mobile: '',
      view: 'sea',
      availability: generateAvailability(defaultTrain, defaultDate),
      suggestedOnOpen: false,
      showOverviewAngle: false,
      activeTicket: null,
      savedTickets: saved,
      formErrors: {},
    };
  }

  public subscribe(fn: Listener): () => void {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  public onToast(fn: (msg: string) => void): () => void {
    this.toastListeners.add(fn);
    return () => this.toastListeners.delete(fn);
  }

  public toast(message: string): void {
    this.toastListeners.forEach((fn) => fn(message));
  }

  private emit(reason: string): void {
    this.listeners.forEach((fn) => fn(this.state, reason));
  }

  public getCoach(id: string = this.state.coachId): CoachDefinition {
    return COACH_DEFS.find((c) => c.id === id) ?? COACH_DEFS[10];
  }

  public getFreeCount(coachId: string): number {
    const coach = this.getCoach(coachId);
    if (!coach.bookable || coach.classCode === 'PC' || coach.classCode === 'V1') return 0;
    const total = CLASS_SPECS[coach.classCode].totalBerths;
    const taken = this.state.availability[coachId]?.size ?? 0;
    return Math.max(0, total - taken);
  }

  public getClassAvailability(classCode: TrainClassCode): {
    free: number;
    status: 'open' | 'RAC' | 'WL';
    statusCount: number;
  } {
    const override = this.state.train.fullOverrides[classCode];
    if (override) {
      return { free: 0, status: override.status, statusCount: override.count };
    }
    const free = COACH_DEFS.filter((c) => c.bookable && c.classCode === classCode).reduce(
      (sum, c) => sum + this.getFreeCount(c.id),
      0
    );
    return { free, status: free > 0 ? 'open' : 'WL', statusCount: free > 0 ? free : 2 };
  }

  public getBestCoachForClass(classCode: TrainClassCode): CoachDefinition {
    const coaches = COACH_DEFS.filter((c) => c.bookable && c.classCode === classCode);
    if (coaches.length === 0) return COACH_DEFS[10];
    // Prefer the coach with most free berths (S2 on SL, B1 on 3A, A1 on 2A, H1 on 1A, C1 on CC)
    let best = coaches[0];
    let bestFree = -1;
    for (const c of coaches) {
      const free = this.getFreeCount(c.id);
      if (free > bestFree) {
        bestFree = free;
        best = c;
      }
    }
    return best;
  }

  public setTrain(trainId: string): void {
    const next = TRAINS.find((t) => t.id === trainId);
    if (!next || next.id === this.state.train.id) return;
    const hadBerths = this.state.selectedBerths.length > 0;
    this.state.train = next;
    this.state.departure = next.departs;
    if (this.state.activeTicket && !this.state.savedTickets.includes(this.state.activeTicket)) {
      this.state.activeTicket = null;
    }
    this.state.availability = generateAvailability(next, this.state.date);
    this.state.selectedBerths = [];
    this.state.passengers = [];
    this.state.suggestedOnOpen = false;
    this.state.formErrors = {};
    if (hadBerths) {
      this.toast(`Switched to ${next.number} ${next.name}. Previous berth choice released.`);
    }
    this.emit('train');
  }

  public updateTripDetails(from: string, to: string, date: string, peopleCount: number): void {
    this.state.from = from.trim() || 'Chennai Egmore';
    this.state.to = to.trim() || 'Rameswaram';
    const clampedPeople = Math.max(1, Math.min(6, peopleCount));
    const dateChanged = date !== this.state.date && Boolean(date);
    if (dateChanged) {
      this.state.date = date;
      this.state.availability = generateAvailability(this.state.train, date);
      this.state.selectedBerths = [];
      this.state.passengers = [];
    }
    this.state.peopleCount = clampedPeople;
    if (this.state.selectedBerths.length > clampedPeople) {
      this.state.selectedBerths = this.state.selectedBerths.slice(0, clampedPeople);
    }
    this.emit('tripDetails');
  }

  public setView(view: ViewMode): void {
    this.state.view = view;
    if (view !== 'sea') this.state.showOverviewAngle = false;
    this.emit('view');
  }

  public setview(screen: string): void {
    const key = String(screen || '').trim().toLowerCase();
    switch (key) {
      case 'trip':
      case 'sea':
        this.setView('sea');
        return;
      case 'coach':
      case 'train':
        this.setView('train');
        return;
      case 'berth':
        this.openCoach(this.getSafeBookableCoach().id);
        return;
      case 'inside': {
        const coach = this.getSafeBookableCoach();
        this.state.coachId = coach.id;
        this.state.classCode = coach.classCode as TrainClassCode;
        if (this.state.selectedBerths.length === 0) {
          const taken = this.state.availability[coach.id] ?? new Set<number>();
          const suggestions = suggestBerths(coach, taken, this.state.peopleCount);
          if (suggestions.length > 0) this.state.selectedBerths = suggestions;
        }
        this.syncPassengersWithBerths();
        this.setView('inside');
        return;
      }
      case 'passengers':
      case 'form': {
        const coach = this.getSafeBookableCoach();
        this.state.coachId = coach.id;
        this.state.classCode = coach.classCode as TrainClassCode;
        if (this.state.selectedBerths.length === 0) {
          const taken = this.state.availability[coach.id] ?? new Set<number>();
          const suggestions = suggestBerths(coach, taken, this.state.peopleCount);
          if (suggestions.length > 0) this.state.selectedBerths = suggestions;
        }
        this.syncPassengersWithBerths();
        this.state.formErrors = {};
        this.setView('form');
        return;
      }
      case 'ticket':
        this.ensureActiveTicket();
        this.setView('ticket');
        return;
      default:
        this.setView('sea');
        return;
    }
  }

  private getSafeBookableCoach(): CoachDefinition {
    const current = this.getCoach(this.state.coachId);
    if (current.bookable && current.classCode !== 'PC' && current.classCode !== 'V1') {
      return current;
    }
    return this.getBestCoachForClass(this.state.classCode);
  }

  public ensureActiveTicket(): BookedTicket {
    if (this.state.activeTicket) {
      return this.state.activeTicket;
    }
    if (this.state.savedTickets.length > 0) {
      this.state.activeTicket = this.state.savedTickets[0];
      return this.state.activeTicket;
    }
    const coach = this.getSafeBookableCoach();
    const cc = coach.classCode as TrainClassCode;
    const spec = CLASS_SPECS[cc];
    const berthDefs = getCoachBerths(cc);
    const taken = this.state.availability[coach.id] ?? new Set<number>();
    const chosen =
      this.state.selectedBerths.length > 0
        ? this.state.selectedBerths
        : suggestBerths(coach, taken, this.state.peopleCount);
    const berthNumbers = chosen.length > 0 ? chosen : [berthDefs[0]?.number ?? 1];

    const preview: BookedTicket = {
      pnr: generatePNR(),
      from: this.state.from,
      to: this.state.to,
      date: this.state.date,
      trainId: this.state.train.id,
      trainNumber: this.state.train.number,
      trainName: this.state.train.name,
      departs: this.state.departure,
      arrives: this.state.train.arrives,
      arrivesNextDay: this.state.train.arrivesNextDay,
      classCode: cc,
      className: spec.name,
      coachId: coach.id,
      totalFare: spec.totalFare * berthNumbers.length,
      mobile: this.state.mobile.replace(/\D/g, '').slice(-10),
      passengers: berthNumbers.map((num, idx) => {
        const b = berthDefs.find((d) => d.number === num);
        const p = this.state.passengers[idx];
        return {
          berthNumber: num,
          kind: b?.kind ?? 'Berth',
          shortCode: b?.shortCode ?? 'LB',
          name: p?.name.trim() || 'Passenger',
          age: p?.age.trim() || '34',
          gender: p?.gender ?? 'Female',
        };
      }),
      createdAt: Date.now(),
      torn: false,
    };
    this.state.activeTicket = preview;
    return preview;
  }

  public toggleOverviewAngle(): void {
    if (this.state.view !== 'sea') return;
    this.state.showOverviewAngle = !this.state.showOverviewAngle;
    this.emit('overview');
  }

  public selectClass(classCode: TrainClassCode): void {
    this.state.classCode = classCode;
    const best = this.getBestCoachForClass(classCode);
    this.state.coachId = best.id;
    this.emit('class');
  }

  public openCoach(coachId?: string): void {
    const target = coachId ? this.getCoach(coachId) : this.getCoach(this.state.coachId);
    if (!target.bookable || target.classCode === 'PC' || target.classCode === 'V1') return;

    const changedCoach = target.id !== this.state.coachId;
    this.state.coachId = target.id;
    this.state.classCode = target.classCode;
    this.state.view = 'coach';

    if (changedCoach) {
      this.state.selectedBerths = [];
      this.state.passengers = [];
      this.state.suggestedOnOpen = false;
    }

    const taken = this.state.availability[target.id] ?? new Set();
    // Auto-suggest right away so nobody has to search!
    if (this.state.selectedBerths.length === 0) {
      const suggestions = suggestBerths(target, taken, this.state.peopleCount);
      if (suggestions.length > 0) {
        this.state.selectedBerths = suggestions;
        this.state.suggestedOnOpen = true;
      }
    }
    this.syncPassengersWithBerths();
    this.emit('openCoach');
  }

  public setPeopleCount(count: number): void {
    const clamped = Math.max(1, Math.min(6, count));
    if (clamped === this.state.peopleCount) return;
    this.state.peopleCount = clamped;
    const coach = this.getCoach();
    const taken = this.state.availability[coach.id] ?? new Set();

    if (this.state.selectedBerths.length > clamped) {
      this.state.selectedBerths = this.state.selectedBerths.slice(0, clamped);
    } else if (this.state.selectedBerths.length < clamped && this.state.view !== 'sea') {
      const extras = suggestBerths(
        coach,
        new Set([...taken, ...this.state.selectedBerths]),
        clamped - this.state.selectedBerths.length
      );
      this.state.selectedBerths = [...this.state.selectedBerths, ...extras].sort((a, b) => a - b);
    }
    this.syncPassengersWithBerths();
    this.emit('peopleCount');
  }

  public toggleBerth(berthNumber: number): void {
    const coach = this.getCoach();
    if (!coach.bookable || coach.classCode === 'PC' || coach.classCode === 'V1') return;
    const taken = this.state.availability[coach.id];
    if (taken?.has(berthNumber)) return;

    this.state.suggestedOnOpen = false;
    const existing = this.state.selectedBerths.indexOf(berthNumber);
    if (existing !== -1) {
      // Allow deselecting when picking multiple or keep responsive
      this.state.selectedBerths = this.state.selectedBerths.filter((n) => n !== berthNumber);
    } else if (this.state.peopleCount === 1) {
      // Effortless single-passenger swap!
      this.state.selectedBerths = [berthNumber];
    } else if (this.state.selectedBerths.length < this.state.peopleCount) {
      this.state.selectedBerths = [...this.state.selectedBerths, berthNumber].sort((a, b) => a - b);
    } else {
      // Replace oldest selection so tapping always feels live
      const next = [...this.state.selectedBerths.slice(1), berthNumber].sort((a, b) => a - b);
      this.state.selectedBerths = next;
    }

    this.syncPassengersWithBerths();
    this.emit('berth');
  }

  public swapBerthForPassenger(index: number, newBerthNumber: number): void {
    const pax = this.state.passengers[index];
    if (!pax) return;
    const oldBerth = pax.berthNumber;
    const taken = this.state.availability[this.state.coachId];
    if (taken?.has(newBerthNumber)) return;
    this.state.selectedBerths = this.state.selectedBerths
      .map((n) => (n === oldBerth ? newBerthNumber : n))
      .sort((a, b) => a - b);
    pax.berthNumber = newBerthNumber;
    this.toast(`Swapped to lower berth ${newBerthNumber} for comfort.`);
    this.emit('berthSwap');
  }

  private syncPassengersWithBerths(): void {
    const oldByBerth = new Map(this.state.passengers.map((p) => [p.berthNumber, p]));
    const fallbackList = [...this.state.passengers];
    this.state.passengers = this.state.selectedBerths.map((berthNumber, idx) => {
      const exact = oldByBerth.get(berthNumber);
      if (exact) return exact;
      const reuse = fallbackList[idx];
      if (reuse && !this.state.selectedBerths.includes(reuse.berthNumber)) {
        return { ...reuse, berthNumber };
      }
      return {
        berthNumber,
        name: '',
        age: '',
        gender: 'Female',
      };
    });
  }

  public openInside(): void {
    if (this.state.selectedBerths.length === 0) return;
    this.state.view = 'inside';
    this.emit('inside');
  }

  public openForm(): void {
    if (this.state.selectedBerths.length === 0) {
      this.toast('Pick at least one free berth to continue.');
      return;
    }
    this.syncPassengersWithBerths();
    this.state.formErrors = {};
    this.state.view = 'form';
    this.emit('form');
  }

  public updatePassengerField(
    index: number,
    field: 'name' | 'age' | 'gender',
    value: string
  ): void {
    const pax = this.state.passengers[index];
    if (!pax) return;
    if (field === 'gender') {
      pax.gender = value as Gender;
    } else {
      pax[field] = value;
    }
    delete this.state.formErrors[`${index}-${field}`];
    this.emit('formInput');
  }

  public updateMobile(value: string): void {
    this.state.mobile = value;
    delete this.state.formErrors.mobile;
    this.emit('formInput');
  }

  public validateAndBook(): string | null {
    const errors: Record<string, string> = {};
    let firstErrorKey: string | null = null;

    this.state.passengers.forEach((p, idx) => {
      if (p.name.trim().length < 2) {
        errors[`${idx}-name`] = 'Please enter the passenger name as on ID.';
        firstErrorKey ??= `pax-name-${idx}`;
      }
      const ageNum = Number(p.age);
      if (!p.age.trim() || Number.isNaN(ageNum) || ageNum < 1 || ageNum > 115) {
        errors[`${idx}-age`] = 'Enter an age between 1 and 115.';
        firstErrorKey ??= `pax-age-${idx}`;
      }
    });

    const digits = this.state.mobile.replace(/\D/g, '');
    if (digits.length < 10) {
      errors.mobile = 'Please enter a 10-digit mobile number.';
      firstErrorKey ??= 'pax-mobile';
    }

    this.state.formErrors = errors;
    if (firstErrorKey) {
      this.emit('formError');
      return firstErrorKey;
    }

    const coach = this.getCoach();
    if (!coach.bookable || coach.classCode === 'PC' || coach.classCode === 'V1') return null;
    const spec = CLASS_SPECS[coach.classCode];
    const berthDefs = getCoachBerths(coach.classCode);

    // Mark booked berths as taken on this device
    const taken = this.state.availability[coach.id] ?? new Set();
    for (const num of this.state.selectedBerths) taken.add(num);
    this.state.availability[coach.id] = taken;

    const ticket: BookedTicket = {
      pnr: generatePNR(),
      from: this.state.from,
      to: this.state.to,
      date: this.state.date,
      trainId: this.state.train.id,
      trainNumber: this.state.train.number,
      trainName: this.state.train.name,
      departs: this.state.departure,
      arrives: this.state.train.arrives,
      arrivesNextDay: this.state.train.arrivesNextDay,
      classCode: coach.classCode,
      className: spec.name,
      coachId: coach.id,
      totalFare: spec.totalFare * this.state.passengers.length,
      mobile: digits.slice(-10),
      passengers: this.state.passengers.map((p) => {
        const b = berthDefs.find((d) => d.number === p.berthNumber);
        return {
          berthNumber: p.berthNumber,
          kind: b?.kind ?? 'Berth',
          shortCode: b?.shortCode ?? 'LB',
          name: p.name.trim(),
          age: p.age.trim(),
          gender: p.gender,
        };
      }),
      createdAt: Date.now(),
      torn: false,
    };

    this.state.activeTicket = ticket;
    this.state.savedTickets = [ticket, ...this.state.savedTickets];
    persistSavedTickets(this.state.savedTickets);
    this.setview('ticket');
    return null;
  }

  public tearTicketStub(): void {
    if (!this.state.activeTicket || this.state.activeTicket.torn) return;
    this.state.activeTicket.torn = true;
    this.emit('ticketTorn');
  }

  public viewSavedTicket(pnr: string): void {
    const found = this.state.savedTickets.find((t) => t.pnr === pnr);
    if (!found) return;
    this.state.activeTicket = found;
    this.state.view = 'ticket';
    this.emit('ticketView');
  }

  public bookAnother(): void {
    this.state.selectedBerths = [];
    this.state.passengers = [];
    this.state.formErrors = {};
    this.state.suggestedOnOpen = false;
    this.setview('coach');
  }

  /** Simulates another passenger booking a berth in real time (pseudocode part 5) */
  public simulateExternalBooking(): void {
    if (this.state.view !== 'coach') return;
    const coach = this.getCoach();
    if (!coach.bookable || coach.classCode === 'PC' || coach.classCode === 'V1') return;
    const taken = this.state.availability[coach.id];
    if (!taken) return;
    const free = getCoachBerths(coach.classCode).filter((b) => !taken.has(b.number));
    if (free.length <= 3) return;
    // Pick a free berth that is not currently selected so demo stays pleasant, rarely testing release
    const unchosen = free.filter((b) => !this.state.selectedBerths.includes(b.number));
    if (unchosen.length === 0) return;
    const target = unchosen[Math.floor(Math.random() * unchosen.length)];
    taken.add(target.number);
    this.toast(`Berth ${target.number} in ${coach.id} was just booked by another passenger.`);
    this.emit('externalBook');
  }
}
