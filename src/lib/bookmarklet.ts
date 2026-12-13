/**
 * Generates a compact, CSP-safe inline JavaScript bookmarklet that extracts
 * product title, image, deal price, MRP, and real product highlights directly
 * from Amazon, Flipkart, Myntra, Ajio, or Nykaa DOM.
 */
export function buildBookmarkletCode(origin: string = "https://deal8.in"): string {
  const safeOrigin = origin.replace(/\/+$/, "");

  const script = `(function(){try{
var d=document,l=location.href,h=location.hostname.toLowerCase();
function txt(s){var e=d.querySelector(s);return e?(e.innerText||e.textContent||'').trim():'';}
function num(s){var c=(s||'').replace(/\\.\\d{2}\\b/g,'').replace(/,/g,'');var m=c.match(/\\d{2,7}/);return m?m[0]:'';}
function cleanT(s){return (s||'').replace(/^Buy\\s+/i,'').replace(/\\s+Online at Best Price.*$/i,'').replace(/\\s*[:|-]\\s*(Amazon\\.in|Flipkart\\.com|Myntra|Ajio|Nykaa).*$/i,'').replace(/\\s+/g,' ').trim().slice(0,120);}
var t='';
if(h.includes('amazon.'))t=txt('#productTitle');
else if(h.includes('flipkart.'))t=txt('span.VU-ZEz,h1.yhB1nd,span.B_NuCI');
else if(h.includes('myntra.'))t=(txt('.pdp-title')+' '+txt('.pdp-name')).trim();
if(!t)t=(d.querySelector('meta[property="og:title"]')||{}).content||d.title||'';
t=cleanT(t);
var img='';
if(h.includes('amazon.')){var ai=d.querySelector('#landingImage,#imgBlkFront');if(ai)img=ai.getAttribute('data-old-hires')||ai.src||'';}
else if(h.includes('myntra.')){var mg=d.querySelector('.image-grid-image');if(mg&&mg.style&&mg.style.backgroundImage){var bm=mg.style.backgroundImage.match(/url\\(["']?([^"')]+)["']?\\)/);if(bm)img=bm[1];}}
else if(h.includes('flipkart.')){var fi=d.querySelector('img.DByuf4,img._396cs4,img._2r_T1I');if(fi)img=fi.src||'';}
if(!img){var og=(d.querySelector('meta[property="og:image"]')||{}).content||'';if(og&&!/logo|favicon|sprite/i.test(og))img=og;}
if(!img){var imgs=[].slice.call(d.images).filter(function(i){return i.naturalWidth>=200&&!/logo|sprite|icon/i.test(i.src);});if(imgs[0])img=imgs[0].src;}
var dp='',mrp='';
if(h.includes('amazon.')){dp=num(txt('.a-price .a-price-whole'));mrp=num(txt('.a-text-price .a-offscreen'));}
else if(h.includes('flipkart.')){dp=num(txt('.Nx9bqj._4b5DiR,.Nx9bqj,._30jeq3'));mrp=num(txt('.yRaY8j.A6\\+E6v,.yRaY8j,._3I9_wc'));}
else if(h.includes('myntra.')){dp=num(txt('.pdp-price strong'));mrp=num(txt('.pdp-mrp s'));}
if(!dp){var pm=(d.body.innerText||'').slice(0,4000).match(/₹\\s*([\\d,]{2,7})/);if(pm)dp=pm[1].replace(/,/g,'');}
if(mrp&&dp&&Number(mrp)<Number(dp))mrp='';
var hl=[];
function addH(x){x=(x||'').replace(/\\s+/g,' ').trim();if(x.length>=8&&x.length<=120&&!/emi|bank offer|cashback|see more|make sure this fits|seller|delivery/i.test(x)&&hl.indexOf(x)===-1)hl.push(x);}
if(h.includes('amazon.')){[].slice.call(d.querySelectorAll('#feature-bullets ul li span.a-list-item')).forEach(function(e){if(hl.length<4)addH(e.innerText);});}
else if(h.includes('flipkart.')){[].slice.call(d.querySelectorAll('li._21Ahn-,li._7eSDEz,div.xFVion li')).forEach(function(e){if(hl.length<4)addH(e.innerText);});if(!hl.length){[].slice.call(d.querySelectorAll('tr.WJdYP6,tr._1s_Smc')).forEach(function(r){var tds=r.querySelectorAll('td');if(tds.length>=2&&hl.length<4)addH(tds[0].innerText+': '+tds[1].innerText);});}}
else if(h.includes('myntra.')){[].slice.call(d.querySelectorAll('.pdp-product-description-content li')).forEach(function(e){if(hl.length<4)addH(e.innerText);});[].slice.call(d.querySelectorAll('.index-row')).forEach(function(r){var k=r.querySelector('.index-rowKey'),v=r.querySelector('.index-rowValue');if(k&&v&&hl.length<4)addH(k.innerText+': '+v.innerText);});}
var u=new URL(l);['tag','ref','ref_','utm_source','utm_medium','utm_campaign','pf_rd_r','pf_rd_p','otracker','marketplace','ssid'].forEach(function(k){u.searchParams.delete(k);});
var q=new URLSearchParams({quick_add:'1',title:t,url:u.toString().slice(0,300),img:img.slice(0,300),dp:dp,mrp:mrp,hl:hl.slice(0,4).join('||').slice(0,450)});
window.open('${safeOrigin}/admin?'+q.toString(),'_blank');
}catch(e){alert('deal8.in grab error: '+e.message);}})();`;

  return `javascript:${script.replace(/\n+/g, "")}`;
}
