// server.ts
import "dotenv/config";
import express from "express";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
var __filename = fileURLToPath(import.meta.url);
var __dirname = path.dirname(__filename);
var PORT = Number(process.env.PORT) || 3e3;
var DEFAULT_AYLAL_URL = "https://aylal.com";
var productCache = /* @__PURE__ */ new Map();
var CACHE_TTL_MS = 6e4;
function isPrivateOrLocalHostname(hostname) {
  const lower = hostname.toLowerCase();
  if (lower === "localhost" || lower === "127.0.0.1" || lower === "::1" || lower === "0.0.0.0" || lower.endsWith(".local") || lower === "169.254.169.254") {
    return true;
  }
  if (/^10\.\d+\.\d+\.\d+$/.test(lower)) return true;
  if (/^192\.168\.\d+\.\d+$/.test(lower)) return true;
  if (/^172\.(1[6-9]|2\d|3[0-1])\.\d+\.\d+$/.test(lower)) return true;
  return false;
}
function getSafeStoreOrigin() {
  const raw = (process.env.AYLAL_WC_URL || DEFAULT_AYLAL_URL).trim();
  try {
    const parsed = new URL(raw);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
      return DEFAULT_AYLAL_URL;
    }
    if (isPrivateOrLocalHostname(parsed.hostname)) {
      return DEFAULT_AYLAL_URL;
    }
    return parsed.origin;
  } catch {
    return DEFAULT_AYLAL_URL;
  }
}
function getWooCredentials() {
  const key = (process.env.AYLAL_WC_CONSUMER_KEY || "").trim();
  const secret = (process.env.AYLAL_WC_CONSUMER_SECRET || "").trim();
  const origin = getSafeStoreOrigin();
  return {
    configured: key.length > 0 && secret.length > 0,
    key,
    secret,
    origin
  };
}
function isSafeHttpUrl(raw) {
  if (typeof raw !== "string" || !raw.trim()) return false;
  try {
    const parsed = new URL(raw);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}
function stripHtmlTags(html) {
  if (typeof html !== "string") return "";
  return html.replace(/<[^>]*>/g, " ").replace(/&nbsp;/gi, " ").replace(/&amp;/gi, "&").replace(/&quot;/gi, '"').replace(/&#039;/gi, "'").replace(/\s+/g, " ").trim();
}
function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}
async function fetchWooRest(endpointPath, query = {}, init) {
  const creds = getWooCredentials();
  if (!creds.configured) {
    throw new Error("WOO_NOT_CONFIGURED");
  }
  const url = new URL(`/wp-json/wc/v3/${endpointPath.replace(/^\/+/, "")}`, creds.origin);
  Object.entries(query).forEach(([k, v]) => {
    if (v !== void 0 && v !== "") {
      url.searchParams.set(k, String(v));
    }
  });
  const authToken = Buffer.from(`${creds.key}:${creds.secret}`, "utf8").toString("base64");
  const headers = {
    Authorization: `Basic ${authToken}`,
    Accept: "application/json",
    "User-Agent": "Mozilla/5.0 (compatible; AYLALStudio/1.0; +https://studio.aylal.com)"
  };
  if (init?.body !== void 0) {
    headers["Content-Type"] = "application/json";
  }
  const response = await fetch(url.toString(), {
    method: init?.method || "GET",
    headers,
    body: init?.body !== void 0 ? JSON.stringify(init.body) : void 0,
    signal: AbortSignal.timeout(12e3)
  });
  const text = await response.text();
  let parsed = null;
  try {
    parsed = text ? JSON.parse(text) : null;
  } catch {
    parsed = { message: text.slice(0, 200) };
  }
  if (!response.ok) {
    const errMsg = parsed && typeof parsed === "object" && "message" in parsed && typeof parsed.message === "string" ? parsed.message : `WooCommerce HTTP ${response.status}`;
    const err = new Error(errMsg);
    err.statusCode = response.status;
    throw err;
  }
  return {
    status: response.status,
    data: parsed,
    headers: response.headers
  };
}
function mapWooProduct(raw) {
  const rawImages = Array.isArray(raw.images) ? raw.images : [];
  const images = rawImages.map((img) => img && typeof img === "object" && "src" in img ? img.src : null).filter(isSafeHttpUrl);
  const rawCategories = Array.isArray(raw.categories) ? raw.categories : [];
  const categories = rawCategories.map((cat) => cat && typeof cat === "object" && "name" in cat ? String(cat.name) : "").filter(Boolean);
  const rawAttributes = Array.isArray(raw.attributes) ? raw.attributes : [];
  const attributes = rawAttributes.map((attr) => {
    if (!attr || typeof attr !== "object") return null;
    const name = "name" in attr ? String(attr.name) : "";
    const options = "options" in attr && Array.isArray(attr.options) ? attr.options.map((o) => String(o)) : [];
    return name ? { name, options } : null;
  }).filter((a) => Boolean(a));
  return {
    id: Number(raw.id) || 0,
    name: typeof raw.name === "string" ? raw.name : "Produit AYLAL",
    slug: typeof raw.slug === "string" ? raw.slug : "",
    sku: typeof raw.sku === "string" ? raw.sku : "",
    permalink: isSafeHttpUrl(raw.permalink) ? raw.permalink : DEFAULT_AYLAL_URL,
    status: typeof raw.status === "string" ? raw.status : "publish",
    price: typeof raw.price === "string" ? raw.price : "",
    regularPrice: typeof raw.regular_price === "string" ? raw.regular_price : "",
    stockStatus: typeof raw.stock_status === "string" ? raw.stock_status : "instock",
    stockQuantity: typeof raw.stock_quantity === "number" ? raw.stock_quantity : null,
    categories,
    imageUrl: images[0] || null,
    images,
    shortDescription: stripHtmlTags(raw.short_description || raw.description),
    attributes
  };
}
function mapWooOrder(raw) {
  const status = typeof raw.status === "string" ? raw.status : "pending";
  const rawItems = Array.isArray(raw.line_items) ? raw.line_items : [];
  const items = rawItems.map((li) => {
    const itemObj = li && typeof li === "object" ? li : {};
    const imgObj = itemObj.image && typeof itemObj.image === "object" ? itemObj.image : null;
    return {
      productId: Number(itemObj.product_id) || 0,
      name: typeof itemObj.name === "string" ? itemObj.name : "Article AYLAL",
      sku: typeof itemObj.sku === "string" ? itemObj.sku : "",
      quantity: Math.max(1, Number(itemObj.quantity) || 1),
      subtotal: typeof itemObj.subtotal === "string" ? itemObj.subtotal : "0",
      imageUrl: imgObj && isSafeHttpUrl(imgObj.src) ? imgObj.src : null
    };
  });
  const num = typeof raw.number === "string" && raw.number ? `#${raw.number}` : `#${raw.id || "AYL"}`;
  return {
    id: Number(raw.id) || 0,
    orderNumber: num,
    status,
    isDelivered: status === "completed",
    dateCreated: typeof raw.date_created === "string" ? raw.date_created : (/* @__PURE__ */ new Date()).toISOString(),
    total: typeof raw.total === "string" ? raw.total : "0",
    currency: typeof raw.currency === "string" ? raw.currency : "MAD",
    items
  };
}
async function startServer() {
  const app = express();
  app.use(express.json({ limit: "512kb" }));
  app.get("/api/health", (_req, res) => {
    res.json({ ok: true });
  });
  app.get("/api/aylal/status", (_req, res) => {
    const creds = getWooCredentials();
    res.json({
      configured: creds.configured,
      storeUrl: creds.origin
    });
  });
  app.post("/api/aylal/verify-customer", async (req, res) => {
    const body = req.body || {};
    const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    if (!isValidEmail(email)) {
      res.status(400).json({ error: "Adresse e-mail invalide." });
      return;
    }
    const creds = getWooCredentials();
    if (!creds.configured) {
      const demoVerified = email === "salma@salma-wear.ma";
      res.json({
        configured: false,
        registered: demoVerified,
        demoFallback: demoVerified,
        customer: demoVerified ? {
          email,
          name: "Salma Berrada",
          companyName: "Salma Wear",
          city: "Casablanca",
          phone: "+212 6 61 22 33 44"
        } : null,
        ordersCount: demoVerified ? 1 : 0,
        deliveredCount: demoVerified ? 1 : 0,
        message: demoVerified ? "Compte client AYLAL de d\xE9monstration v\xE9rifi\xE9." : "API WooCommerce non configur\xE9e : seuls les clients enregistr\xE9s sur aylal.com peuvent se connecter avec un compte AYLAL."
      });
      return;
    }
    try {
      const [customersRes, ordersRes] = await Promise.allSettled([
        fetchWooRest("customers", {
          email,
          per_page: 5
        }),
        fetchWooRest("orders", {
          search: email,
          per_page: 25
        })
      ]);
      const rawCustomers = customersRes.status === "fulfilled" && Array.isArray(customersRes.value.data) ? customersRes.value.data : [];
      const matchedCustomer = rawCustomers.find(
        (c) => typeof c.email === "string" && c.email.trim().toLowerCase() === email
      );
      const rawOrders = ordersRes.status === "fulfilled" && Array.isArray(ordersRes.value.data) ? ordersRes.value.data : [];
      const matchingOrders = rawOrders.filter((ord) => {
        const billing = ord.billing && typeof ord.billing === "object" ? ord.billing : null;
        return typeof billing?.email === "string" && billing.email.trim().toLowerCase() === email;
      });
      const registered = Boolean(matchedCustomer) || matchingOrders.length > 0;
      if (!registered) {
        res.json({
          configured: true,
          registered: false,
          ordersCount: 0,
          deliveredCount: 0,
          customer: null,
          message: "Aucun compte client enregistr\xE9 trouv\xE9 sur aylal.com pour cet e-mail."
        });
        return;
      }
      const billingObj = (matchedCustomer?.billing && typeof matchedCustomer.billing === "object" ? matchedCustomer.billing : null) || (matchingOrders[0]?.billing && typeof matchingOrders[0].billing === "object" ? matchingOrders[0].billing : null);
      const firstName = typeof matchedCustomer?.first_name === "string" && matchedCustomer.first_name || typeof billingObj?.first_name === "string" && billingObj.first_name || "";
      const lastName = typeof matchedCustomer?.last_name === "string" && matchedCustomer.last_name || typeof billingObj?.last_name === "string" && billingObj.last_name || "";
      const fullName = `${firstName} ${lastName}`.trim();
      const company = typeof billingObj?.company === "string" && billingObj.company.trim() || fullName || "Ma Marque AYLAL";
      const city = typeof billingObj?.city === "string" ? billingObj.city.trim() : "";
      const phone = typeof billingObj?.phone === "string" ? billingObj.phone.trim() : "";
      const deliveredCount = matchingOrders.filter((o) => o.status === "completed").length;
      res.json({
        configured: true,
        registered: true,
        customer: {
          email,
          name: fullName || company,
          companyName: company,
          city,
          phone
        },
        ordersCount: matchingOrders.length,
        deliveredCount
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : "Erreur v\xE9rification aylal.com";
      res.status(502).json({
        configured: true,
        registered: false,
        ordersCount: 0,
        deliveredCount: 0,
        error: `Impossible de v\xE9rifier le compte client sur aylal.com : ${message}`
      });
    }
  });
  app.get("/api/aylal/products", async (req, res) => {
    const creds = getWooCredentials();
    if (!creds.configured) {
      res.json({
        configured: false,
        live: false,
        storeUrl: creds.origin,
        total: 0,
        totalPages: 0,
        products: [],
        message: "Ajoutez AYLAL_WC_CONSUMER_KEY et AYLAL_WC_CONSUMER_SECRET dans Settings \u2192 Secrets pour afficher les produits r\xE9els de aylal.com."
      });
      return;
    }
    const page = Math.min(20, Math.max(1, Number(req.query.page) || 1));
    const perPage = Math.min(50, Math.max(1, Number(req.query.per_page) || 24));
    const search = typeof req.query.search === "string" ? req.query.search.trim().slice(0, 80) : "";
    const cacheKey = `${creds.origin}:${page}:${perPage}:${search}`;
    const cached = productCache.get(cacheKey);
    if (cached && cached.expiresAt > Date.now()) {
      res.json({
        configured: true,
        live: true,
        storeUrl: creds.origin,
        ...cached.data
      });
      return;
    }
    try {
      const result = await fetchWooRest("products", {
        status: "publish",
        page,
        per_page: perPage,
        search: search || void 0
      });
      const products = Array.isArray(result.data) ? result.data.map(mapWooProduct) : [];
      const total = Number(result.headers.get("x-wp-total")) || products.length;
      const totalPages = Number(result.headers.get("x-wp-totalpages")) || 1;
      const payload = { total, totalPages, products };
      productCache.set(cacheKey, {
        expiresAt: Date.now() + CACHE_TTL_MS,
        data: payload
      });
      res.json({
        configured: true,
        live: true,
        storeUrl: creds.origin,
        ...payload
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : "Erreur WooCommerce aylal.com";
      res.status(502).json({
        configured: true,
        live: false,
        storeUrl: creds.origin,
        total: 0,
        totalPages: 0,
        products: [],
        error: `Impossible de contacter l\u2019API WooCommerce de aylal.com : ${message}`
      });
    }
  });
  app.get("/api/aylal/orders", async (req, res) => {
    const creds = getWooCredentials();
    const email = typeof req.query.email === "string" ? req.query.email.trim().toLowerCase() : "";
    if (!isValidEmail(email)) {
      res.status(400).json({ error: "Adresse e-mail client invalide." });
      return;
    }
    if (!creds.configured) {
      res.json({
        configured: false,
        live: false,
        orders: [],
        message: "API WooCommerce aylal.com non configur\xE9e sur le serveur."
      });
      return;
    }
    try {
      const result = await fetchWooRest("orders", {
        search: email,
        per_page: 25
      });
      const matching = (Array.isArray(result.data) ? result.data : []).filter((ord) => {
        const billing = ord.billing && typeof ord.billing === "object" ? ord.billing : null;
        return typeof billing?.email === "string" && billing.email.trim().toLowerCase() === email;
      });
      const orders = matching.map(mapWooOrder);
      res.json({
        configured: true,
        live: true,
        orders
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : "Erreur WooCommerce";
      res.status(502).json({
        configured: true,
        live: false,
        orders: [],
        error: `Synchronisation commandes aylal.com impossible : ${message}`
      });
    }
  });
  app.post("/api/aylal/orders", async (req, res) => {
    const creds = getWooCredentials();
    if (!creds.configured) {
      res.status(503).json({
        configured: false,
        error: "Ajoutez AYLAL_WC_CONSUMER_KEY et AYLAL_WC_CONSUMER_SECRET dans Secrets pour cr\xE9er une commande WooCommerce."
      });
      return;
    }
    const body = req.body || {};
    const email = typeof body.customerEmail === "string" ? body.customerEmail.trim().toLowerCase() : "";
    const customerName = typeof body.customerName === "string" ? body.customerName.trim().slice(0, 120) : "";
    const customerNote = typeof body.customerNote === "string" ? body.customerNote.trim().slice(0, 500) : "";
    const rawItems = Array.isArray(body.items) ? body.items : [];
    if (!isValidEmail(email) || customerName.length < 2 || rawItems.length === 0) {
      res.status(400).json({ error: "E-mail, nom client et au moins 1 article sont requis." });
      return;
    }
    const lineItems = rawItems.map((it) => {
      if (!it || typeof it !== "object") return null;
      const productId = Number(it.productId);
      const quantity = Math.min(1e5, Math.max(1, Math.floor(Number(it.quantity) || 0)));
      if (!Number.isInteger(productId) || productId <= 0 || quantity <= 0) return null;
      return { product_id: productId, quantity };
    }).filter((x) => Boolean(x));
    if (lineItems.length === 0) {
      res.status(400).json({ error: "Articles WooCommerce invalides." });
      return;
    }
    const [firstName, ...restName] = customerName.split(/\s+/);
    try {
      const created = await fetchWooRest("orders", {}, {
        method: "POST",
        body: {
          status: "on-hold",
          billing: {
            first_name: firstName || customerName,
            last_name: restName.join(" ") || "Studio",
            email
          },
          customer_note: customerNote,
          line_items: lineItems
        }
      });
      res.status(201).json({
        ok: true,
        order: mapWooOrder(created.data)
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : "Erreur cr\xE9ation commande WooCommerce";
      res.status(502).json({ error: message });
    }
  });
  const isCompiledServerJs = path.basename(__filename) === "server.js";
  const distDir = path.resolve(__dirname, "dist");
  const hasBuiltDist = fs.existsSync(path.resolve(distDir, "index.html"));
  const isProduction = process.env.NODE_ENV === "production" || isCompiledServerJs && hasBuiltDist && process.env.NODE_ENV !== "development";
  if (!isProduction) {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa"
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(distDir));
    app.get("*", (_req, res) => {
      const indexPath = path.resolve(distDir, "index.html");
      if (!indexPath.startsWith(distDir + path.sep) || !fs.existsSync(indexPath)) {
        res.status(404).send("Build not found");
        return;
      }
      res.sendFile(indexPath);
    });
  }
  app.listen(PORT, "0.0.0.0", () => {
    console.log(`AYLAL Studio server running on http://0.0.0.0:${PORT}`);
  });
}
startServer().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
