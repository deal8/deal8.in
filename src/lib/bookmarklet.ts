/**
 * Generates a compact, CSP-safe inline JavaScript bookmarklet that extracts
 * product title, image, deal price, MRP, and clean URL directly from the
 * user's active Amazon / Flipkart / Myntra / Ajio / Nykaa browser tab.
 */
export function buildBookmarkletCode(origin: string = "https://deal8.in"): string {
  const safeOrigin = origin.replace(/\/+$/, "");

  const script = `(function(){try{
var d=document,l=location.href,h=location.hostname.toLowerCase();
function txt(s){var e=d.querySelector(s);return e?(e.innerText||e.textContent||'').trim():'';}
function num(s){var m=(s||'').replace(/,/g,'').match(/\\d{2,7}/);return m?m[0]:'';}
var t='';
if(h.includes('amazon.'))t=txt('#productTitle');
if(!t)t=(d.querySelector('meta[property="og:title"]')||{}).content||d.title||'';
t=t.replace(/\\s*[:|-]\\s*(Amazon\\.in|Flipkart\\.com|Myntra|Ajio|Nykaa).*$/i,'').trim().slice(0,120);
var img='';
if(h.includes('amazon.')){var ai=d.querySelector('#landingImage,#imgBlkFront');if(ai)img=ai.getAttribute('data-old-hires')||ai.src||'';}
if(!img&&h.includes('myntra.')){var mg=d.querySelector('.image-grid-image');if(mg&&mg.style&&mg.style.backgroundImage){var bm=mg.style.backgroundImage.match(/url\\(["']?([^"')]+)["']?\\)/);if(bm)img=bm[1];}}
if(!img){var og=(d.querySelector('meta[property="og:image"]')||{}).content||'';if(og&&!/logo|favicon|sprite/i.test(og))img=og;}
if(!img){var imgs=[].slice.call(d.images).filter(function(i){return i.naturalWidth>=200&&!/logo|sprite|icon/i.test(i.src);});if(imgs[0])img=imgs[0].src;}
var dp='',mrp='';
if(h.includes('amazon.')){dp=num(txt('.a-price .a-price-whole'));mrp=num(txt('.a-text-price .a-offscreen'));}
else if(h.includes('flipkart.')){dp=num(txt('.Nx9bqj._4b5DiR,.Nx9bqj,._30jeq3'));mrp=num(txt('.yRaY8j.A6\\+E6v,.yRaY8j,._3I9_wc'));}
else if(h.includes('myntra.')){dp=num(txt('.pdp-price strong'));mrp=num(txt('.pdp-mrp s'));}
if(!dp){var pm=(d.body.innerText||'').slice(0,4000).match(/₹\\s*([\\d,]{2,7})/);if(pm)dp=pm[1].replace(/,/g,'');}
var u=new URL(l);['tag','ref','ref_','utm_source','utm_medium','utm_campaign','pf_rd_r','pf_rd_p'].forEach(function(k){u.searchParams.delete(k);});
var q=new URLSearchParams({quick_add:'1',title:t,url:u.toString().slice(0,300),img:img.slice(0,300),dp:dp,mrp:mrp});
window.open('${safeOrigin}/admin?'+q.toString(),'_blank');
}catch(e){alert('deal8.in grab error: '+e.message);}})();`;

  return `javascript:${script.replace(/\n+/g, "")}`;
}
