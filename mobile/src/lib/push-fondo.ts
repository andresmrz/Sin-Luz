// Loaded by index.js before the app: the background handler must exist even when Android starts
// the JS only to deliver a push (no screen is rendered then).
import { actualizarEnFondo } from './fondo';
import { firebase } from './push';

const fb = firebase();
if (fb) {
  fb.setBackgroundMessageHandler(fb.getMessaging(), async () => {
    await actualizarEnFondo();
  });
}
