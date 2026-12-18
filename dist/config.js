window.UNITECH_DEFAULT_CONFIG = Object.freeze({
  name: "Unitech TV Repair Services",
  intendedDomain: "unitechtvrepair.in",
  phone: "+919701775558",
  phoneDisplay: "+91 97017 75558",
  whatsapp: "919701775558",
  email: "",
  location: "Hyderabad",
  address: "Flat No. 327, HMT Hills, Addagutta, Hyderabad, Telangana 500085",
  serviceAreas: "Miyapur, Patancheruvu, Kondapur, Madhapur, Moosapet, Bachupally, Kukatpally, Chedda Nagar, Sanjeeva Reddy Nagar, Kukatpally Housing Board Colony, Addagutta, Nandan Nagar, East Marredpally, Nizampet, Hitech City, Gachibowli, Kokapet, Narsingi, Manikonda, Borabanda, Balanagar, Jeedimetla",
  openingHours: "Every day, 8 AM – 10 PM",
  heroEyebrow: "Your local TV repair experts",
  heroLine1: "Professional TV repair.",
  heroLine2: "Right when you need it.",
  heroLead: "Expert television repair, servicing and installation across Hyderabad.",
  heroDesktopImage: "assets/hero-technician-desktop.png",
  heroMobileImage: "assets/hero-technician-mobile.png",
  aboutHeading: "Your television is in experienced hands.",
  aboutImage: "assets/unitech-workshop-new.png",
  aboutBody1: "Established in April 1996, Unitech brings 30 years of television repair experience to Hyderabad. Our HMT Hills workshop diagnoses LED, LCD and Smart TV faults, including backlight failure, display lines and motherboard problems.",
  aboutBody2: "From an in-home assessment to workshop repair, pickup and delivery, Unitech keeps every step clear before work begins.",
  closingHeading: "Let’s get your TV working again.",
  metaTitle: "TV Repair in Hyderabad & Kukatpally | Unitech TV Repair Services",
  metaDescription: "Unitech has repaired TVs in Hyderabad since 1996. Call or WhatsApp for LED backlight, screen and motherboard repair in Kukatpally, Miyapur and nearby areas.",
  brands: ["Samsung","LG","Sony","TCL","Mi / Xiaomi","VU","OnePlus","Acer","Kodak","Coocaa","Haier","Philips","Panasonic","Hisense","BPL","Thomson","iFFALCON","Sansui","Lloyd","Zebronics","Onida","Toshiba","Videocon","Micromax","Skyworth","Reconnect","Sharp","Realme","Motorola","Daiwa"],
  sizes: ["19–32 inches", "40–43 inches", "49–55 inches", "58–65 inches", "70–75 inches", "85–98 inches", "Not sure"],
  technologies: ["LED", "LCD", "Smart TV", "Android TV", "OLED", "QLED", "Plasma", "Not sure"]
});

window.loadUnitechConfig = async function loadUnitechConfig() {
  try {
    const response = await fetch("/api/content", { headers: { Accept: "application/json" } });
    if (!response.ok) throw new Error("Content API unavailable");
    const managed = await response.json();
    return Object.freeze({ ...window.UNITECH_DEFAULT_CONFIG, ...managed });
  } catch {
    return window.UNITECH_DEFAULT_CONFIG;
  }
};
