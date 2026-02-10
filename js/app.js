/**
 * Qarmasha MVP — single-page app: state, routing, cart, checkout, confirmation.
 * HTML + Tailwind CDN + vanilla JS.
 */

const FREE_DELIVERY_THRESHOLD = 8000;
const DELIVERY_FEE = 1500;
const STORAGE_CART = 'qarmasha_cart';
const STORAGE_LAST_ORDER = 'qarmasha_last_order';

// ——— State ———
let cart = [];
let selectedCategoryId = 'all';
let lastOrderId = 1000;
let checkoutMapInstance = null;
let checkoutLat = null;
let checkoutLng = null;

function loadCart() {
  try {
    const raw = localStorage.getItem(STORAGE_CART);
    if (raw) cart = JSON.parse(raw);
    else cart = [];
  } catch (_) {
    cart = [];
  }
}

function saveCart() {
  localStorage.setItem(STORAGE_CART, JSON.stringify(cart));
}

// ——— Helpers ———
function formatPrice(n) {
  return new Intl.NumberFormat('ar-YE').format(n) + ' ر.ي';
}

function cartSubtotal() {
  return cart.reduce((sum, line) => sum + line.price * line.qty, 0);
}

function cartDeliveryFee() {
  return cartSubtotal() >= FREE_DELIVERY_THRESHOLD ? 0 : DELIVERY_FEE;
}

function cartTotal() {
  return cartSubtotal() + cartDeliveryFee();
}

function cartCount() {
  return cart.reduce((n, line) => n + line.qty, 0);
}

function getItemsByCategory(categoryId) {
  if (categoryId === 'all') return MENU.items;
  return MENU.items.filter((i) => i.categoryId === categoryId);
}

// ——— Views ———
function showView(viewId) {
  document.querySelectorAll('.view').forEach((el) => {
    el.classList.add('hidden');
  });
  const el = document.getElementById('view-' + viewId);
  if (el) el.classList.remove('hidden');

  const isCheckout = viewId === 'checkout';
  document.getElementById('checkout-cta-bar').classList.toggle('hidden', !isCheckout);

  if (viewId === 'menu') renderMenu();
  if (viewId === 'cart') renderCart();
  if (viewId === 'checkout') {
    renderCheckoutSummary();
    setTimeout(initCheckoutMap, 100);
  }
}
 
// ——— Header cart pill ———
function updateCartPill() {
  const n = cartCount();
  const el = document.getElementById('cart-count');
  if (el) el.textContent = n;
}

// ——— Home ———
function initHome() {
  document.getElementById('cta-start-order')?.addEventListener('click', (e) => {
    e.preventDefault();
    showView('menu');
  });
  document.getElementById('cta-browse-menu')?.addEventListener('click', (e) => {
    e.preventDefault();
    showView('menu');
  });
  document.getElementById('cta-ad-order')?.addEventListener('click', (e) => {
    e.preventDefault();
    showView('menu');
  });
  document.getElementById('nav-products')?.addEventListener('click', (e) => {
    e.preventDefault();
    showView('menu');
  });
  document.querySelectorAll('.nav-link[href="#"]').forEach((a) => {
    if (a.getAttribute('href') === '#' && !a.id) {
      a.addEventListener('click', (e) => {
        e.preventDefault();
        showView('home');
      });
    }
  });
}

// ——— Menu ———
function renderMenu() {
  const catEl = document.getElementById('menu-categories');
  const itemsEl = document.getElementById('menu-items');
  if (!catEl || !itemsEl) return;

  catEl.innerHTML = MENU.categories
    .map(
      (c) =>
        `<button type="button" data-category="${c.id}" class="menu-cat shrink-0 px-4 py-2 rounded-full text-sm font-semibold ${c.id === selectedCategoryId ? 'bg-crimson text-white' : 'bg-gray-100 text-gray-700'}">${c.name}</button>`
    )
    .join('');

  catEl.querySelectorAll('button').forEach((btn) => {
    btn.addEventListener('click', () => {
      selectedCategoryId = btn.dataset.category;
      renderMenu();
    });
  });

  const items = getItemsByCategory(selectedCategoryId);
  itemsEl.innerHTML = items
    .map(
      (item) =>
        `<div class="item-row flex items-center justify-between gap-3 rounded-xl border border-gray-100 bg-white p-3 shadow-sm cursor-pointer hover:bg-gray-50" data-item-id="${item.id}">
          <div class="w-20 h-20 shrink-0 overflow-hidden rounded-xl bg-gray-100" >
            <img 
              src="${item.image || 'assets/images/placeholder.jpg'}" 
              alt="${item.name}" 
              class="w-full h-full object-cover"
           
            
            >
          </div>
          <div class="min-w-0 flex-1">
            <p class="font-semibold text-gray-900">${item.name}</p>
            ${item.description ? `<p class="text-sm text-gray-500 truncate">${item.description}</p>` : ''}
            ${item.tag ? `<span class="inline-block mt-1 text-xs font-medium text-golden-orange">${item.tag}</span>` : ''}
            <p class="mt-1 font-semibold text-crimson">${formatPrice(item.price)}</p>
          </div>
          <button type="button" data-item-id="${item.id}" class="add-item shrink-0 rounded-lg bg-crimson hover:bg-crimson-light text-white font-semibold px-4 py-2">+ إضافة</button>
        </div>`
    )
    .join('');

  itemsEl.querySelectorAll('.add-item').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const item = MENU.items.find((i) => i.id === btn.dataset.itemId);
      if (item) addToCart(item);
    });
  });
  itemsEl.querySelectorAll('.item-row').forEach((row) => {
    row.addEventListener('click', (e) => {
      if (e.target.closest('.add-item')) return;
      const item = MENU.items.find((i) => i.id === row.dataset.itemId);
      if (item) openItemSheet(item);
    });
  });
}

function addToCart(item, qty = 1) {
  const existing = cart.find((l) => l.itemId === item.id && !l.options);
  if (existing) {
    existing.qty += qty;
  } else {
    cart.push({
      itemId: item.id,
      name: item.name,
      price: item.price,
      qty,
      options: null,
    });
  }
  saveCart();
  updateCartPill();
  showToast('تمت الإضافة · 1 × ' + item.name);
}

// ——— Item sheet (optional detail; MVP: list add only, sheet can show same + qty) ———
function openItemSheet(item) {
  const sheet = document.getElementById('item-sheet');
  const backdrop = document.getElementById('sheet-backdrop');
  const content = document.getElementById('item-sheet-content');
  if (!sheet || !backdrop || !content) return;

  content.innerHTML = `
    <div class="mb-4">
    <div class="w-full h-48 overflow-hidden rounded-xl bg-gray-100">
      <img 
        src="${item.image || '/images/placeholder.jpg'}" 
        alt="${item.name}" 
        class="menu-image w-full h-full object-cover"
        ${onclick}="${initImagePreview()}"
      >
    </div>
  </div>

    <div class="mb-4">
      <h3 class="font-heading font-bold text-xl text-gray-900">${item.name}</h3>
      <p class="text-gray-600 text-sm mt-1">${item.description || ''}</p>
      <p class="font-semibold text-crimson mt-2">${formatPrice(item.price)}</p>
    </div>
    <div class="flex items-center gap-3 mb-4">
      <span class="text-sm font-medium text-gray-700">الكمية</span>
      <div class="flex items-center gap-2">
        <button type="button" id="sheet-qty-minus" class="w-10 h-10 rounded-lg border border-gray-300 font-semibold text-gray-700">−</button>
        <span id="sheet-qty" class="w-8 text-center font-semibold">1</span>
        <button type="button" id="sheet-qty-plus" class="w-10 h-10 rounded-lg border border-gray-300 font-semibold text-gray-700">+</button>
      </div>
    </div>
    <button type="button" id="sheet-add-cart" class="w-full bg-crimson hover:bg-crimson-light text-white font-semibold py-3.5 px-6 rounded-xl">أضف للسلة — ${formatPrice(item.price)}</button>
  `;

  let qty = 1;
  const updateQtyDisplay = () => {
    const el = document.getElementById('sheet-qty');
    if (el) el.textContent = qty;
    const addBtn = document.getElementById('sheet-add-cart');
    if (addBtn) addBtn.textContent = 'أضف للسلة — ' + formatPrice(item.price * qty);
  };

  content.querySelector('#sheet-qty-minus')?.addEventListener('click', () => {
    if (qty > 1) {
      qty--;
      updateQtyDisplay();
    }
  });
  content.querySelector('#sheet-qty-plus')?.addEventListener('click', () => {
    qty++;
    updateQtyDisplay();
  });
  content.querySelector('#sheet-add-cart')?.addEventListener('click', () => {
    addToCart(item, qty);
    closeItemSheet();
  });

  sheet.classList.remove('translate-y-full');
  backdrop.classList.remove('opacity-0', 'pointer-events-none');
  backdrop.classList.add('opacity-100');
}

function closeItemSheet() {
  const sheet = document.getElementById('item-sheet');
  const backdrop = document.getElementById('sheet-backdrop');
  if (sheet) sheet.classList.add('translate-y-full');
  if (backdrop) {
    backdrop.classList.add('opacity-0', 'pointer-events-none');
    backdrop.classList.remove('opacity-100');
  }
}

// ——— Cart ———
function renderCart() {
  const listEl = document.getElementById('cart-items');
  const emptyEl = document.getElementById('cart-empty');
  const totalsEl = document.getElementById('cart-totals');
  const checkoutBtn = document.getElementById('cta-checkout');
  if (!listEl || !emptyEl || !totalsEl || !checkoutBtn) return;

  if (cart.length === 0) {
    listEl.innerHTML = '';
    emptyEl.classList.remove('hidden');
    totalsEl.classList.add('hidden');
    checkoutBtn.classList.add('hidden');
    return;
  }

  emptyEl.classList.add('hidden');
  totalsEl.classList.remove('hidden');
  checkoutBtn.classList.remove('hidden');

  listEl.innerHTML = cart
    .map(
      (line, idx) => `
      <div class="flex items-center justify-between gap-2 rounded-xl border border-gray-100 bg-gray-50 p-3">
        <div class="min-w-0 flex-1">
          <p class="font-semibold text-gray-900">${line.name}</p>
          <p class="text-sm text-crimson">${formatPrice(line.price)} × ${line.qty}</p>
        </div>
        <div class="flex items-center gap-1">
          <button type="button" data-cart-index="${idx}" data-dir="-1" class="cart-qty w-8 h-8 rounded-lg border border-gray-300 font-semibold text-gray-700">−</button>
          <span class="w-6 text-center font-semibold">${line.qty}</span>
          <button type="button" data-cart-index="${idx}" data-dir="1" class="cart-qty w-8 h-8 rounded-lg border border-gray-300 font-semibold text-gray-700">+</button>
        </div>
        <button type="button" data-cart-remove="${idx}" class="text-red-600 p-1" aria-label="حذف">🗑</button>
      </div>`
    )
    .join('');

  listEl.querySelectorAll('.cart-qty').forEach((btn) => {
    btn.addEventListener('click', () => {
      const idx = parseInt(btn.dataset.cartIndex, 10);
      const dir = parseInt(btn.dataset.dir, 10);
      const line = cart[idx];
      if (!line) return;
      line.qty += dir;
      if (line.qty <= 0) cart.splice(idx, 1);
      saveCart();
      updateCartPill();
      renderCart();
    });
  });
  listEl.querySelectorAll('[data-cart-remove]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const idx = parseInt(btn.dataset.cartRemove, 10);
      cart.splice(idx, 1);
      saveCart();
      updateCartPill();
      renderCart();
    });
  });

  const sub = cartSubtotal();
  const fee = cartDeliveryFee();
  const total = cartTotal();
  document.getElementById('cart-subtotal').textContent = formatPrice(sub);
  document.getElementById('cart-delivery-fee').textContent = fee === 0 ? 'مجاني' : formatPrice(fee);
  document.getElementById('cart-total').textContent = formatPrice(total);

  const ruleEl = document.getElementById('cart-delivery-rule');
  if (fee === 0) {
    ruleEl.textContent = 'توصيل مجاني للطلبات فوق ٨٬٠٠٠. أنت ضمن المجاني.';
  } else {
    const need = FREE_DELIVERY_THRESHOLD - sub;
    ruleEl.textContent = 'توصيل مجاني للطلبات فوق ٨٬٠٠٠. أضف ' + formatPrice(need) + ' للمجاني. رسوم التوصيل الحالية: ' + formatPrice(fee) + '.';
  }
}

// ——— Checkout map (current location) ———
function initCheckoutMap() {
  const mapEl = document.getElementById('checkout-map');
  const statusEl = document.getElementById('checkout-map-status');
  const locationErrorEl = document.getElementById('checkout-location-error');
  if (!mapEl || !statusEl) return;

  if (checkoutMapInstance) {
    checkoutMapInstance.remove();
    checkoutMapInstance = null;
  }
  checkoutLat = null;
  checkoutLng = null;
  mapEl.innerHTML = '';
  statusEl.textContent = 'جاري تحديد موقعك...';
  statusEl.classList.remove('text-red-600', 'text-green-600');
  statusEl.classList.add('text-gray-600');
  if (locationErrorEl) {
    locationErrorEl.classList.add('hidden');
  }

  if (!navigator.geolocation) {
    statusEl.textContent = 'المتصفح لا يدعم الموقع. استخدم جهازاً يدعم تحديد الموقع.';
    statusEl.classList.add('text-red-600');
    return;
  }

  navigator.geolocation.getCurrentPosition(
    (pos) => {
      const lat = pos.coords.latitude;
      const lng = pos.coords.longitude;
      checkoutLat = lat;
      checkoutLng = lng;

      try {
        const map = L.map('checkout-map').setView([lat, lng], 16);
        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
          attribution: '© OpenStreetMap',
        }).addTo(map);
        L.marker([lat, lng])
          .addTo(map)
          .bindPopup('موقعك للتوصيل')
          .openPopup();
        checkoutMapInstance = map;
        statusEl.textContent = '✓ تم تحديد موقعك. سنوصّل إلى هذا الموقع.';
        statusEl.classList.remove('text-gray-600');
        statusEl.classList.add('text-green-600');
        if (locationErrorEl) locationErrorEl.classList.add('hidden');
      } catch (err) {
        statusEl.textContent = 'لم نتمكن من عرض الخريطة. سنستخدم إحداثيات موقعك.';
        statusEl.classList.add('text-amber-600');
      }
    },
    () => {
      statusEl.textContent = 'السماح بالموقع مطلوب لإتمام الطلب. فعّل الموقع للمتصفح وأعد فتح الصفحة.';
      statusEl.classList.remove('text-gray-600');
      statusEl.classList.add('text-red-600');
    },
    { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
  );
}

// ——— Checkout ———
function renderCheckoutSummary() {
  const el = document.getElementById('checkout-summary');
  const ctaTotal = document.getElementById('checkout-cta-total');
  if (!el) return;
  const sub = cartSubtotal();
  const fee = cartDeliveryFee();
  const total = cartTotal();
  el.innerHTML = `
    <p class="font-medium text-gray-800">طلبك · ${cartCount()} صنف</p>
    <p>المجموع الفرعي: ${formatPrice(sub)}</p>
    <p>التوصيل: ${fee === 0 ? 'مجاني' : formatPrice(fee)}</p>
    <p class="font-semibold text-lg pt-1">الإجمالي: ${formatPrice(total)}</p>
  `;
  if (ctaTotal) ctaTotal.textContent = formatPrice(total);
}

function initCheckout() {
  document.getElementById('cta-checkout')?.addEventListener('click', (e) => {
    e.preventDefault();
    if (cart.length === 0) return;
    showView('checkout');
    renderCheckoutSummary();
  });

  document.getElementById('checkout-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();

    const name = document.getElementById('checkout-name').value.trim();
    const whatsapp = document.getElementById('checkout-whatsapp').value.trim();
    const notes = document.getElementById('checkout-notes').value.trim();

    // إعادة ضبط رسائل الأخطاء
    ['checkout-name-error', 'checkout-whatsapp-error', 'checkout-location-error'].forEach(id => {
      document.getElementById(id)?.classList.add('hidden');
    });

    let valid = true;
    if (!name) {
      document.getElementById('checkout-name-error').textContent = 'أدخل الاسم';
      document.getElementById('checkout-name-error').classList.remove('hidden');
      valid = false;
    }
    if (!whatsapp) {
      document.getElementById('checkout-whatsapp-error').textContent = 'أدخل رقم الواتساب للتواصل';
      document.getElementById('checkout-whatsapp-error').classList.remove('hidden');
      valid = false;
    }
    if (checkoutLat == null || checkoutLng == null) {
      document.getElementById('checkout-location-error').textContent = 'السماح بالموقع مطلوب لإتمام الطلب. فعّل الموقع وأعد المحاولة.';
      document.getElementById('checkout-location-error').classList.remove('hidden');
      valid = false;
    }
    if (!valid) return;

    const orderId = '#' + String(++lastOrderId);
    const order = {
      orderId,
      name,
      whatsapp,
      lat: checkoutLat,
      lng: checkoutLng,
      notes,
      items: cart.map(l => ({ name: l.name, price: l.price, qty: l.qty })),
      subtotal: cartSubtotal(),
      deliveryFee: cartDeliveryFee(),
      total: cartTotal(),
      createdAt: new Date().toISOString(),
    };

    // --- إرسال الطلب للواتساب ---
    sendOrderToWhatsApp(order);

    // --- تفريغ السلة بعد الطلب ---
    cart = [];
    saveCart();
    updateCartPill();

    // --- عرض تأكيد الطلب ---
    showConfirmation(order);
  });
}

// --- دالة عرض تأكيد الطلب ---
function showConfirmation(order) {
  document.getElementById('confirmation-order-id').textContent = 'طلب ' + order.orderId;

  const summaryEl = document.getElementById('confirmation-summary');
  if (!summaryEl) return;

  const locationLine =
    order.lat != null && order.lng != null
      ? `<p class="text-amber-700 font-medium">التوصيل إلى موقعك على الخريطة (${order.lat.toFixed(5)}, ${order.lng.toFixed(5)})</p>`
      : '';

  summaryEl.innerHTML =
    order.items.map(l => `<p>${l.name} × ${l.qty} — ${formatPrice(l.price * l.qty)}</p>`).join('') +
    (order.whatsapp ? `<p>الواتساب: ${order.whatsapp}</p>` : '') +
    locationLine +
    `<p class="font-semibold pt-2 border-t border-gray-200">الإجمالي: ${formatPrice(order.total)}</p>`;

  // عرض الشاشة النهائية
  showView('confirmation');
}

function generateWhatsAppMessage(order) {
  const itemsText = order.items.map(i => `${i.name} ×${i.qty} — ${formatPrice(i.price * i.qty)}`).join('\n');
  const locationText = order.lat && order.lng
    ? `موقع التوصيل: https://www.google.com/maps?q=${order.lat},${order.lng}`
    : 'لم يتم تحديد الموقع';
  return `طلب جديد 🛒
الاسم: ${order.name}
الواتساب: ${order.whatsapp}
${itemsText}
المجموع الفرعي: ${formatPrice(order.subtotal)}
رسوم التوصيل: ${order.deliveryFee === 0 ? 'مجاني' : formatPrice(order.deliveryFee)}
الإجمالي: ${formatPrice(order.total)}
${locationText}
ملاحظات: ${order.notes || '-'}
`;
}

// --- دالة إرسال الطلب للواتساب ---
function sendOrderToWhatsApp(order) {
  const phone = '+967773568667'; // رقم المطعم بصيغة دولية
  const text = encodeURIComponent(generateWhatsAppMessage(order));
  const url = `https://wa.me/${phone}?text=${text}`;
  window.open(url, '_blank'); // يفتح نافذة واتساب جديدة
}


// ——— Toast ———
function showToast(message) {
  const el = document.getElementById('toast');
  if (!el) return;
  el.textContent = message;
  el.classList.remove('opacity-0');
  el.classList.add('opacity-100');
  clearTimeout(el._toastTimer);
  el._toastTimer = setTimeout(() => {
    el.classList.add('opacity-0');
    el.classList.remove('opacity-100');
  }, 3000);
}

// ——— Navigation ———
function initNav() {
  document.getElementById('logo')?.addEventListener('click', (e) => {
    e.preventDefault();
    showView('home');
  });
  document.getElementById('header-cart')?.addEventListener('click', (e) => {
    e.preventDefault();
    showView('cart');
  });
  document.getElementById('cart-start-ordering')?.addEventListener('click', (e) => {
    e.preventDefault();
    showView('menu');
  });
  document.getElementById('cta-back-to-menu')?.addEventListener('click', (e) => {
    e.preventDefault();
    showView('menu');
  });
}

// ——— Mobile menu (orange icon, crunch animation) ———
function initMobileMenu() {
  const toggle = document.getElementById('menu-toggle');
  const panel = document.getElementById('mobile-menu');
  const backdrop = document.getElementById('mobile-menu-backdrop');
  const iconOpen = document.getElementById('menu-icon-open');
  const iconClose = document.getElementById('menu-icon-close');

  function openMenu() {
    panel?.classList.remove('translate-x-full');
    panel?.setAttribute('aria-hidden', 'false');
    backdrop?.classList.remove('opacity-0', 'pointer-events-none');
    backdrop?.classList.add('opacity-100', 'pointer-events-auto');
    iconOpen?.classList.add('hidden');
    iconClose?.classList.remove('hidden');
    toggle?.setAttribute('aria-expanded', 'true');
    toggle?.setAttribute('aria-label', 'إغلاق القائمة');
    document.body.classList.add('overflow-hidden');
    // Re-trigger crunch: remove then re-add class so animation runs every time
    panel?.querySelectorAll('.menu-item-crunch').forEach((el) => {
      el.classList.remove('menu-item-crunch');
      el.offsetHeight;
      el.classList.add('menu-item-crunch');
    });
  }

  function closeMenu() {
    panel?.classList.add('translate-x-full');
    panel?.setAttribute('aria-hidden', 'true');
    backdrop?.classList.add('opacity-0', 'pointer-events-none');
    backdrop?.classList.remove('opacity-100', 'pointer-events-auto');
    iconOpen?.classList.remove('hidden');
    iconClose?.classList.add('hidden');
    toggle?.setAttribute('aria-expanded', 'false');
    toggle?.setAttribute('aria-label', 'فتح القائمة');
    document.body.classList.remove('overflow-hidden');
  }

  toggle?.addEventListener('click', () => {
    const isOpen = panel?.classList.contains('translate-x-full') === false;
    if (isOpen) closeMenu();
    else openMenu();
  });
  backdrop?.addEventListener('click', closeMenu);

  panel?.querySelectorAll('.mobile-nav-link').forEach((link) => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      closeMenu();
      const dismiss = link.getAttribute('data-dismiss');
      const href = link.getAttribute('href');
      if (dismiss === 'menu' || link.id === 'mobile-nav-products') {
        showView('menu');
      } else if (dismiss === 'home') {
        showView('home');
      } else if (dismiss === 'scroll' && href) {
        showView('home');
        requestAnimationFrame(() => {
          document.querySelector(href)?.scrollIntoView({ behavior: 'smooth' });
        });
      }
    });
  });
}

function initImagePreview() {
  const modal = document.getElementById('image-preview');
  const img = document.getElementById('preview-image');
  const closeBtn = document.getElementById('close-image-preview');

  if (!modal || !img || !closeBtn) return;

  // إغلاق
  function close() {
    modal.classList.add('hidden');
    modal.classList.remove('flex');
    img.src = '';
  }

  closeBtn.addEventListener('click', close);
  modal.addEventListener('click', (e) => {
    if (e.target === modal) close();
  });

  // فتح عند الضغط على أي صورة
  document.addEventListener('click', (e) => {
    const target = e.target.closest('.menu-image');
    if (!target) return;

    e.stopPropagation();

    img.src = target.src;
    modal.classList.remove('hidden');
    modal.classList.add('flex');
  });
}


// ——— Sheet backdrop (close on tap) ———
document.getElementById('sheet-backdrop')?.addEventListener('click', closeItemSheet);

// ——— Init ———
// Cart is session-only: do not restore from localStorage so each new page open starts with an empty cart.
cart = [];
localStorage.removeItem(STORAGE_CART);
updateCartPill();
initHome();
initNav();
initMobileMenu();
initCheckout();
showView('home');
