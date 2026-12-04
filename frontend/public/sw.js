// Keep camera data, session history and private pages out of offline storage.
self.addEventListener("fetch", event => {
  if (event.request.mode !== "navigate") return;
  event.respondWith(fetch(event.request).catch(() => new Response(
    '<!doctype html><html lang="en"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Physio Coach offline</title><main style="max-width:32rem;margin:15vh auto;padding:24px;font:16px/1.5 system-ui;color:#253229"><h1>PC connection lost</h1><p>Connect to the same Wi-Fi as your PC and check that mobile mode is running.</p><a href="/">Try again</a></main></html>',
    { headers: { "Content-Type": "text/html; charset=utf-8" } }
  )));
});

