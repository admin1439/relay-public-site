/* Deployment settings for the public site. Edit when publishing; no secrets belong here.
   - apiBase:  where the demo-request service runs ('' = same origin as this site).
   - appUrl:   the Relay application's sign-in page (the "Log in" links; '' hides them).
   - demoRequests: false when no demo-request service is deployed; the form then says so and sends nothing. */
window.RELAY_SITE = Object.assign({
  apiBase: '',
  appUrl: '',
  demoRequests: false,
}, window.RELAY_SITE || {});
