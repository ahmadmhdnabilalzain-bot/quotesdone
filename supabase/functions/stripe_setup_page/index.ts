// stripe_setup_page - serves the private Stripe key-entry form (public GET). The form posts keys to stripe_setup (token-gated).
// The key the form sends is the runtime's own SUPABASE_ANON_KEY, which Supabase injects as the project's
// sb_publishable_ 'default' key (sha256 compared with the api-keys listing, 27 Oct 2026). It used to be the
// legacy anon JWT, hardcoded here: that JWT is signed with the leaked HS256 secret and must stop being sent
// before the secret can be revoked (docs/reports/security/SECURITY_HARDENING_27_OCT.md item 3, A3).
// scripts/checks/no_source_file_hardcodes_a_legacy_supabase_key.test.mjs fails if a literal comes back.
const ANON = Deno.env.get('SUPABASE_ANON_KEY') || '';
const FN=`${Deno.env.get('SUPABASE_URL')}/functions/v1/stripe_setup`;
const HTML=`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Stripe setup — QuotesDone</title>
<style>body{font-family:Montserrat,-apple-system,Segoe UI,Roboto,Arial,sans-serif;background:#f4f6f8;color:#10151c;margin:0}.w{max-width:520px;margin:0 auto;padding:24px 16px}.c{border:1px solid rgba(16,21,28,.18);border-radius:14px;padding:22px}h1{font-size:20px;margin:0 0 6px}.lg{font-size:18px;margin-bottom:10px}.m{opacity:.7;font-size:13px}label{display:block;font-weight:600;font-size:13px;margin:14px 0 4px}input{width:100%;box-sizing:border-box;padding:11px 12px;border:1px solid rgba(16,21,28,.35);border-radius:9px;font-size:14px;background:#f4f6f8;color:#10151c;font-family:inherit}button{background:#10151c;color:#f4f6f8;border:0;border-radius:9px;padding:12px 18px;font-weight:700;font-size:14px;cursor:pointer;margin-top:16px;font-family:inherit}button.s{background:transparent;color:#10151c;border:1px solid rgba(16,21,28,.35)}#o{margin-top:14px;font-size:13px;white-space:pre-wrap;line-height:1.6}.ok{color:#0a7d68}.err{color:#b42318}@media (prefers-color-scheme:dark){body{background:#10151c;color:#f4f6f8}.c{border-color:rgba(244,246,248,.22)}input{background:#10151c;color:#f4f6f8;border-color:rgba(244,246,248,.4)}button{background:#f4f6f8;color:#10151c}button.s{background:transparent;color:#f4f6f8;border-color:rgba(244,246,248,.4)}}</style></head>
<body><div class="w"><div class="c"><div class="lg"><span style="font-weight:700">Quotes</span><span style="font-weight:300">Done</span></div><h1>Stripe live keys</h1>
<div class="m">Paste your keys from Stripe Dashboard &rarr; Developers &rarr; API keys. Stored securely server-side; never shown back. Use <b>Live</b> keys (sk_live_ / pk_live_). Add <code>?t=YOUR_TOKEN</code> to the URL.</div>
<label>Secret key (sk_live_...)</label><input id="sk" type="password" autocomplete="off" placeholder="sk_live_...">
<label>Publishable key (pk_live_..., optional)</label><input id="pk" type="password" autocomplete="off" placeholder="pk_live_...">
<label>Webhook signing secret (whsec_..., optional)</label><input id="wh" type="password" autocomplete="off" placeholder="whsec_...">
<button id="save">Save keys</button> <button id="chk" class="s">Check status</button>
<div id="o"></div></div></div>
<script>
var FN=${JSON.stringify(FN)},A=${JSON.stringify(ANON)};
function tok(){return new URLSearchParams(location.search).get('t')||'';}
async function call(p){var r=await fetch(FN,{method:'POST',headers:{'Authorization':'Bearer '+A,'apikey':A,'Content-Type':'application/json'},body:JSON.stringify(Object.assign({token:tok()},p))});return r.json();}
function show(j){var o=document.getElementById('o');if(!j||j.ok===false){o.innerHTML="<span class='err'>"+((j&&j.error)||'Error')+"</span>";return;}var L=[];if(j.saved)L.push("<span class='ok'>Saved: "+j.saved.join(', ')+"</span>");if(j.warnings&&j.warnings.length)L.push("<span class='err'>"+j.warnings.join('<br>')+"</span>");if(j.key_mode)L.push('Key mode: <b>'+j.key_mode+'</b>');if(j.charges_enabled!=null)L.push('Live charges enabled: <b>'+j.charges_enabled+'</b>');if(j.payouts_enabled!=null)L.push('Payouts enabled: <b>'+j.payouts_enabled+'</b>');if(j.country)L.push('Country: '+j.country+' '+((j.default_currency||'').toUpperCase()));o.innerHTML=L.join('<br>');}
document.getElementById('save').onclick=async function(){this.disabled=true;this.textContent='Saving...';show(await call({action:'save',sk:document.getElementById('sk').value,pk:document.getElementById('pk').value,whsec:document.getElementById('wh').value}));this.disabled=false;this.textContent='Save keys';};
document.getElementById('chk').onclick=async function(){show(await call({action:'status'}));};
</script></body></html>`;
Deno.serve(()=> new Response(HTML,{ headers:{ 'Content-Type':'text/html; charset=utf-8' } }));
