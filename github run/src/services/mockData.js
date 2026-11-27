// Frontend-only demo data. Nothing here talks to a server or database.

const DAY = 24 * 60 * 60 * 1000;

export const daysAgo = (days) => new Date(Date.now() - days * DAY).toISOString();
export const now = () => new Date().toISOString();
export const uid = (prefix = '') =>
  `${prefix}${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;

export const CONTACT_EMAIL = 'b.unique.handmade.jewellry@gmail.com';
export const CONTACT_SUBJECT = 'Contact Form Message';
export const CONTACT_PHONE = '+91 8807883114';
export const CONTACT_WHATSAPP_NUMBER = '918807883114';
export const CONTACT_INSTAGRAM = 'https://www.instagram.com/b.unique.handmade.jewellery/';

export const STORE = {
  users: 'bunique_demo_users',
  admins: 'bunique_demo_admins',
  products: 'bunique_demo_products',
  categories: 'bunique_demo_categories',
  banners: 'bunique_demo_banners',
  coupons: 'bunique_demo_coupons',
  settings: 'bunique_demo_settings',
  orders: 'bunique_demo_orders',
  cart: 'bunique_demo_cart',
  wishlist: 'bunique_demo_wishlist',
  reviews: 'bunique_demo_reviews',
  galleries: 'bunique_demo_galleries',
  newsletter: 'bunique_demo_newsletter',
  contactMessages: 'bunique_demo_contact_messages',
  resetTokens: 'bunique_demo_reset_tokens',
  verifyTokens: 'bunique_demo_verify_tokens',
};

const category = (id, name, slug, description, sortOrder) => ({
  id,
  name,
  slug,
  description,
  sortOrder,
  status: 1,
  image: 'demo-category.svg',
  createdAt: daysAgo(300 - id * 10),
});

export const seedCategories = [
  category(1, 'Necklaces', 'necklaces', 'Handcrafted necklaces for every occasion.', 1),
  category(2, 'Earrings', 'earrings', 'Statement jhumkas, drops and studs.', 2),
  category(3, 'Rings', 'rings', 'Delicate bands and statement rings.', 3),
  category(4, 'Bracelets', 'bracelets', 'Bangles, cuffs and layered chains.', 4),
  category(5, 'Jewellery Sets', 'sets', 'Complete bridal and festive sets.', 5),
];

const product = (config) => ({
  sku: `BU-${String(config.id).padStart(4, '0')}`,
  oldPrice: '',
  weight: '12 g',
  material: 'Gold-plated brass',
  featured: false,
  isNew: false,
  isBestSeller: false,
  status: 1,
  views: 0,
  createdAt: daysAgo(60 - config.id),
  ...config,
});

export const seedProducts = [
  product({
    id: 1,
    name: 'Gold Harmony Necklace',
    slug: 'gold-harmony-necklace',
    category: seedCategories[0],
    price: 4299,
    oldPrice: 5499,
    image: 'demo-1.svg',
    shortDescription: 'A warm gold-toned necklace with a timeless hand-finished pendant.',
    description: 'Handcrafted by our artisans with a polished gold finish and an adjustable chain. A versatile piece for festive wear and everyday layering.',
    stock: 8,
    featured: true,
    isNew: true,
    isBestSeller: true,
    material: 'Gold-plated brass',
    weight: '18 g',
  }),
];

export const seedBanners = [
  { id: 1, title: 'Handmade Jewellery', subtitle: 'Crafted with love, worn with pride', image: '1785841558_dd87523c.jpg', link: '/shop', position: 'home_slider', sortOrder: 1, status: 1, createdAt: daysAgo(90) },
  { id: 2, title: 'Festive Collection', subtitle: 'Up to 30% off on kundan sets', image: '', link: '/shop?filter=sale', position: 'home_slider', sortOrder: 2, status: 1, createdAt: daysAgo(60) },
  { id: 3, title: 'New Arrivals', subtitle: 'Freshly crafted pieces, just for you', image: '', link: '/shop?filter=newest', position: 'home_slider', sortOrder: 3, status: 1, createdAt: daysAgo(20) },
];

export const seedCoupons = [
  { id: 1, code: 'WELCOME10', discountType: 'percent', discountValue: 10, minOrder: 0, maxDiscount: 500, usageLimit: 0, perUserLimit: 1, usedCount: 0, startDate: daysAgo(365).slice(0, 10), endDate: '2030-12-31', status: 1, createdAt: daysAgo(100) },
  { id: 2, code: 'FESTIVE15', discountType: 'percent', discountValue: 15, minOrder: 2999, maxDiscount: 1500, usageLimit: 100, perUserLimit: 2, usedCount: 12, startDate: daysAgo(60).slice(0, 10), endDate: '2030-12-31', status: 1, createdAt: daysAgo(60) },
  { id: 3, code: 'FLAT500', discountType: 'fixed', discountValue: 500, minOrder: 4999, maxDiscount: '', usageLimit: 50, perUserLimit: 1, usedCount: 8, startDate: daysAgo(30).slice(0, 10), endDate: '2030-12-31', status: 1, createdAt: daysAgo(30) },
];

export const seedSettings = {
  site_name: 'B.unique',
  site_tagline: 'Handmade Jewellery',
  site_email: CONTACT_EMAIL,
  site_phone: CONTACT_PHONE,
  site_whatsapp: CONTACT_WHATSAPP_NUMBER,
  whatsapp: `https://wa.me/${CONTACT_WHATSAPP_NUMBER}`,
  currency: '₹',
  currency_code: 'INR',
  tax_percent: 0,
  returns_days: 7,
  facebook: '#',
  instagram: CONTACT_INSTAGRAM,
  twitter: '#',
  youtube: '#',
  site_address: 'Chennai, Tamil Nadu, India',
  about_us: 'B.unique creates handcrafted jewellery inspired by Indian traditions and everyday elegance. Every piece is finished by hand with Close attention to detail.',
  returns_policy: 'Items can be returned within 7 days of delivery in original condition. Made-to-order and custom pieces are not eligible for return.',
  smtp_host: 'smtp.gmail.com',
  smtp_port: '587',
  smtp_secure: 'tls',
  smtp_username: '',
  smtp_password: '',
  smtp_from_email: CONTACT_EMAIL,
  smtp_from_name: 'B.unique',
  demo_notice: 'Frontend-only demo: no email is sent from this site.',
};

const user = (config) => ({
  role: 'user',
  status: 'active',
  country: 'India',
  avatar: '1785842983_d908ffef.jpeg',
  emailVerifiedAt: daysAgo(50),
  createdAt: daysAgo(120),
  ...config,
});

export const seedUsers = [
  user({ id: 1, name: 'Demo Customer', email: 'user@example.com', password: 'user@123', phone: CONTACT_PHONE, address: '12, Lake View Road', city: 'Chennai', state: 'Tamil Nadu', zip: '600001' }),
  user({ id: 2, name: 'Ananya Sharma', email: 'ananya@example.com', password: 'demo123', phone: CONTACT_PHONE, city: 'Mumbai', state: 'Maharashtra', zip: '400001', ordersCount: 2, spent: 8798 }),
  user({ id: 3, name: 'Priya Patel', email: 'priya@example.com', password: 'demo123', phone: CONTACT_PHONE, city: 'Ahmedabad', state: 'Gujarat', zip: '380001', emailVerifiedAt: null, status: 'active' }),
  user({ id: 4, name: 'Ritu Verma', email: 'ritu@example.com', password: 'demo123', phone: CONTACT_PHONE, city: 'Delhi', state: 'Delhi', zip: '110001', status: 'banned' }),
];

export const seedAdmins = [
  {
    id: 1001,
    name: 'Admin User',
    email: 'admin10@gmail.com',
    password: 'admin@#123',
    role: 'super_admin',
    status: 'active',
    avatar: '1785842983_d908ffef.jpeg',
    createdAt: daysAgo(200),
  },
];

const orderItem = (id, productRef, quantity) => ({
  id,
  productId: productRef.id,
  productName: productRef.name,
  productImage: productRef.image,
  price: Number(productRef.price),
  quantity,
  total: Number(productRef.price) * quantity,
});

const order = (config) => {
  const subtotal = config.items.reduce((sum, item) => sum + Number(item.total), 0);
  const discount = Number(config.discount || 0);
  const shipping = Number(config.shipping || 0);
  const tax = Number(config.tax || 0);
  return {
    couponId: null,
    paymentStatus: 'paid',
    shipping: 0,
    tax: 0,
    ...config,
    subtotal,
    total: subtotal - discount + shipping + tax,
  };
};

export const seedOrders = [
  order({
    id: 5001,
    orderNumber: 'BU20260001',
    userId: 1,
    customerName: 'Demo Customer',
    customerEmail: 'user@example.com',
    shippingName: 'Demo Customer',
    shippingEmail: 'user@example.com',
    shippingPhone: CONTACT_PHONE,
    orderStatus: 'delivered',
    paymentMethod: 'upi',
    createdAt: daysAgo(25),
    items: [orderItem(1, seedProducts[0], 1), orderItem(2, seedProducts[0], 1)],
  }),
  order({
    id: 5002,
    orderNumber: 'BU20260002',
    userId: 1,
    customerName: 'Demo Customer',
    customerEmail: 'user@example.com',
    shippingName: 'Demo Customer',
    shippingEmail: 'user@example.com',
    shippingPhone: CONTACT_PHONE,
    orderStatus: 'shipped',
    paymentMethod: 'upi',
    createdAt: daysAgo(6),
    items: [orderItem(3, seedProducts[0], 1)],
  }),
  order({
    id: 5003,
    orderNumber: 'BU20260003',
    userId: 2,
    customerName: 'Ananya Sharma',
    customerEmail: 'ananya@example.com',
    shippingName: 'Ananya Sharma',
    shippingEmail: 'ananya@example.com',
    shippingPhone: CONTACT_PHONE,
    orderStatus: 'confirmed',
    paymentMethod: 'upi',
    discount: 429,
    couponId: 1,
    createdAt: daysAgo(2),
    items: [orderItem(4, seedProducts[0], 1), orderItem(5, seedProducts[0], 1)],
  }),
  order({
    id: 5004,
    orderNumber: 'BU20260004',
    userId: 2,
    customerName: 'Ananya Sharma',
    customerEmail: 'ananya@example.com',
    shippingName: 'Ananya Sharma',
    shippingEmail: 'ananya@example.com',
    shippingPhone: CONTACT_PHONE,
    orderStatus: 'pending',
    paymentMethod: 'upi',
    createdAt: daysAgo(0),
    items: [orderItem(6, seedProducts[0], 2)],
  }),
];

export const seedReviews = [
  { id: 1, productId: 1, productName: 'Gold Harmony Necklace', userId: 2, userName: 'Ananya Sharma', userEmail: 'ananya@example.com', rating: 5, title: 'Beautiful finish', comment: 'Even prettier in person. The packaging was lovely too.', status: 'approved', createdAt: daysAgo(12) },
  { id: 2, productId: 1, productName: 'Gold Harmony Necklace', userId: 3, userName: 'Priya Patel', userEmail: 'priya@example.com', rating: 4, title: 'Great quality', comment: 'Good quality for the price and the chain length is perfect.', status: 'approved', createdAt: daysAgo(8) },
  { id: 3, productId: 1, productName: 'Gold Harmony Necklace', userId: 1, userName: 'Demo Customer', userEmail: 'user@example.com', rating: 5, title: 'My everyday favourite', comment: 'The finish is lovely and it pairs well with everything.', status: 'pending', createdAt: daysAgo(3) },
];

export const seedNewsletter = [
  { id: 1, email: 'ananya@example.com', status: 1, createdAt: daysAgo(80) },
  { id: 2, email: 'priya@example.com', status: 1, createdAt: daysAgo(45) },
  { id: 3, email: 'ritu@example.com', status: 0, createdAt: daysAgo(15) },
];

export const seedContactMessages = [
  { id: 1, name: 'Priya Patel', email: 'priya@example.com', subject: 'Question about a necklace', message: 'Is the Gold Harmony Necklace available with a longer chain?', status: 'new', createdAt: daysAgo(1) },
  { id: 2, name: 'Rahul Verma', email: 'rahul@example.com', subject: 'Bulk order', message: 'Do you offer bulk orders for wedding favours?', status: 'read', createdAt: daysAgo(9) },
];

export const seedGalleries = seedProducts.reduce((acc, p) => {
  acc[p.id] = [{ id: `${p.id}-g1`, image: p.image }];
  return acc;
}, {});
