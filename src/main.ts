import './styles.css';
import { SceneManager } from './scene/sceneManager';
import { TripStore } from './state/store';
import { AppUI } from './ui/appUI';

async function bootstrap() {
  const canvas = document.getElementById('scene-canvas') as HTMLCanvasElement;
  const labelsRoot = document.getElementById('world-labels') as HTMLElement;
  const uiRoot = document.getElementById('ui-root') as HTMLElement;
  const scrimBottom = document.getElementById('scrim-bottom') as HTMLElement;
  const fallbackEl = document.getElementById('fallback-backdrop') as HTMLElement;
  const toastRegion = document.getElementById('toast-region') as HTMLElement;

  const opening = document.getElementById('opening') as HTMLElement;
  const openingLine = document.getElementById('opening-line') as HTMLElement;
  const openingCaption = document.getElementById('opening-caption') as HTMLElement;

  const store = new TripStore();
  (window as unknown as { setview: (screen: string) => void }).setview = (screen: string) =>
    store.setview(screen);

  const sceneManager = new SceneManager(canvas, labelsRoot, store, {
    onCoachClick: (coachId) => store.openCoach(coachId),
    onBerthClick: (berthNum) => store.toggleBerth(berthNum),
  });

  const appUI = new AppUI(uiRoot, scrimBottom, fallbackEl, toastRegion, store, {
    onMobileCoachScroll: (norm) => sceneManager.setMobileCoachScroll(norm),
    captureFrame: () => sceneManager.captureFrameDataUrl(),
    isWebGL: () => sceneManager.isWebGLSupported,
  });

  store.subscribe((_, reason) => {
    sceneManager.syncFromStore(reason);
    appUI.render(reason);
  });

  // Render initial UI beneath opening waterline curtain
  appUI.render('init');

  // Load 3D world while growing the waterline smoothly across the white page
  await sceneManager.init((fraction, caption) => {
    openingLine.style.width = `${Math.round(fraction * 100)}%`;
    openingCaption.textContent = caption;
  });

  // Hold briefly so the crisp mirror reflection lands, then open along the waterline!
  await new Promise((r) => setTimeout(r, 420));
  sceneManager.startOpeningGlide();
  opening.classList.add('is-opening');

  setTimeout(() => {
    opening.classList.add('is-done');
  }, 1150);

  // Subtle live simulation: occasionally another traveler books a free berth
  setInterval(() => {
    store.simulateExternalBooking();
  }, 55000);
}

bootstrap();
