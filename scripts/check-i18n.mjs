// Fails when new work leaves a language out, or writes visible text in a component: npm run check:i18n
import { readFileSync, readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import * as espree from "espree";
import { SUPPORTED_LANGUAGES } from "../src/i18n/languages.js";

const root = fileURLToPath(new URL("..", import.meta.url));
const errors = [];

// Components with text not yet in the dictionaries. This list only gets shorter:
// never add a file here. A new file is checked by default.
const PENDING = new Set([
  "src/components/ActivitiesFilter.jsx",
  "src/components/FilterItemsBy.jsx",
  "src/components/PhoneInput.jsx",
  "src/components/PlaceSlider.jsx",
  "src/components/SnowtrekAIChat/SnowtrekAIChat.jsx",
  "src/components/UploadImage.jsx",
  "src/components/UploadImageModal.jsx",
  "src/components/conditionalAccordion/ConditionalAccordion.jsx",
  "src/components/filterDestination/FilterDestination.jsx",
  "src/components/filterVideos/FilterVideos.jsx",
  "src/components/filterVideosShort/FilterVideosShort.jsx",
  "src/components/header/components/CartDrawer.jsx",
  "src/components/orderItemsBy/OrderItemsBy.jsx",
  "src/components/placeSearch/PlaceSearch.jsx",
  "src/components/recommendations/Recommendations.jsx",
  "src/components/videoPlayer/VideoPlayer.jsx",
  "src/components/videoShortPlayer/VideoShortPlayer.jsx",
  "src/pages/AboutUs.jsx",
  "src/pages/ActivityGuide.jsx",
  "src/pages/AreaGuide.jsx",
  "src/pages/CancellationPolicyPage.jsx",
  "src/pages/CheckoutPage.jsx",
  "src/pages/CityGuide.jsx",
  "src/pages/CountryGuide.jsx",
  "src/pages/RegionGuide.jsx",
  "src/pages/Short/Short.jsx",
  "src/pages/TermsAndConditionsPage.jsx",
  "src/pages/UserPage.jsx",
  "src/pages/admin/Admin.jsx",
  "src/pages/admin/components/AdminChoiceModal.jsx",
  "src/pages/admin/components/AdminMessageModal.jsx",
  "src/pages/admin/components/CollectorTab.jsx",
  "src/pages/admin/components/CountryTab.jsx",
  "src/pages/admin/components/SecurityKeysTab.jsx",
  "src/pages/admin/components/ShopServiceTab.jsx",
  "src/pages/admin/components/SuggestionsTab.jsx",
  "src/pages/admin/components/activityTab/ActivityTab.jsx",
  "src/pages/admin/components/activityTab/components/AddActivityModal.jsx",
  "src/pages/admin/components/adminHugeTable/AdminHugeTable.jsx",
  "src/pages/admin/components/adminTable/AdminTable.jsx",
  "src/pages/admin/components/areaTab/AreaTab.jsx",
  "src/pages/admin/components/areaTab/components/AddAreaModal.jsx",
  "src/pages/admin/components/cityTab/CityTab.jsx",
  "src/pages/admin/components/cityTab/components/AddCityModal.jsx",
  "src/pages/admin/components/clientLeadsTab/ClientLeadsTab.jsx",
  "src/pages/admin/components/clientLeadsTab/components/AddLeadModal.jsx",
  "src/pages/admin/components/clientLeadsTab/components/SendEmailModal.jsx",
  "src/pages/admin/components/destinationTab/DestinationTab.jsx",
  "src/pages/admin/components/destinationTab/components/AddDestinationModal.jsx",
  "src/pages/admin/components/newsTab/NewsTab.jsx",
  "src/pages/admin/components/newsTab/components/AddNewsModal.jsx",
  "src/pages/admin/components/regionTab/RegionTab.jsx",
  "src/pages/admin/components/regionTab/components/AddRegionModal.jsx",
  "src/pages/admin/components/shopsTab/ShopsTab.jsx",
  "src/pages/admin/components/shopsTab/components/EditShopModal.jsx",
  "src/pages/admin/components/shopsTab/components/ExtraList.jsx",
  "src/pages/admin/components/shopsTab/components/ShopAnalytics.jsx",
  "src/pages/admin/components/shopsTab/components/ShopBilling.jsx",
  "src/pages/admin/components/shopsTab/components/ShopDetails.jsx",
  "src/pages/admin/components/shopsTab/components/ShopLocations.jsx",
  "src/pages/admin/components/shopsTab/components/ShopServices.jsx",
  "src/pages/admin/components/shopsTab/components/StoreApplicationsPanel.jsx",
  "src/pages/admin/components/statsTab/StatsTab.jsx",
  "src/pages/admin/components/trackMapTab/TrackMapTab.jsx",
  "src/pages/admin/components/usersTab/UsersTab.jsx",
  "src/pages/businessActivate/BusinessActivate.jsx",
  "src/pages/businessDashboard/BusinessDashboard.jsx",
  "src/pages/channel/Channel.jsx",
  "src/pages/demoLasLenas/Cab.jsx",
  "src/pages/demoLasLenas/Panel.jsx",
  "src/pages/demoLasLenas/Slopes.jsx",
  "src/pages/demoLasLenas/Warnings.jsx",
  "src/pages/landing/components/LearnAbout.jsx",
  "src/pages/myProfile/MyProfile.jsx",
  "src/pages/myProfile/components/MenuNavigation.jsx",
  "src/pages/myProfile/components/createShopTab/CreateShopTab.jsx",
  "src/pages/myProfile/components/createShopTab/components/NewShopForm.jsx",
  "src/pages/myProfile/components/createShopTab/components/TermsForShops.jsx",
  "src/pages/myProfile/components/editUserModal/EditUserModal.jsx",
  "src/pages/myProfile/components/favoritesTab/FavoritesTab.jsx",
  "src/pages/myProfile/components/favoritesTab/components/FavoritesCard.jsx",
  "src/pages/myProfile/components/informationTab/InformationTab.jsx",
  "src/pages/myProfile/components/informationTab/components/ImageModal.jsx",
  "src/pages/myProfile/components/passwordModal/PasswordModal.jsx",
  "src/pages/myProfile/components/purchasesTab/PurchasesTab.jsx",
  "src/pages/myProfile/components/purchasesTab/components/PurchaseCard.jsx",
  "src/pages/myProfile/components/purchasesTab/components/ReviewModal.jsx",
  "src/pages/myProfile/components/purchasesTab/components/ShowReviewModal.jsx",
  "src/pages/myProfile/components/reviewsTab/ReviewsTab.jsx",
  "src/pages/myProfile/components/reviewsTab/components/ReviewCard.jsx",
  "src/pages/news/News.jsx",
  "src/pages/news/components/CardNew.jsx",
  "src/pages/service/Service.jsx",
  "src/pages/service/components/FAQ.jsx",
  "src/pages/service/components/Questions.jsx",
  "src/pages/service/components/ServiceCard.jsx",
  "src/pages/service/components/addToCartMenu/AddToCartMenu.jsx",
  "src/pages/service/components/addToCartMenu/components/ParticipantsModal.jsx",
  "src/pages/shop/components/CategorySlider.jsx",
  "src/pages/shop/components/InformationCard.jsx",
  "src/pages/shopChat/ShopChat.jsx",
  "src/pages/shopChat/components/ChatHeader.jsx",
  "src/pages/shopChat/components/InputMessage.jsx",
  "src/pages/shopChat/components/ListItems.jsx",
  "src/pages/shopProfile/components/MenuNavigation.jsx",
  "src/pages/shopProfile/components/SelectShopTab.jsx",
  "src/pages/shopProfile/components/availabilityTab/AvailabilityTab.jsx",
  "src/pages/shopProfile/components/availabilityTab/components/Calendar.jsx",
  "src/pages/shopProfile/components/billingTab/BillingTab.jsx",
  "src/pages/shopProfile/components/createServiceTab/CreateServiceTab.jsx",
  "src/pages/shopProfile/components/createServiceTab/components/ServiceDestinationsForm.jsx",
  "src/pages/shopProfile/components/createServiceTab/components/ServiceDetailsForm.jsx",
  "src/pages/shopProfile/components/createServiceTab/components/ServiceFAQForm.jsx",
  "src/pages/shopProfile/components/createServiceTab/components/ServiceImageForm.jsx",
  "src/pages/shopProfile/components/createServiceTab/components/ServiceIncludeForm.jsx",
  "src/pages/shopProfile/components/productsTab/ProductsTab.jsx",
  "src/pages/shopProfile/components/salesTab/SalesTab.jsx",
  "src/pages/shopProfile/components/salesTab/components/ContactSupportModal.jsx",
  "src/pages/shopProfile/components/salesTab/components/OrderDetail.jsx",
  "src/pages/shopProfile/components/salesTab/components/OrdersMobileCards.jsx",
  "src/pages/shopProfile/components/salesTab/components/OrdersTable.jsx",
  "src/pages/shopProfile/components/salesTab/components/SalesStadistics.jsx",
  "src/pages/shopProfile/components/servicesTab/ServicesTab.jsx",
  "src/pages/shopProfile/components/servicesTab/components/ServiceTable.jsx",
  "src/pages/shopProfile/components/shopTab/ShopTab.jsx",
  "src/pages/shopProfile/components/shopTab/components/AddUsersModal.jsx",
  "src/pages/shopProfile/components/shopTab/components/DescriptionModal.jsx",
  "src/pages/shopProfile/components/shopTab/components/EditShopModal.jsx",
  "src/pages/shopProfile/components/shopTab/components/ImageModal.jsx",
  "src/pages/shopProfile/components/shopTab/components/PoliciesModal.jsx",
  "src/pages/shopProfile/components/shopTab/components/Policy.jsx",
  "src/pages/shopProfile/components/updateServiceTab/UpdateServiceTab.jsx",
  "src/pages/shopProfile/components/updateServiceTab/components/ServiceDestinationsForm.jsx",
  "src/pages/shopProfile/components/updateServiceTab/components/ServiceDetailsForm.jsx",
  "src/pages/shopProfile/components/updateServiceTab/components/ServiceFAQForm.jsx",
  "src/pages/shopProfile/components/updateServiceTab/components/ServiceImageForm.jsx",
  "src/pages/shopProfile/components/updateServiceTab/components/ServiceIncludeForm.jsx",
  "src/pages/storeRegister/StoreRegister.jsx",
  "src/pages/userChat/UserChat.jsx",
  "src/pages/userChat/components/ChatHeader.jsx",
  "src/pages/userChat/components/InputMessage.jsx",
  "src/pages/userChat/components/ListItems.jsx",
]);

// Internal screens written in Spanish only, on purpose: their texts do not go in the
// dictionaries. Only the visible-text rule skips them; every other check still runs.
const SPANISH_ONLY = ["src/pages/admin/components/videosTab/"];

const flatten = (value, prefix = "", out = {}) => {
  for (const [key, child] of Object.entries(value))
    if (typeof child === "object") flatten(child, `${prefix}${key}.`, out);
    else out[prefix + key] = child;
  return out;
};
const dictionaries = Object.fromEntries(
  SUPPORTED_LANGUAGES.map((lang) => [lang, flatten(JSON.parse(readFileSync(`${root}src/i18n/locales/${lang}.json`, "utf8")))]),
);
const es = dictionaries.es;

const PLURAL = /_(zero|one|two|few|many|other)$/;
const variables = (text) => [...String(text).matchAll(/{{\s*([\w.]+)/g)].map((m) => m[1]).sort().join();

// what each language must have for a key of es.json
const required = (lang, key) => {
  // the privacy text is written in es and en; the other languages fall back to English
  if (key.startsWith("demoLasLenas.") || key.startsWith("privacy.")) return lang === "es" || lang === "en" ? [key] : [];
  if (lang === "en" && /^(activities|countries)\./.test(key)) return [];
  if (!PLURAL.test(key)) return [key];
  const base = key.replace(PLURAL, "");
  // a key with only "_other" is never used with one item
  if (!es[`${base}_one`]) return [`${base}_other`];
  // ponytail: "many" (es, fr, it, pt) only applies from a million up, which no count here reaches
  return new Intl.PluralRules(lang).resolvedOptions().pluralCategories.filter((c) => c !== "many").map((c) => `${base}_${c}`);
};

for (const lang of SUPPORTED_LANGUAGES)
  for (const key of new Set(Object.keys(es).flatMap((k) => required(lang, k)))) {
    const text = dictionaries[lang][key];
    const file = `src/i18n/locales/${lang}.json`;
    if (!text?.trim()) errors.push(`${file} [${lang}] ${key}: missing${PLURAL.test(key) ? " plural form" : ""}`);
    else {
      const source = es[key] ?? es[key.replace(PLURAL, "_other")];
      if (variables(text) !== variables(source))
        errors.push(`${file} [${lang}] ${key}: variables differ from es (${variables(source) || "none"} / ${variables(text) || "none"})`);
    }
  }

// ---- source files ----
const exists = (key) => key in es || `${key}_other` in es;
const namespaces = [...new Set(Object.keys(es).map((key) => key.split(".")[0]))];
const KEY_LIKE = new RegExp(`^(${namespaces.join("|")})(\\.\\w+)+$`);
const TEXT_ATTRIBUTES = ["placeholder", "title", "alt", "aria-label", "label", "helperText"];
// names that are the same in every language
const SAME_EVERYWHERE = /Snowtrekk|SnowtrekIA|WhatsApp|Instagram|Facebook|Las Leñas|laslenas\.com|OpenStreetMap contributors|Overture Maps|USGS|NOAA|Natural Earth|Track\b|U\$D|\S+@\S+\.\w+|^x$/g;
const visible = (text) => /\p{L}/u.test(text.trim().replace(SAME_EVERYWHERE, ""));

// the fixed strings an expression can put on screen
const fixed = (node) => {
  if (!node) return [];
  if (node.type === "Literal") return typeof node.value === "string" ? [node.value] : [];
  if (node.type === "TemplateLiteral") return [...node.quasis.map((q) => q.value.cooked), ...node.expressions.flatMap(fixed)];
  if (node.type === "ConditionalExpression") return [...fixed(node.consequent), ...fixed(node.alternate)];
  if (node.type === "LogicalExpression") return [...(node.operator === "&&" ? [] : fixed(node.left)), ...fixed(node.right)];
  if (node.type === "BinaryExpression" && node.operator === "+") return [...fixed(node.left), ...fixed(node.right)];
  return [];
};

function walk(node, visit, parent) {
  if (Array.isArray(node)) return node.forEach((child) => walk(child, visit, parent));
  if (!node || typeof node.type !== "string") return;
  visit(node, parent);
  for (const [key, child] of Object.entries(node)) if (key !== "loc") walk(child, visit, node);
}

const files = readdirSync(`${root}src`, { recursive: true })
  .map((f) => `src/${f.replaceAll("\\", "/")}`)
  .filter((f) => /\.jsx?$/.test(f));

for (const file of PENDING) if (!files.includes(file)) errors.push(`${file}: in the pending list but does not exist`);

for (const file of files) {
  const ast = espree.parse(readFileSync(root + file, "utf8").replace(/^﻿/, ""), {
    ecmaVersion: "latest",
    sourceType: "module",
    ecmaFeatures: { jsx: true },
    loc: true,
  });
  const texts = [];
  walk(ast, (node, parent) => {
    const at = `${file}:${node.loc.start.line}`;
    if (node.type === "CallExpression" && (node.callee.name === "t" || node.callee.property?.name === "t"))
      for (const key of fixed(node.arguments[0]))
        if (!key.endsWith(".") && !exists(key) && !node.arguments[1]?.properties?.some((p) => p.key.name === "defaultValue"))
          if (node.arguments[0].type !== "TemplateLiteral") errors.push(`${at} [es] ${key}: t() key does not exist`);
    // keys kept in constants or state, translated later
    if (node.type === "Literal" && typeof node.value === "string" && KEY_LIKE.test(node.value) && !parent.type.startsWith("Import"))
      if (!exists(node.value) && !(parent.callee?.name === "t")) errors.push(`${at} [es] ${node.value}: key does not exist`);

    if (node.type === "JSXText") texts.push([at, node.value]);
    if (node.type === "JSXExpressionContainer" && parent.type !== "JSXAttribute")
      for (const text of fixed(node.expression)) texts.push([at, text]);
    if (node.type === "JSXAttribute" && TEXT_ATTRIBUTES.includes(node.name.name))
      for (const text of fixed(node.value?.type === "JSXExpressionContainer" ? node.value.expression : node.value))
        texts.push([at, text]);
  });
  const found = texts.filter(([, text]) => visible(text));
  if (SPANISH_ONLY.some((folder) => file.startsWith(folder))) continue;
  if (!PENDING.has(file)) for (const [at, text] of found) errors.push(`${at}: visible text outside src/i18n/locales: "${text.trim()}"`);
  else if (!found.length) errors.push(`${file}: has no fixed text left, take it out of the pending list`);
}

if (errors.length) {
  console.error(errors.join("\n"));
  process.exit(1);
}
console.log(`i18n ok: ${SUPPORTED_LANGUAGES.length} languages, ${Object.keys(es).length} keys, ${PENDING.size} files pending`);
