// Older clients receive a permanent retirement status for the former X1 issuer.
Deno.serve(() => new Response(null, {
  status: 410,
  headers: { "Cache-Control": "no-store", "Access-Control-Allow-Origin": "https://arharif.github.io" },
}));
