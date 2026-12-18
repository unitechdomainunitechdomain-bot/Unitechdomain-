"use strict";
(async function startSite() {
const config = await window.loadUnitechConfig();
const $ = selector => document.querySelector(selector);
const all = selector => Array.from(document.querySelectorAll(selector));
const paths = {
  phone: '<path d="M8 3 5 4c-2 1-2 3-1 6 2 5 6 9 11 11 3 1 5 0 6-2l1-3-5-2-2 3c-3-1-6-4-8-7l3-2z"/>',
  tools: '<path d="m14 5 4 4 3-3a6 6 0 0 1-8 8l-7 7a2.1 2.1 0 0 1-3-3l7-7a6 6 0 0 1 7-8z"/>',
  chat: '<path d="M21 11.5a9 9 0 0 1-13 8L3 21l1.6-5A9 9 0 1 1 21 11.5z"/><path d="M8 10h8m-8 4h5"/>',
  menu: '<path d="M3 6h18M3 12h18M3 18h18"/>',
  monitor: '<rect x="2" y="3" width="20" height="15" rx="2"/><path d="M8 21h8m-4-3v3"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/>',
  power: '<path d="M12 2v10M6.5 5.3a9 9 0 1 0 11 0"/>',
  sound: '<path d="M3 9h4l5-5v16l-5-5H3zM15 8q4 4 0 8m3-11q7 7 0 14"/>',
  wifi: '<path d="M2 8q10-9 20 0M5 12q7-7 14 0M8 16q4-4 8 0"/><circle cx="12" cy="20" r="1"/>',
  hdmi: '<path d="M3 8h18v5l-4 4H7l-4-4zM7 11h10"/>',
  lines: '<rect x="2" y="4" width="20" height="15" rx="2"/><path d="M7 6v11m5-11v11m5-11v11"/>',
  cracked: '<rect x="2" y="4" width="20" height="15" rx="2"/><path d="m14 4-5 7 5-1-3 9"/>',
  restart: '<path d="M3 11a9 9 0 1 1 2 7m-2-5v-6m0 6h6"/>',
  remote: '<rect x="7" y="2" width="10" height="20" rx="3"/><circle cx="12" cy="8" r="2"/><path d="M10 14h4m-4 3h4"/>',
  more: '<circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/>',
  label: '<path d="M3 3h9l9 9-9 9-9-9z"/><circle cx="8" cy="8" r="1.5"/>',
  mail: '<rect x="2" y="4" width="20" height="16" rx="3"/><path d="m3 6 9 7 9-7"/>'
};
const icon = name => '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true">'+paths[name]+'</svg>';
all("[data-i]").forEach(el => el.outerHTML = icon(el.dataset.i));
const waURL = message => 'https://wa.me/'+config.whatsapp+'?text='+encodeURIComponent(message);
const hello = 'Hello '+config.name+', I would like to enquire about a TV repair.';
document.title = config.metaTitle;
document.querySelector('meta[name="description"]').content = config.metaDescription;
all("[data-content]").forEach(element => {
  const value = config[element.dataset.content];
  if (value) element.textContent = value;
});
all("[data-asset-src]").forEach(element => {
  const value = config[element.dataset.assetSrc];
  if (value) element.src = value;
});
all("[data-asset-srcset]").forEach(element => {
  const value = config[element.dataset.assetSrcset];
  if (value) element.srcset = value;
});
all("[data-business-name]").forEach(element => element.textContent = config.name);
all("[data-optional-content]").forEach(element => {
  const value = config[element.dataset.optionalContent];
  element.hidden = !value;
  const target = element.querySelector("[data-value]");
  if (target) target.textContent = value;
});
all("[data-contact]").forEach(el => {
  const type = el.dataset.contact;
  if (type === "email" && !config.email) {
    el.hidden = true;
    return;
  }
  el.href = type === "call" ? "tel:"+config.phone : type === "email" ? "mailto:"+config.email : waURL(hello);
  if (type.endsWith("wa")) {el.target="_blank";el.rel="noopener"}
  if(type==="call") el.setAttribute("aria-label","Call "+config.phoneDisplay);
});
all("[data-contact-text]").forEach(el => el.textContent = el.dataset.contactText === "phone" ? config.phoneDisplay : config.email);
$("#year").textContent = new Date().getFullYear();

function choiceButtons(parent, entries, initial, change) {
  const items = entries.map(([value, label]) => {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = label;
    button.dataset.value = value;
    button.onclick = () => select(value);
    parent.append(button);
    return button;
  });
  function select(value) {
    items.forEach(button => button.setAttribute("aria-pressed", String(button.dataset.value === value)));
    change(value);
  }
  select(initial);
}
choiceButtons($("#preview-modes"), [["restored","Restored"],["lines","Lines"],["dim","Backlight"],["power","No power"]],"restored",
  value => { $(".hero-photo").dataset.mode=value; });
choiceButtons($("#compare-modes"), [["lines","Display lines"],["dim","Backlight"],["power","No power"]],"lines",
  value => $("#comparison").dataset.mode=value);
$("#compare-slider").oninput = event => $("#comparison").style.setProperty("--split",event.target.value+"%");

const services = [
  ["Screen repair", "Cracked panels, dead pixels, vertical lines and colour bleeding.", "unitech-led-repair"],
  ["Backlight repair", "Dim display, half-lit picture or a black screen with sound.", "unitech-led-repair"],
  ["Power issues", "TV will not turn on, keeps restarting or shuts off.", "unitech-circuit-board"],
  ["Port repair", "HDMI, USB and AV port repair or replacement.", "unitech-circuit-board"],
  ["Smart TV software", "Firmware updates, app crashes, factory resets and Android TV issues.", "unitech-technician"],
  ["Audio problems", "No sound, distorted audio and speaker or audio IC faults.", "unitech-technician"],
  ["Mainboard repair", "Freezing, random reboots and distorted images.", "unitech-circuit-board"],
  ["Overheating fix", "Shutdowns caused by heat, blocked vents or fan problems.", "unitech-circuit-board"],
  ["Remote control repair", "Unresponsive buttons, IR sensor faults and pairing issues.", "unitech-technician"],
  ["Wi-Fi & network", "Connection, wireless module and Smart TV network issues.", "unitech-technician"],
  ["T-Con board repair", "Half-screen displays and horizontal or vertical lines.", "unitech-led-repair"],
  ["OLED & QLED repair", "Premium television servicing, calibration and component repair.", "unitech-hero"],
  ["Capacitor replacement", "Power-board and mainboard component replacement.", "unitech-circuit-board"],
  ["TV wall mounting", "Bracket supply, cable management and HDMI routing.", "unitech-installation"],
  ["Annual maintenance", "Annual service support, diagnostics and repair planning.", "unitech-workshop"]
];
const serviceCatalog = $("#service-catalog");
services.forEach(([name, description, image], index) => {
  const article = document.createElement("article");
  article.className = "service-card";
  article.hidden = true;
  article.innerHTML = '<img src="assets/'+image+'.png" loading="lazy" alt=""><div><h3></h3><p></p><a class="text-link" >Ask on WhatsApp</a></div>';
  article.querySelector("h3").textContent = name;
  article.querySelector("p").textContent = description;
  article.querySelector("a").href = waURL(hello+" I need help with "+name+".");
  serviceCatalog.append(article);
});
const expandServices = $("#expand-services");
expandServices.addEventListener("click", () => {
  const expanded = expandServices.getAttribute("aria-expanded") === "true";
  serviceCatalog.querySelectorAll("article").forEach((article, index) => {
    article.hidden = expanded;
  });
  expandServices.setAttribute("aria-expanded", String(!expanded));
  expandServices.textContent = expanded ? "View all repair services" : "Show fewer services";
});
all("[data-issue]").forEach(link => {
  link.href = waURL(hello+" My TV issue: "+link.dataset.issue+".");
});

const strip = $(".brand-strip");
const brandList = $("#brand-list");
const marks = new Map(Array.from(brandList.querySelectorAll("img"), img => [img.alt, img]));
brandList.replaceChildren();
config.brands.filter(name => name !== "Other brand").forEach(name => {
  const item = document.createElement("li");
  const mark = marks.get(name);
  item.append(mark || document.createTextNode(name));
  brandList.append(item);
});
const copy = brandList.cloneNode(true);
copy.removeAttribute("id");
copy.setAttribute("aria-hidden", "true");
$(".brand-track").append(copy);
const pause = $("#brand-pause");
pause.hidden = false;
pause.onclick = () => {
  const paused = strip.classList.toggle("paused");
  pause.textContent = paused ? "Resume scrolling" : "Pause scrolling";
};

const schemaNode = $("#business-schema");
const business = JSON.parse(schemaNode.textContent);
Object.assign(business, {name:config.name, description:config.metaDescription, telephone:config.phone,
  areaServed:config.serviceAreas.split(",").map(area=>area.trim()), address:config.address === window.UNITECH_DEFAULT_CONFIG.address ? business.address : config.address,
  openingHours:config.openingHours === window.UNITECH_DEFAULT_CONFIG.openingHours ? business.openingHours : config.openingHours});
schemaNode.textContent = JSON.stringify(business);
const faqs = {
  "TV repair":[["Why does my TV have sound but no picture?","A failed LED backlight strip or a T-Con board issue can cause this symptom. Unitech can assess the display and explain the recommended repair before starting."],["Can vertical lines be repaired?","Lines may relate to the screen panel, a cable connection or the T-Con board. Share the model number and a clear description so Unitech can advise on the next step."],["How is the repair cost determined?","The fault, model and parts required affect the repair cost. Unitech provides a quote before work begins, with the diagnostic charge waived when you proceed."],["Which TV brands do you service?","Unitech repairs Samsung, LG, Sony, Panasonic, TCL, Mi, Onida, Philips, Toshiba, Hisense, VU and many other major brands."]],
  "Installation":[["Can I ask about TV wall mounting?","Yes. Unitech provides TV wall mounting, bracket supply, drilling, cable management and HDMI routing. Send the TV model, screen size, wall type and locality to discuss your installation."],["Can you hide TV wires after mounting?","Unitech can discuss in-wall concealment and external trunking options based on the wall and the installation requirements."]],
  "General":[["How do I request a repair?","Call Unitech or send your TV brand, model and fault directly on WhatsApp. The team can discuss the fault, service availability and the next steps."],["Do you offer home pickup or visits?","Unitech offers home pickup, delivery and on-site service across Hyderabad. Share your area to confirm the available option."],["How long will my TV repair take?","Most repairs are completed within 24 hours. Screen replacements and complex board-level work may take 48–72 hours, depending on parts availability."],["Is there a repair warranty?","Unitech provides a 90-day warranty on parts and labour. Ask the team about the terms for your repair."]]
};
choiceButtons($("#faq-tabs"),Object.keys(faqs).map(label=>[label,label]),"TV repair",category=>{
  const list=$("#faq-list");list.replaceChildren();
  faqs[category].forEach(([question,answer],i)=>{
    const detail=document.createElement("details"),summary=document.createElement("summary"),p=document.createElement("p");
    summary.textContent=question;p.textContent=answer;detail.open=i===0;detail.append(summary,p);list.append(detail);
  });
});
const menu=$("#main-nav"), toggle=$("#menu-button");
function setMenu(open){
  toggle.setAttribute("aria-expanded",String(open));
  toggle.setAttribute("aria-label",open?"Close navigation":"Open navigation");
  menu.classList.toggle("open",open);document.body.classList.toggle("menu-open",open);
}
toggle.onclick=()=>setMenu(!menu.classList.contains("open"));
menu.addEventListener("click",()=>setMenu(false));
document.addEventListener("keydown",e=>{if(e.key==="Escape"&&menu.classList.contains("open")){setMenu(false);toggle.focus();}});
matchMedia("(min-width:761px)").addEventListener("change",e=>{if(e.matches)setMenu(false);});
const links=all("#main-nav a");
const observer=new IntersectionObserver(entries=>{
  entries.forEach(entry=>{if(entry.isIntersecting)links.forEach(a=>{
    if(a.hash==="#"+entry.target.id)a.setAttribute("aria-current","location");else a.removeAttribute("aria-current");
  })});
},{rootMargin:"-12% 0px -58% 0px",threshold:0});
links.forEach(a=>observer.observe($(a.hash)));
})().catch(error => {
  console.error("Unitech TV Repair Services site failed to initialise", error);
  document.body.classList.add("site-error");
});
