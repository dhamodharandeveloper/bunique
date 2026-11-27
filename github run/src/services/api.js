// Frontend-only API simulator.
// Every endpoint used by the original app is answered from localStorage and
// the seed data in mockData.js. There is no HTTP client, server, or database.

import {
  STORE,
  CONTACT_EMAIL,
  CONTACT_INSTAGRAM,
  CONTACT_PHONE,
  CONTACT_SUBJECT,
  CONTACT_WHATSAPP_NUMBER,
  seedAdmins,
  seedBanners,
  seedCategories,
  seedContactMessages,
  seedCoupons,
  seedGalleries,
  seedNewsletter,
  seedOrders,
  seedProducts,
  seedReviews,
  seedSettings,
  seedUsers,
  now,
  uid,
} from './mockData';

const clone = (value) => JSON.parse(JSON.stringify(value));

const seedStore = (key, seed) => {
  if (typeof window === 'undefined') return clone(seed);
  const raw = window.localStorage.getItem(key);
  if (raw == null) {
    window.localStorage.setItem(key, JSON.stringify(clone(seed)));
    return clone(seed);
  }
  try {
    return JSON.parse(raw) ?? clone(seed);
  } catch (e) {
    return clone(seed);
  }
};

const save = (key, value) => {
  window.localStorage.setItem(key, JSON.stringify(value));
  return value;
};

const readLocal = (key) => {
  try {
    return JSON.parse(window.localStorage.getItem(key) || 'null');
  } catch (e) {
    return null;
  }
};

const fail = (message, status = 400) => {
  const error = new Error(message);
  error.response = { data: { success: false, message }, status };
  throw error;
};

const stripPassword = (record) => {
  const copy = { ...record };
  delete copy.password;
  return copy;
};
const publicUser = (user) => stripPassword(user);
const publicAdmin = (admin) => stripPassword(admin);

const users = () => seedStore(STORE.users, seedUsers);
const admins = () => seedStore(STORE.admins, seedAdmins);
const products = () => seedStore(STORE.products, seedProducts);
const rawCategories = () => seedStore(STORE.categories, seedCategories);
const banners = () => seedStore(STORE.banners, seedBanners);
const coupons = () => seedStore(STORE.coupons, seedCoupons);
const settings = () => {
  const stored = seedStore(STORE.settings, seedSettings);
  const updated = {
    ...stored,
    site_email: CONTACT_EMAIL,
    instagram: CONTACT_INSTAGRAM,
    site_phone: CONTACT_PHONE,
    site_whatsapp: CONTACT_WHATSAPP_NUMBER,
    whatsapp: `https://wa.me/${CONTACT_WHATSAPP_NUMBER}`,
  };
  save(STORE.settings, updated);
  return updated;
};
const orders = () => seedStore(STORE.orders, seedOrders);
const reviews = () => seedStore(STORE.reviews, seedReviews);
const newsletter = () => seedStore(STORE.newsletter, seedNewsletter);
const contactMessages = () => seedStore(STORE.contactMessages, seedContactMessages);
const galleries = () => seedStore(STORE.galleries, seedGalleries);

const categories = () => {
  const allProducts = products();
  return rawCategories().map((c) => ({
    ...c,
    productCount: allProducts.filter((p) => String(p.category?.id) === String(c.id) && p.status !== 0).length,
  }));
};

const publicProducts = () => products()
  .filter((p) => p.status !== 0)
  .map((p) => ({ ...p, category: categories().find((c) => String(c.id) === String(p.category?.id)) || p.category }));

const productBySlug = (slug) => publicProducts().find((p) => p.slug === slug || String(p.id) === String(slug));
const productById = (id) => products().find((p) => String(p.id) === String(id));

const currentUser = () => readLocal('user');
const currentAdmin = () => readLocal('admin');

const tokenUser = () => {
  const token = window.localStorage.getItem('token') || '';
  return users().find((u) => token === `demo-user-token-${u.id}`) || null;
};

const tokenAdmin = () => {
  const token = window.localStorage.getItem('token') || '';
  return admins().find((a) => token === `demo-admin-token-${a.id}`) || null;
};

const requireUser = () => tokenUser() || currentUser() || fail('Please login to continue.', 401);

const cartMap = () => seedStore(STORE.cart, {});
const wishlistMap = () => seedStore(STORE.wishlist, {});

const cartEntries = (userId) => cartMap()[String(userId)] || [];
const wishlistIds = (userId) => wishlistMap()[String(userId)] || [];

const cartItems = (userId) => cartEntries(userId)
  .map((entry) => {
    const p = productById(entry.productId);
    return p ? { ...p, qty: Number(entry.quantity) || 1 } : null;
  })
  .filter(Boolean);

const wishlistItems = (userId) => wishlistIds(userId)
  .map((id) => productById(id))
  .filter((p) => p && p.status !== 0)
  .map((p) => ({ ...p, category: categories().find((c) => String(c.id) === String(p.category?.id)) || p.category }));

const cartSubtotal = (userId) => cartItems(userId).reduce((sum, item) => sum + Number(item.price) * Number(item.qty), 0);

const pick = (list, flag, count = 4) => {
  const flagged = list.filter((p) => p[flag]);
  return (flagged.length > 0 ? flagged : list).slice(0, count);
};

const orderDetail = (orderRow) => ({
  ...orderRow,
  items: orderRow.items || [],
  payments: orderRow.payments || [
    {
      id: `${orderRow.id}-payment`,
      orderId: orderRow.id,
      method: orderRow.paymentMethod,
      status: orderRow.paymentStatus,
      amount: orderRow.total,
      transactionId: `DEMO-${orderRow.orderNumber}`,
      createdAt: orderRow.createdAt,
    },
  ],
});

// Single-order pages expect the same envelope as the original backend:
// { order, items, payments }. The list endpoint intentionally stays flat.
const singleOrderResponse = (orderRow) => {
  const detail = orderDetail(orderRow);
  return {
    order: detail,
    items: detail.items || [],
    payments: detail.payments || [],
  };
};

const csvEscape = (value) => `"${String(value ?? '').replace(/"/g, '""')}"`;

const newId = (list) => list.reduce((max, row) => Math.max(max, Number(row.id) || 0), 0) + 1;

const normalizeProduct = (payload) => {
  const categoryId = payload.categoryId ?? payload.category?.id;
  if (categoryId === undefined) return payload;
  const category = categories().find((c) => String(c.id) === String(categoryId));
  return { ...payload, category: category || payload.category || null };
};

const setOnList = (list, id, patch) => list.map((row) => (String(row.id) === String(id) ? { ...row, ...patch } : row));

const removeFromList = (list, id) => list.filter((row) => String(row.id) !== String(id));

const matchesId = (row, id) => String(row.id) === String(id);

const queryValue = (query, params, key) => query.get(key) ?? params[key] ?? '';

const dispatch = (method, url, body, config) => {
  const [pathname, search = ''] = url.split('?');
  const params = config.params || {};
  const query = new URLSearchParams(search);
  Object.keys(params).forEach((key) => {
    const value = params[key];
    if (value !== undefined && value !== null && value !== '') query.set(key, String(value));
  });

  const path = decodeURIComponent(pathname.replace(/\/+$/, '')) || '/';
  const segments = path.split('/').filter(Boolean);
  const param = (index) => segments[index] || '';

  // ---------- Public catalogue ----------
  if (method === 'GET' && path === '/home') {
    const list = publicProducts().slice().sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    return {
      banners: banners()
        .filter((b) => b.status !== 0 && b.position === 'home_slider')
        .sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0)),
      categories: categories().filter((c) => c.status !== 0).sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0)),
      newArrivals: pick(list, 'isNew'),
      bestSellers: pick(list, 'isBestSeller'),
      featured: pick(list, 'featured'),
    };
  }

  if (method === 'GET' && path === '/settings') return settings();

  if (method === 'GET' && path === '/categories') {
    return categories().filter((c) => c.status !== 0).sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0));
  }

  if (method === 'GET' && path === '/products') {
    let list = publicProducts();
    const search = String(queryValue(query, params, 'search') || '').trim().toLowerCase();
    const categoryFilter = queryValue(query, params, 'category');
    const filter = queryValue(query, params, 'filter');
    const sort = queryValue(query, params, 'sort') || 'newest';
    const minPrice = Number(queryValue(query, params, 'minPrice'));
    const maxPrice = Number(queryValue(query, params, 'maxPrice'));

    if (search) {
      list = list.filter((p) => [p.name, p.sku, p.shortDescription, p.category?.name]
        .some((value) => String(value || '').toLowerCase().includes(search)));
    }
    if (categoryFilter) {
      list = list.filter((p) => String(p.category?.id) === String(categoryFilter) || p.category?.slug === categoryFilter);
    }
    if (filter === 'featured') list = list.filter((p) => p.featured);
    else if (filter === 'newest' || filter === 'new') list = list.filter((p) => p.isNew);
    else if (filter === 'best') list = list.filter((p) => p.isBestSeller);
    else if (filter === 'sale') list = list.filter((p) => Number(p.oldPrice) > Number(p.price));

    const hasMin = query.has('minPrice') || (params.minPrice !== undefined && params.minPrice !== '');
    const hasMax = query.has('maxPrice') || (params.maxPrice !== undefined && params.maxPrice !== '');
    if (hasMin && Number.isFinite(minPrice)) list = list.filter((p) => Number(p.price) >= minPrice);
    if (hasMax && Number.isFinite(maxPrice)) list = list.filter((p) => Number(p.price) <= maxPrice);

    list.sort((a, b) => {
      if (sort === 'price_asc') return Number(a.price) - Number(b.price);
      if (sort === 'price_desc') return Number(b.price) - Number(a.price);
      if (sort === 'name') return String(a.name).localeCompare(String(b.name));
      if (sort === 'best') return Number(!!b.isBestSeller) - Number(!!a.isBestSeller);
      return new Date(b.createdAt) - new Date(a.createdAt);
    });

    const page = Math.max(0, Number(queryValue(query, params, 'page')) || 0);
    const size = Math.max(1, Number(queryValue(query, params, 'size')) || 12);
    return {
      products: list.slice(page * size, page * size + size),
      categories: categories().filter((c) => c.status !== 0),
      totalPages: Math.max(1, Math.ceil(list.length / size)),
      totalElements: list.length,
      page,
    };
  }

  if (method === 'GET' && param(0) === 'products' && param(1)) {
    const product = productBySlug(param(1));
    if (!product) fail('Product not found.', 404);
    const allReviews = reviews().filter((r) => String(r.productId) === String(product.id) && r.status !== 'pending');
    const related = publicProducts()
      .filter((p) => String(p.category?.id) === String(product.category?.id) && String(p.id) !== String(product.id))
      .slice(0, 4);
    return {
      product,
      images: galleries()[String(product.id)] || [],
      reviews: allReviews,
      related,
      avgRating: allReviews.length ? allReviews.reduce((sum, r) => sum + Number(r.rating || 0), 0) / allReviews.length : 0,
      reviewCount: allReviews.length,
    };
  }

  // ---------- Customer auth ----------
  if (method === 'POST' && path === '/auth/login') {
    const found = users().find((u) => String(u.email).toLowerCase() === String(body.email || '').toLowerCase() && u.password === body.password);
    if (!found) return { success: false, message: 'Invalid email or password.' };
    return { success: true, token: `demo-user-token-${found.id}`, user: publicUser(found) };
  }

  if (method === 'POST' && path === '/auth/register') {
    const allUsers = users();
    if (allUsers.some((u) => String(u.email).toLowerCase() === String(body.email || '').toLowerCase())) {
      return { success: false, message: 'An account with this email already exists.' };
    }
    const created = {
      id: Date.now(),
      name: body.name || '',
      email: body.email || '',
      phone: body.phone || '',
      password: body.password || '',
      address: '',
      city: '',
      state: '',
      zip: '',
      country: 'India',
      role: 'user',
      status: 'active',
      avatar: '',
      emailVerifiedAt: null,
      createdAt: now(),
    };
    save(STORE.users, [...allUsers, created]);
    const verifyToken = `demo-verify-${uid()}`;
    const verifyTokens = seedStore(STORE.verifyTokens, {});
    verifyTokens[verifyToken] = created.email;
    save(STORE.verifyTokens, verifyTokens);
    return {
      success: true,
      token: `demo-user-token-${created.id}`,
      user: publicUser(created),
      verifyToken,
      message: `Demo verification link: /#/verify-email?token=${verifyToken}`,
    };
  }

  if (method === 'PUT' && path === '/auth/profile') {
    const user = requireUser();
    const allUsers = users();
    const updated = { ...user, ...body };
    save(STORE.users, setOnList(allUsers, user.id, body));
    return { success: true, message: 'Profile updated successfully (demo).', user: publicUser(updated) };
  }

  if (method === 'POST' && path === '/auth/change-password') {
    const user = requireUser();
    const stored = users().find((u) => String(u.id) === String(user.id));
    if (!stored || stored.password !== body.currentPassword) fail('Current password is incorrect.');
    save(STORE.users, setOnList(users(), user.id, { password: body.newPassword }));
    return { success: true, message: 'Password updated successfully (demo).' };
  }

  if (method === 'POST' && path === '/auth/forgot-password') {
    const email = String(body.email || '').toLowerCase();
    const token = `demo-reset-${uid()}`;
    const tokens = seedStore(STORE.resetTokens, {});
    tokens[token] = { email, expiresAt: Date.now() + 60 * 60 * 1000 };
    save(STORE.resetTokens, tokens);
    return {
      success: true,
      message: `Demo mode: no email was sent. Open /#/reset-password?token=${token}&email=${encodeURIComponent(email)} to try the reset form.`,
    };
  }

  if (method === 'GET' && path === '/auth/reset-password/validate') {
    const token = String(queryValue(query, params, 'token'));
    const tokens = seedStore(STORE.resetTokens, {});
    const record = tokens[token];
    const valid = !!record && record.expiresAt > Date.now() && record.email === String(queryValue(query, params, 'email')).toLowerCase();
    return valid
      ? { success: true, message: '' }
      : { success: false, message: 'This reset link is invalid or has expired.' };
  }

  if (method === 'POST' && path === '/auth/reset-password') {
    const tokens = seedStore(STORE.resetTokens, {});
    const record = tokens[String(body.token || '')];
    if (!record || record.expiresAt < Date.now()) fail('This reset link is invalid or has expired.');
    const allUsers = users();
    const found = allUsers.find((u) => String(u.email).toLowerCase() === record.email);
    if (!found) fail('Account not found.');
    save(STORE.users, setOnList(allUsers, found.id, { password: body.password }));
    delete tokens[body.token];
    save(STORE.resetTokens, tokens);
    return { success: true, message: 'Password reset successfully (demo).' };
  }

  if (method === 'GET' && path === '/auth/verify-email') {
    const token = String(queryValue(query, params, 'token'));
    const tokens = seedStore(STORE.verifyTokens, {});
    if (token && (tokens[token] || token.startsWith('demo-verify-'))) {
      const email = tokens[token];
      if (email) {
        const found = users().find((u) => String(u.email).toLowerCase() === String(email).toLowerCase());
        if (found) save(STORE.users, setOnList(users(), found.id, { emailVerifiedAt: now() }));
      }
      return { success: true, message: 'Email verified successfully (demo).' };
    }
    return { success: false, message: 'This verification link is invalid or has expired.' };
  }

  // ---------- Cart, wishlist, reviews, checkout ----------
  if (method === 'GET' && path === '/cart') {
    const user = currentUser() || tokenUser();
    const items = user ? cartItems(user.id) : [];
    return { items, subtotal: items.reduce((sum, item) => sum + Number(item.price) * Number(item.qty), 0) };
  }

  if (method === 'POST' && path === '/cart/add') {
    const user = requireUser();
    const product = productById(body.productId);
    if (!product) fail('Product not found.');
    const map = cartMap();
    const key = String(user.id);
    const entries = [...(map[key] || [])];
    const quantity = Math.max(1, Number(body.quantity) || 1);
    const existing = entries.find((e) => String(e.productId) === String(product.id));
    if (existing) existing.quantity = Math.min(Number(product.stock) || 99, Number(existing.quantity) + quantity);
    else entries.push({ productId: product.id, quantity: Math.min(Number(product.stock) || 99, quantity) });
    map[key] = entries;
    save(STORE.cart, map);
    return { success: true, message: 'Added to cart!' };
  }

  if (method === 'POST' && path === '/cart/update') {
    const user = requireUser();
    const map = cartMap();
    const key = String(user.id);
    const entries = (map[key] || []).map((entry) =>
      String(entry.productId) === String(body.productId) ? { ...entry, quantity: Math.max(1, Number(body.quantity) || 1) } : entry);
    map[key] = entries;
    save(STORE.cart, map);
    return { success: true, message: 'Cart updated.' };
  }

  if (method === 'POST' && path === '/cart/remove') {
    const user = requireUser();
    const map = cartMap();
    const key = String(user.id);
    map[key] = (map[key] || []).filter((entry) => String(entry.productId) !== String(body.productId));
    save(STORE.cart, map);
    return { success: true, message: 'Removed from cart.' };
  }

  if (method === 'GET' && path === '/wishlist') {
    const user = currentUser() || tokenUser();
    return { items: user ? wishlistItems(user.id) : [] };
  }

  if (method === 'POST' && (path === '/wishlist/add' || path === '/wishlist/remove')) {
    const user = requireUser();
    const map = wishlistMap();
    const key = String(user.id);
    const ids = new Set(map[key] || []);
    if (path.endsWith('add')) ids.add(Number(body.productId));
    else ids.delete(Number(body.productId));
    map[key] = [...ids];
    save(STORE.wishlist, map);
    return { success: true, message: path.endsWith('add') ? 'Added to wishlist.' : 'Removed from wishlist.' };
  }

  if (method === 'POST' && path === '/coupon/apply') {
    const code = String(body.code || '').trim().toUpperCase();
    const coupon = coupons().find((c) => c.code === code);
    if (!coupon || coupon.status === 0) return { success: false, message: 'Invalid coupon code.' };
    const subtotal = cartSubtotal((currentUser() || tokenUser() || {}).id);
    if (Number(coupon.minOrder) > subtotal) {
      return { success: false, message: `This coupon requires a minimum order of ₹ ${Number(coupon.minOrder).toLocaleString('en-IN')}.` };
    }
    if (coupon.endDate && new Date(coupon.endDate).getTime() < Date.now()) return { success: false, message: 'This coupon has expired.' };
    return { success: true, coupon, message: `Coupon "${coupon.code}" applied!` };
  }

  if (method === 'POST' && path === '/reviews') {
    const user = currentUser() || tokenUser();
    const product = productById(body.productId);
    const allReviews = reviews();
    const created = {
      id: newId(allReviews),
      productId: Number(body.productId) || body.productId,
      productName: product?.name || 'Product',
      userId: user?.id || null,
      userName: user?.name || 'Guest',
      userEmail: user?.email || '',
      rating: Number(body.rating) || 5,
      title: body.title || '',
      comment: body.comment || '',
      status: 'pending',
      createdAt: now(),
    };
    save(STORE.reviews, [...allReviews, created]);
    return { success: true, message: 'Thank you! Your review has been saved and will appear after approval (demo).' };
  }

  if (method === 'GET' && path === '/rate') {
    const product = productById(queryValue(query, params, 'product'));
    const user = currentUser() || tokenUser();
    if (!product) return { success: false, message: 'This rating link is invalid.' };
    const userOrders = orders().filter((o) => !user || String(o.userId) === String(user.id));
    const matchingOrder = userOrders.find((o) => (o.items || []).some((item) => String(item.productId) === String(product.id))) || userOrders[0] || orders()[0];
    const existing = reviews().some((r) => String(r.productId) === String(product.id) && String(r.userId) === String(user?.id || ''));
    return { success: true, product, order: matchingOrder, existing };
  }

  if (method === 'GET' && path === '/newsletter/subscribe') return { success: true, message: 'Subscribed (demo).' };

  if (method === 'POST' && path === '/newsletter/subscribe') {
    const email = String(body.email || '').trim().toLowerCase();
    const list = newsletter();
    if (list.some((s) => String(s.email).toLowerCase() === email)) {
      return { success: true, message: 'You are already subscribed (demo).' };
    }
    save(STORE.newsletter, [...list, { id: newId(list), email, status: 1, createdAt: now() }]);
    return { success: true, message: 'Thanks for subscribing! (Demo only — no email was sent.)' };
  }

  if (method === 'POST' && path === '/contact') {
    const list = contactMessages();
    save(STORE.contactMessages, [
      ...list,
      {
        id: newId(list),
        name: body.name || '',
        email: body.email || '',
        subject: body.subject || '',
        message: body.message || '',
        status: 'new',
        createdAt: now(),
      },
    ]);
    return {
      success: true,
      delivered: false,
      message: `Demo mode: your message was saved in this browser and would be sent to ${CONTACT_EMAIL} with subject "${CONTACT_SUBJECT}". No email was sent; use the pre-filled email link below.`,
    };
  }

  // ---------- Customer orders ----------
  if (method === 'POST' && path === '/orders') {
    const user = requireUser();
    const items = cartItems(user.id);
    if (!items.length) fail('Your cart is empty.');
    const subtotal = items.reduce((sum, item) => sum + Number(item.price) * Number(item.qty), 0);
    const coupon = coupons().find((c) => String(c.id) === String(body.couponId)) || null;
    let discount = 0;
    if (coupon) {
      const raw = coupon.discountType === 'percent' ? subtotal * Number(coupon.discountValue) / 100 : Number(coupon.discountValue);
      discount = Math.min(raw, Number(coupon.maxDiscount) || Infinity, subtotal);
    }
    const allOrders = orders();
    const created = {
      id: newId(allOrders),
      orderNumber: `BU${Date.now().toString().slice(-8)}`,
      userId: user.id,
      customerName: body.shipName || user.name || '',
      customerEmail: body.shipEmail || user.email || '',
      shippingName: body.shipName || user.name || '',
      shippingEmail: body.shipEmail || user.email || '',
      shippingPhone: body.shipPhone || user.phone || '',
      subtotal,
      discount,
      shipping: 0,
      tax: 0,
      total: subtotal - discount,
      paymentMethod: body.paymentMethod || 'upi',
      paymentStatus: 'paid',
      orderStatus: 'pending',
      couponId: coupon?.id || null,
      createdAt: now(),
      items: items.map((item, index) => ({
        id: `${Date.now()}-${index}`,
        productId: item.id,
        productName: item.name,
        productImage: item.image,
        price: Number(item.price),
        quantity: Number(item.qty),
        total: Number(item.price) * Number(item.qty),
      })),
      payments: [],
    };
    save(STORE.orders, [...allOrders, created]);
    const map = cartMap();
    map[String(user.id)] = [];
    save(STORE.cart, map);
    return { success: true, orderNumber: created.orderNumber, message: 'Demo order placed successfully. No payment was taken.' };
  }

  if (method === 'GET' && path === '/orders') {
    const user = currentUser() || tokenUser();
    const list = orders()
      .filter((o) => user && String(o.userId) === String(user.id))
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    return { orders: list.map(orderDetail) };
  }

  if (method === 'GET' && segments[0] === 'orders' && segments[1] === 'id' && segments[2]) {
    const order = orders().find((o) => String(o.id) === segments[2]);
    if (!order) fail('Order not found.', 404);
    return singleOrderResponse(order);
  }

  if (method === 'POST' && segments[0] === 'orders' && segments[2] === 'cancel') {
    const order = orders().find((o) => o.orderNumber === segments[1]);
    if (!order) fail('Order not found.', 404);
    save(STORE.orders, setOnList(orders(), order.id, { orderStatus: 'cancelled' }));
    return { success: true, message: 'Order cancelled (demo).' };
  }

  if (method === 'GET' && segments[0] === 'orders' && segments[1]) {
    const order = orders().find((o) => o.orderNumber === segments[1] || String(o.id) === segments[1]);
    if (!order) fail('Order not found.', 404);
    return singleOrderResponse(order);
  }

  // ---------- Admin auth and dashboard ----------
  if (method === 'POST' && path === '/admin/auth/login') {
    const found = admins().find((a) => String(a.email).toLowerCase() === String(body.email || '').toLowerCase() && a.password === body.password);
    if (!found) return { success: false, message: 'Invalid email or password.' };
    return { success: true, token: `demo-admin-token-${found.id}`, admin: publicAdmin(found) };
  }

  if (method === 'GET' && path === '/admin/auth/me') {
    const admin = tokenAdmin();
    return admin
      ? { success: true, admin: publicAdmin(admin) }
      : { success: false, message: 'Not authenticated as admin.' };
  }

  if (method === 'GET' && path === '/admin/dashboard') {
    const allOrders = orders();
    const allProducts = products();
    const allReviews = reviews();
    const statusBreakdown = {};
    allOrders.forEach((o) => { statusBreakdown[o.orderStatus] = (statusBreakdown[o.orderStatus] || 0) + 1; });
    const today = new Date().toDateString();
    return {
      totalSales: allOrders.filter((o) => o.orderStatus !== 'cancelled').reduce((sum, o) => sum + Number(o.total), 0),
      totalOrders: allOrders.length,
      todayOrders: allOrders.filter((o) => new Date(o.createdAt).toDateString() === today).length,
      totalCustomers: users().filter((u) => u.role !== 'admin').length,
      totalProducts: allProducts.length,
      totalSubscribers: newsletter().length,
      pendingOrders: allOrders.filter((o) => o.orderStatus === 'pending').length,
      pendingReviews: allReviews.filter((r) => r.status === 'pending').length,
      lowStockCount: allProducts.filter((p) => Number(p.stock) <= 5).length,
      pendingShipments: allOrders.filter((o) => ['confirmed', 'shipped'].includes(o.orderStatus)).length,
      statusBreakdown,
      recentOrders: allOrders.slice().sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)).slice(0, 5),
      lowStock: allProducts.filter((p) => Number(p.stock) <= 5).sort((a, b) => Number(a.stock) - Number(b.stock)).slice(0, 6),
    };
  }

  if (method === 'GET' && path === '/admin/settings') return settings();
  if (method === 'PUT' && path === '/admin/settings') {
    const updated = { ...settings(), ...body };
    save(STORE.settings, updated);
    return { ...updated, success: true, message: 'Settings saved successfully (demo).' };
  }

  if (method === 'GET' && path === '/admin/profile') {
    const admin = tokenAdmin() || currentAdmin() || admins()[0];
    return publicAdmin(admin);
  }

  if (method === 'PUT' && path === '/admin/profile') {
    const admin = tokenAdmin() || currentAdmin() || admins()[0];
    const patch = { ...body };
    if (patch.newPassword) {
      const stored = admins().find((a) => String(a.id) === String(admin.id));
      if (!stored || stored.password !== patch.currentPassword) fail('Current password is incorrect.');
      patch.password = patch.newPassword;
    }
    delete patch.currentPassword;
    delete patch.newPassword;
    delete patch.confirmPassword;
    save(STORE.admins, setOnList(admins(), admin.id, patch));
    return publicAdmin({ ...admin, ...patch });
  }

  // ---------- Admin catalogue CRUD ----------
  const collections = {
    products: { key: STORE.products, seed: seedProducts },
    categories: { key: STORE.categories, seed: seedCategories },
    banners: { key: STORE.banners, seed: seedBanners },
    coupons: { key: STORE.coupons, seed: seedCoupons },
    reviews: { key: STORE.reviews, seed: seedReviews },
    newsletter: { key: STORE.newsletter, seed: seedNewsletter },
    'contact-messages': { key: STORE.contactMessages, seed: seedContactMessages },
  };

  if (method === 'POST' && segments[0] === 'admin' && segments[1] === 'upload') {
    const type = queryValue(query, params, 'type') || 'products';
    const filename = type === 'categories' ? 'demo-category.svg'
      : type === 'banners' ? seedBanners[0].image
      : type === 'users' ? seedUsers[0].avatar
      : 'demo-1.svg';
    return { success: true, filename, image: filename, message: 'Demo upload: the file was not stored on a server.' };
  }

  if (method === 'GET' && segments[0] === 'admin' && segments[1] === 'products' && segments[3] === 'images') {
    return galleries()[String(segments[2])] || [];
  }

  if (method === 'POST' && segments[0] === 'admin' && segments[1] === 'products' && segments[3] === 'images') {
    const all = galleries();
    const key = String(segments[2]);
    const list = [...(all[key] || [])];
    list.push({ id: uid('img-'), image: body.image || 'demo-1.svg' });
    all[key] = list;
    save(STORE.galleries, all);
    return { success: true, message: 'Gallery image added (demo).' };
  }

  if (method === 'DELETE' && segments[0] === 'admin' && segments[1] === 'products' && segments[2] === 'images' && segments[3]) {
    const all = galleries();
    Object.keys(all).forEach((key) => {
      all[key] = all[key].filter((img) => String(img.id) !== String(segments[3]));
    });
    save(STORE.galleries, all);
    return { success: true, message: 'Gallery image removed (demo).' };
  }

  if (method === 'POST' && segments[0] === 'admin' && segments[1] === 'products' && segments[3] === 'stock') {
    save(STORE.products, setOnList(products(), segments[2], { stock: Number(body.stock) || 0 }));
    return { success: true, message: 'Stock updated (demo).' };
  }

  if (method === 'GET' && path === '/admin/newsletter/export') {
    const rows = [['Email', 'Subscribed On', 'Status'], ...newsletter().map((s) => [s.email, s.createdAt, s.status === 1 ? 'Active' : 'Inactive'])];
    return rows.map((row) => row.map(csvEscape).join(',')).join('\r\n');
  }

  if (method === 'PUT' && segments[0] === 'admin' && segments[1] === 'newsletter' && segments[3] === 'toggle') {
    const row = newsletter().find((s) => matchesId(s, segments[2]));
    if (!row) fail('Subscriber not found.', 404);
    save(STORE.newsletter, setOnList(newsletter(), segments[2], { status: row.status === 1 ? 0 : 1 }));
    return { success: true, message: 'Subscriber status updated (demo).' };
  }

  if (method === 'PUT' && segments[0] === 'admin' && segments[1] === 'contact-messages' && segments[3] === 'status') {
    save(STORE.contactMessages, setOnList(contactMessages(), segments[2], { status: body.status }));
    return { success: true, message: 'Message status updated (demo).' };
  }

  if (method === 'PUT' && segments[0] === 'admin' && segments[1] === 'reviews' && segments[3] === 'toggle') {
    const row = reviews().find((r) => matchesId(r, segments[2]));
    if (!row) fail('Review not found.', 404);
    save(STORE.reviews, setOnList(reviews(), segments[2], { status: row.status === 'approved' ? 'pending' : 'approved' }));
    return { success: true, message: 'Review status updated (demo).' };
  }

  if (method === 'GET' && path === '/admin/customers') {
    const allUsers = users().filter((u) => u.role !== 'admin');
    const allOrders = orders();
    const customers = allUsers.map((u) => {
      const ownOrders = allOrders.filter((o) => String(o.userId) === String(u.id));
      return {
        ...publicUser(u),
        ordersCount: ownOrders.length,
        spent: ownOrders.filter((o) => o.orderStatus !== 'cancelled').reduce((sum, o) => sum + Number(o.total), 0),
        lastOrder: ownOrders.length ? ownOrders.map((o) => o.createdAt).sort().pop() : null,
      };
    });
    return { customers };
  }

  if (method === 'GET' && segments[0] === 'admin' && segments[1] === 'customers' && segments[2]) {
    const customer = users().find((u) => matchesId(u, segments[2]));
    if (!customer) fail('Customer not found.', 404);
    const ownOrders = orders().filter((o) => String(o.userId) === String(customer.id));
    const ownReviews = reviews().filter((r) => String(r.userId) === String(customer.id));
    return {
      customer: publicUser(customer),
      orders: ownOrders,
      reviews: ownReviews,
      ordersCount: ownOrders.length,
      totalSpent: ownOrders.filter((o) => o.orderStatus !== 'cancelled').reduce((sum, o) => sum + Number(o.total), 0),
      wishlistCount: wishlistIds(customer.id).length,
    };
  }

  if (method === 'PUT' && segments[0] === 'admin' && segments[1] === 'customers' && segments[3] === 'status') {
    save(STORE.users, setOnList(users(), segments[2], { status: body.status }));
    return { success: true, message: 'Customer status updated (demo).' };
  }

  if (method === 'DELETE' && segments[0] === 'admin' && segments[1] === 'customers' && segments[2]) {
    save(STORE.users, removeFromList(users(), segments[2]));
    return { success: true, message: 'Customer deleted (demo).' };
  }

  if (method === 'GET' && path === '/admin/orders') {
    return orders().map((o) => ({ ...o, itemCount: (o.items || []).reduce((sum, item) => sum + Number(item.quantity || 0), 0) }));
  }

  if (method === 'GET' && segments[0] === 'admin' && segments[1] === 'orders' && segments[2]) {
    const order = orders().find((o) => matchesId(o, segments[2]));
    if (!order) fail('Order not found.', 404);
    return singleOrderResponse(order);
  }

  if (method === 'PUT' && segments[0] === 'admin' && segments[1] === 'orders' && segments[3] === 'status') {
    save(STORE.orders, setOnList(orders(), segments[2], { orderStatus: body.orderStatus }));
    return { success: true, message: 'Order status updated (demo).' };
  }

  for (const [name, config] of Object.entries(collections)) {
    const base = `/admin/${name}`;
    if (method === 'GET' && path === base) return seedStore(config.key, config.seed);
    if (method === 'POST' && path === base) {
      const list = seedStore(config.key, config.seed);
      const payload = name === 'products' ? normalizeProduct(body) : body;
      const created = { ...payload, id: newId(list), createdAt: body.createdAt || now(), usedCount: body.usedCount || 0, status: body.status ?? 1 };
      save(config.key, [...list, created]);
      return created;
    }
    if (method === 'PUT' && segments[0] === 'admin' && segments[1] === name && segments[2]) {
      const list = seedStore(config.key, config.seed);
      const existing = list.find((row) => matchesId(row, segments[2]));
      if (!existing) fail('Item not found.', 404);
      const patch = name === 'products' ? normalizeProduct(body) : body;
      const updated = setOnList(list, segments[2], patch);
      save(config.key, updated);
      return updated.find((row) => matchesId(row, segments[2]));
    }
    if (method === 'DELETE' && segments[0] === 'admin' && segments[1] === name && segments[2]) {
      save(config.key, removeFromList(seedStore(config.key, config.seed), segments[2]));
      return { success: true, message: 'Deleted (demo).' };
    }
  }

  // ---------- Legacy/unused endpoints ----------
  if (method === 'GET' && path === '/admin/newsletter') return newsletter();
  if (method === 'GET' && path === '/admin/contact-messages') return contactMessages();

  fail(`Demo mode has no handler for ${method} ${path}.`, 404);
};

const request = (method) => (url, body, config = {}) =>
  new Promise((resolve, reject) => {
    try {
      resolve({ data: dispatch(method, url, body, config), status: 200 });
    } catch (error) {
      reject(error);
    }
  });

const api = {
  // Config-style GET: the second argument is config, not a request body.
  get: (url, config = {}) => request('GET')(url, undefined, config),
  post: request('POST'),
  put: request('PUT'),
  patch: request('PATCH'),
  delete: (url, config = {}) => request('DELETE')(url, undefined, config),
};

export default api;
