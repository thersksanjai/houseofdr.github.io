/* House of DR. storefront interactions
   Replace the sample catalogue below with your actual products before launch. */
const products = [
  {id:1,name:"The Sunday Scrunchie",category:"Hair accessories",price:249,tag:"Bestseller",image:"assets/hair-accessories.webp",description:"A soft, easy everyday favourite, made to add a gentle finishing touch.",material:"Soft fabric",care:"Keep away from moisture and store flat."},
  {id:2,name:"Golden Hour Hoops",category:"Jewellery",price:499,tag:"New",image:"assets/jewellery.webp",description:"A little everyday shine with a timeless, versatile silhouette.",material:"Imitation jewellery",care:"Keep dry. Store separately after use."},
  {id:3,name:"Petals on Paper",category:"Art & paintings",price:799,tag:"Hand-painted",image:"assets/artwork.webp",description:"A small artwork to bring colour and personality to your favourite corner.",material:"Art print",care:"Avoid direct sunlight and moisture."},
  {id:4,name:"The Keepsake Clip",category:"Hair accessories",price:299,tag:"Handmade",image:"assets/pearl-clips.webp",description:"A playful, practical detail for everyday styling.",material:"Accessory",care:"Wipe gently with a soft dry cloth."},
  {id:5,name:"Dainty Bloom Necklace",category:"Jewellery",price:649,tag:"Loved",image:"assets/jewellery.webp",description:"A delicate piece that layers beautifully or stands on its own.",material:"Imitation jewellery",care:"Avoid perfumes, water and harsh chemicals."},
  {id:6,name:"Little Colour Study",category:"Art & paintings",price:999,tag:"One of a kind",image:"assets/artwork.webp",description:"A joyful pop of colour for your home or workspace.",material:"Artwork",care:"Handle with clean, dry hands."},
  {id:7,name:"The Gift Edit",category:"Little things",price:549,tag:"Gift-ready",image:"assets/gift-wrapping.webp",description:"A thoughtful little surprise for someone who deserves a smile.",material:"Curated gift",care:"Keep in its packaging until gifting."},
  {id:8,name:"Pearl Mood Band",category:"Hair accessories",price:349,tag:"Handmade",image:"assets/hair-accessories.webp",description:"A sweet finishing touch for casual days and dressed-up moments.",material:"Hair accessory",care:"Store safely to protect the detailing."}
];

const $ = (selector, root=document) => root.querySelector(selector);
const $$ = (selector, root=document) => [...root.querySelectorAll(selector)];
const money = value => new Intl.NumberFormat("en-IN",{style:"currency",currency:"INR",maximumFractionDigits:0}).format(value);
const STORAGE = {cart:"hodr-cart-v1", wishlist:"hodr-wishlist-v1"};
let activeFilter = "All";
let cart = readStorage(STORAGE.cart, []);
let wishlist = new Set(readStorage(STORAGE.wishlist, []));
let lastFocused = null;
let toastTimer;

function readStorage(key, fallback) {
  try { const value = JSON.parse(localStorage.getItem(key)); return value ?? fallback; }
  catch { return fallback; }
}
function saveStorage() {
  try {
    localStorage.setItem(STORAGE.cart, JSON.stringify(cart));
    localStorage.setItem(STORAGE.wishlist, JSON.stringify([...wishlist]));
  } catch { /* Browsing in private mode may disable storage. */ }
}
function safeText(value) {
  return String(value).replace(/[&<>"']/g, char => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[char]));
}
function getVisibleProducts() {
  const query = ($("#searchInput")?.value || "").trim().toLowerCase();
  let list = products.filter(product =>
    (activeFilter === "All" || product.category === activeFilter) &&
    (`${product.name} ${product.category} ${product.description}`).toLowerCase().includes(query)
  );
  const sort = $("#sortSelect").value;
  if (sort === "low") list.sort((a,b)=>a.price-b.price);
  if (sort === "high") list.sort((a,b)=>b.price-a.price);
  return list;
}
function renderProducts() {
  const list = getVisibleProducts();
  $("#productGrid").innerHTML = list.length ? list.map(product => `
    <article class="product-card">
      <div class="product-image">
        <img src="${product.image}" alt="${safeText(product.name)}" loading="lazy" decoding="async" onerror="this.onerror=null;this.src='assets/image-fallback.svg'">
        <span class="product-tag">${safeText(product.tag)}</span>
        <button class="wishlist-button ${wishlist.has(product.id)?"is-saved":""}" data-wishlist="${product.id}" aria-label="${wishlist.has(product.id)?"Remove from":"Add to"} wishlist" aria-pressed="${wishlist.has(product.id)}">${wishlist.has(product.id)?"♥":"♡"}</button>
        <div class="product-actions">
          <button class="quick-view-button" data-view="${product.id}">Quick view</button>
          <button class="quick-add" data-add="${product.id}">Add to bag <span>+</span></button>
        </div>
      </div>
      <div class="product-info">
        <div><h3>${safeText(product.name)}</h3><p>${safeText(product.category)}</p></div>
        <span class="product-price">${money(product.price)}</span>
      </div>
    </article>`).join("") : `<div class="no-results"><span>Nothing here just yet.</span><p>Try another search or explore all pieces.</p><button class="text-link" data-clear-search>Clear filters ↗</button></div>`;
  $("#resultsCount").textContent = `${list.length} ${list.length === 1 ? "piece" : "pieces"}`;
  $$("#productGrid .product-card").forEach((node,index)=>{
    node.classList.add("reveal-on-scroll");
    node.style.setProperty("--reveal-delay", `${(index % 4) * 65}ms`);
    if (window.hodrRevealObserver) window.hodrRevealObserver.observe(node);
    else node.classList.add("is-visible");
  });
}
function addToCart(id) {
  const product = products.find(item=>item.id===id);
  if (!product) return;
  const item = cart.find(entry=>entry.id===id);
  if (item) item.qty++;
  else cart.push({id,qty:1});
  saveStorage(); renderCart(); showToast(`${product.name} added to your bag`);
}
function changeQty(id, delta) {
  const item = cart.find(entry=>entry.id===id);
  if (!item) return;
  item.qty += delta;
  if (item.qty <= 0) cart = cart.filter(entry=>entry.id!==id);
  saveStorage(); renderCart();
}
function renderCart() {
  cart = cart.filter(entry=>products.some(product=>product.id===entry.id) && entry.qty>0);
  const count = cart.reduce((sum,item)=>sum+item.qty,0);
  const total = cart.reduce((sum,item)=>sum+item.qty*products.find(p=>p.id===item.id).price,0);
  $("#cartCount").textContent = count;
  $("#drawerCount").textContent = `(${count})`;
  $("#cartSubtotal").textContent = money(total);
  $("#cartItems").innerHTML = cart.length ? cart.map(entry=>{
    const product=products.find(item=>item.id===entry.id);
    return `<div class="cart-line">
      <img src="${product.image}" alt="${safeText(product.name)}" decoding="async" onerror="this.onerror=null;this.src='assets/image-fallback.svg'">
      <div><h4>${safeText(product.name)}</h4><p>${money(product.price)}</p>
        <div class="quantity-controls">
          <button data-qty="${product.id}" data-delta="-1" aria-label="Decrease ${safeText(product.name)} quantity">−</button>
          <span aria-live="polite">${entry.qty}</span>
          <button data-qty="${product.id}" data-delta="1" aria-label="Increase ${safeText(product.name)} quantity">+</button>
        </div>
      </div><span class="line-price">${money(product.price*entry.qty)}</span>
    </div>`;
  }).join("") : `<div class="empty-cart">Your bag is waiting for something lovely. <span>♡</span></div>`;
}
function showToast(message) {
  const toast=$("#toast"); toast.textContent=message; toast.classList.add("show");
  clearTimeout(toastTimer); toastTimer=setTimeout(()=>toast.classList.remove("show"),2400);
}
function openCart() {
  closeSearch(); closeMenu();
  lastFocused=document.activeElement;
  $("#cartDrawer").classList.add("open"); $("#overlay").classList.add("visible");
  $("#cartDrawer").setAttribute("aria-hidden","false"); document.body.classList.add("no-scroll");
  $("#cartClose").focus();
}
function closeCart() {
  $("#cartDrawer").classList.remove("open"); $("#overlay").classList.remove("visible");
  $("#cartDrawer").setAttribute("aria-hidden","true"); document.body.classList.remove("no-scroll");
  if(lastFocused?.focus) lastFocused.focus();
}
function openQuickView(id) {
  const product=products.find(item=>item.id===id); if(!product)return;
  lastFocused=document.activeElement;
  $("#quickViewContent").innerHTML=`
    <div class="quick-view-image"><img src="${product.image}" alt="${safeText(product.name)}" decoding="async" onerror="this.onerror=null;this.src='assets/image-fallback.svg'"></div>
    <div class="quick-view-copy">
      <p class="eyebrow">${safeText(product.category)}</p>
      <h2 id="quickViewTitle">${safeText(product.name)}</h2>
      <p class="quick-view-price">${money(product.price)}</p>
      <p class="quick-view-description">${safeText(product.description)}</p>
      <div class="product-detail-line"><span>Details</span><span>${safeText(product.material)}</span></div>
      <div class="product-detail-line"><span>Care</span><span>${safeText(product.care)}</span></div>
      <button class="button button-dark modal-add" data-modal-add="${product.id}">Add to bag <span>↗</span></button>
    </div>`;
  $("#quickView").classList.add("open"); $("#quickView").setAttribute("aria-hidden","false");
  $("#overlay").classList.add("visible"); document.body.classList.add("no-scroll"); $("#quickViewClose").focus();
}
function closeQuickView() {
  $("#quickView").classList.remove("open"); $("#quickView").setAttribute("aria-hidden","true");
  $("#overlay").classList.remove("visible"); document.body.classList.remove("no-scroll");
  if(lastFocused?.focus) lastFocused.focus();
}
function closeSearch() {
  $("#searchPanel").classList.remove("open"); $("#searchPanel").setAttribute("aria-hidden","true");
  $("#searchToggle").setAttribute("aria-expanded","false");
}
function closeMenu() {
  $("#mobileMenu").classList.remove("open"); $("#menuToggle").setAttribute("aria-expanded","false");
}
function setFilter(filter) {
  activeFilter=filter;
  $$(".filter").forEach(button=>button.classList.toggle("active",button.dataset.filter===filter));
  renderProducts();
}

// Catalogue interactions
$("#productGrid").addEventListener("click", event=>{
  const add=event.target.closest("[data-add]");
  const view=event.target.closest("[data-view]");
  const save=event.target.closest("[data-wishlist]");
  const clear=event.target.closest("[data-clear-search]");
  if(add) addToCart(Number(add.dataset.add));
  if(view) openQuickView(Number(view.dataset.view));
  if(save){
    const id=Number(save.dataset.wishlist);
    wishlist.has(id)?wishlist.delete(id):wishlist.add(id);
    saveStorage(); renderProducts();
    showToast(wishlist.has(id)?"Saved to your wishlist":"Removed from wishlist");
  }
  if(clear){$("#searchInput").value="";setFilter("All");}
});
$("#filters").addEventListener("click",event=>{
  const button=event.target.closest("[data-filter]"); if(button)setFilter(button.dataset.filter);
});
$$(".category-card").forEach(button=>button.addEventListener("click",()=>{
  setFilter(button.dataset.category); $("#shop").scrollIntoView({behavior:matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth"});
}));
$("#sortSelect").addEventListener("change",renderProducts);
$("#searchInput").addEventListener("input",renderProducts);
$("#searchToggle").addEventListener("click",()=>{
  const panel=$("#searchPanel"),willOpen=!panel.classList.contains("open");
  panel.classList.toggle("open",willOpen);panel.setAttribute("aria-hidden",String(!willOpen));
  $("#searchToggle").setAttribute("aria-expanded",String(willOpen));
  if(willOpen)$("#searchInput").focus();
});
$("#searchClose").addEventListener("click",closeSearch);
$("#menuToggle").addEventListener("click",()=>{
  const menu=$("#mobileMenu"),willOpen=!menu.classList.contains("open");
  menu.classList.toggle("open",willOpen);$("#menuToggle").setAttribute("aria-expanded",String(willOpen));
});
$$(".mobile-menu a").forEach(link=>link.addEventListener("click",closeMenu));


// Desktop editorial menu panel.
const desktopMenuToggle = $("#desktopMenuToggle");
if (desktopMenuToggle) desktopMenuToggle.addEventListener("click", () => {
  const panel = $("#megaMenu"); const open = !panel.classList.contains("open");
  panel.classList.toggle("open", open); desktopMenuToggle.setAttribute("aria-expanded", String(open));
});
$("#megaMenu").querySelectorAll("a").forEach(link => link.addEventListener("click", () => { $("#megaMenu").classList.remove("open"); desktopMenuToggle?.setAttribute("aria-expanded", "false"); }));

// Cart and product modal
$("#cartOpen").addEventListener("click",openCart);
$("#cartClose").addEventListener("click",closeCart);
$("#cartItems").addEventListener("click",event=>{
  const button=event.target.closest("[data-qty]");
  if(button)changeQty(Number(button.dataset.qty),Number(button.dataset.delta));
});
$("#quickViewClose").addEventListener("click",closeQuickView);
$("#quickViewContent").addEventListener("click",event=>{
  const button=event.target.closest("[data-modal-add]");
  if(button){addToCart(Number(button.dataset.modalAdd));closeQuickView();openCart();}
});
$("#overlay").addEventListener("click",()=>{closeCart();closeQuickView();});
document.addEventListener("keydown",event=>{
  if(event.key==="Escape"){closeCart();closeQuickView();closeSearch();closeMenu();}
});

// Demo form behaviour: connect to a mailing-list provider for real subscriptions.
$("#newsletterForm").addEventListener("submit",event=>{
  event.preventDefault();
  const email=$("#emailInput").value.trim();
  if(!email)return;
  $("#newsletterMessage").textContent="Thank you — your email has been added to this demo.";
  $("#emailInput").value="";
});
$("#checkoutButton").addEventListener("click",()=>{
  showToast(cart.length?"Checkout is a demo. Connect a payment gateway to accept orders.":"Your bag is empty.");
});

// Progressive motion: reveal content as it enters the viewport.
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const revealTargets = [
  ".section-heading", ".category-card", ".editorial-image", ".editorial-copy",
  ".product-card", ".story-image", ".story-copy", ".newsletter-section > div",
  ".newsletter-form", ".footer-logo", ".footer-links"
];
revealTargets.forEach(selector => $$(selector).forEach((node,index) => {
  node.classList.add("reveal-on-scroll");
  if (selector === ".category-card" || selector === ".product-card") node.style.setProperty("--reveal-delay", `${(index % 4) * 65}ms`);
}));
if (!reduceMotion && "IntersectionObserver" in window) {
  const revealObserver = new IntersectionObserver(entries => entries.forEach(entry => {
    if (entry.isIntersecting) {
      entry.target.classList.add("is-visible");
      revealObserver.unobserve(entry.target);
    }
  }), {threshold:0.12, rootMargin:"0px 0px -35px 0px"});
  window.hodrRevealObserver = revealObserver;
  $$(".reveal-on-scroll").forEach(node => revealObserver.observe(node));
} else {
  $$(".reveal-on-scroll").forEach(node => node.classList.add("is-visible"));
}
function updateScrollUI(){
  const max = document.documentElement.scrollHeight - window.innerHeight;
  const progress = max > 0 ? window.scrollY / max : 0;
  $("#scrollProgress").style.transform = `scaleX(${progress})`;
  $(".site-header").classList.toggle("is-scrolled", window.scrollY > 18);
}
window.addEventListener("scroll", updateScrollUI, {passive:true});
updateScrollUI();
// Use a bundled visual fallback if a local asset is moved or renamed.
document.addEventListener("error", event => {
  const image = event.target;
  if (image instanceof HTMLImageElement && !image.dataset.fallbackApplied) {
    image.dataset.fallbackApplied = "true";
    image.src = "assets/image-fallback.svg";
  }
}, true);

$("#year").textContent=new Date().getFullYear();
$("#resultsCount").textContent="";
renderProducts();renderCart();
