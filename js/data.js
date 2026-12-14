/* ===== EDIT ME: every word, option and product on the website lives here ===== */
const CONFIG = {
  brand: "EcoNest", currency: "৳",
  budget: { min: 5000, max: 200000, step: 1000, default: 40000 },
  rooms: [ /* sz = starting size in feet [length, width]; k = short code used by products */
    {id:"Master Bedroom",icon:"🛏️",k:"bed",sz:[14,12]},{id:"Study Room",icon:"📚",k:"study",sz:[10,9]},{id:"Kitchen",icon:"🍳",k:"kitchen",sz:[11,9]},
    {id:"Prayer Room",icon:"🕌",k:"prayer",sz:[8,7]},{id:"Dining Room",icon:"🍽️",k:"dining",sz:[12,10]},{id:"Coffee Corner",icon:"☕",k:"coffee",sz:[7,6]},
    {id:"Balcony",icon:"🌇",k:"balcony",sz:[10,5]},{id:"Drawing Room",icon:"🛋️",k:"drawing",sz:[16,13]},{id:"Guest Room",icon:"🧳",k:"guest",sz:[12,10]},{id:"Washroom",icon:"🚿",k:"wash",sz:[8,6]}],
  styles: [ /* c = wall colour, f = floor colour used in the 3D room */
    {id:"Minimal",icon:"⚪",c:"#f2efe8"},{id:"Scandinavian",icon:"🌲",c:"#eceeea"},{id:"Boho",icon:"🌸",c:"#efe0cf"},{id:"Rustic",icon:"🪵",c:"#e6d5bf"},{id:"Modern",icon:"🔷",c:"#dfe3e6"},
    {id:"Classic",icon:"🏛️",c:"#efe6d6"},{id:"Japandi",icon:"🎎",c:"#e9e4da"},{id:"Industrial",icon:"🏭",c:"#cfd2d4"},{id:"Tropical",icon:"🌴",c:"#d9e8d2"},{id:"Coastal",icon:"🌊",c:"#dcebf2"}],
  light: [ /* l = group used for matching: Low / Medium / Bright */
    {id:"Very dark",icon:"🌑",d:"Almost no sun",l:"Low"},{id:"A little light",icon:"🌥️",d:"Small window",l:"Low"},{id:"Some light",icon:"⛅",d:"Sun for a few hours",l:"Medium"},
    {id:"Good light",icon:"🌤️",d:"Bright most of the day",l:"Bright"},{id:"Very sunny",icon:"☀️",d:"Big windows, direct sun",l:"Bright"}],
  care: [{id:"No time",c:0},{id:"A little time",c:1},{id:"Some time",c:2},{id:"I love plants",c:3}],
  goals: [{id:"energy",n:"Save electricity",icon:"⚡"},{id:"money",n:"Spend less",icon:"💰"},{id:"waste",n:"Reuse old things",icon:"♻️"},{id:"air",n:"Fresh, clean air",icon:"🌬️"},
    {id:"calm",n:"Calm & peaceful",icon:"🧘"},{id:"nature",n:"Natural materials",icon:"🌿"},{id:"water",n:"Save water",icon:"💧"},{id:"cozy",n:"Cozy & warm",icon:"🕯️"}],
  colors: [{id:"Warm white",c:"#f2ede4"},{id:"Soft green",c:"#cfe0cf"},{id:"Sky blue",c:"#cfe1ec"},{id:"Sand",c:"#e6d3b3"},{id:"Blush pink",c:"#efd5d0"},{id:"Light grey",c:"#d9dcde"},{id:"Sunny yellow",c:"#f3e2a9"},{id:"Clay",c:"#d9a98a"}],
  floors: [{id:"Light wood",c:"#d9bf94"},{id:"Dark wood",c:"#7a5338"},{id:"Grey stone",c:"#a9adb0"},{id:"White tiles",c:"#e8e8e4"},{id:"Terracotta",c:"#b8664a"},{id:"Cement",c:"#bdbab3"}],
  own: [{id:"bed",n:"Bed",icon:"🛏️"},{id:"wardrobe",n:"Wardrobe",icon:"🚪"},{id:"sofa",n:"Sofa",icon:"🛋️"},{id:"table",n:"Dining table",icon:"🍽️"},{id:"desk",n:"Study desk",icon:"🖥️"},{id:"chair",n:"Chairs",icon:"🪑"},
    {id:"shelf",n:"Bookshelf",icon:"📚"},{id:"side",n:"Side table",icon:"🪵"},{id:"pallet",n:"Wooden pallet",icon:"📦"},{id:"jars",n:"Glass jars",icon:"🫙"},{id:"fabric",n:"Old clothes / fabric",icon:"👖"},{id:"ladder",n:"Old ladder",icon:"🪜"}],
  themes: { Forest:["#2f6f4f","#1f4d37","#e4f1ea"], Terracotta:["#c0613a","#8f4425","#f9e8df"], Ocean:["#2a6f97","#1b4965","#e0eff8"], Plum:["#7b4b94","#573368","#efe6f5"] },
  features: [
    {i:"🌱",t:"Eco-friendly things",d:"Bamboo, old wood, clay paint and more, matched to your style."},{i:"🪴",t:"Plant helper",d:"Plants that grow well in your light and your free time."},
    {i:"☀️",t:"Sunlight tips",d:"Easy ideas to bring more daylight into your room."},{i:"💡",t:"Smart lights",d:"Save electricity without losing the warm feeling."},
    {i:"♻️",t:"Reuse old things",d:"Turn what you already own into beautiful decor."},{i:"🧊",t:"3D room preview",d:"See your choices in a 3D room before you buy anything."}]
};
/* Item fields: n=name, i=icon, price, score (eco 0-100), note, t=styles it suits, g=goals it helps, r=only these rooms (leave out = all),
   v=how it looks in 3D, c=colour in 3D, sc=1 price grows with room size, light/c(plants)=sun & care needed, needs=owned item needed */
const I=(id,n,i,price,score,note,x={})=>({id,n,i,price,score,note,...x});
const ALL=["Minimal","Scandinavian","Boho","Rustic","Modern","Classic","Japandi","Industrial","Tropical","Coastal"];
const CATALOG = {
  materials:[
    I("m1","Bamboo furniture set","🎋",9500,95,"Grows fast, strong and light.",{t:["Minimal","Scandinavian","Boho","Japandi","Tropical"],g:["nature","waste"],v:"table",c:"#c9a96b",sc:1}),
    I("m2","Old-wood wall shelf","🪵",6800,92,"Saves wood that would be thrown away.",{t:["Rustic","Boho","Industrial","Classic"],g:["waste","nature"],v:"shelf",c:"#8a6143"}),
    I("m3","Recycled cotton curtains","🪟",3200,84,"Soft daylight, made from recycled cotton.",{t:["Minimal","Scandinavian","Modern","Coastal","Japandi"],g:["energy","calm"],v:"curtain",c:"#f1ead9"}),
    I("m4","Jute rug","🧶",4200,88,"Natural fibre that breaks down safely.",{t:["Boho","Rustic","Scandinavian","Tropical","Coastal"],g:["nature","cozy"],v:"rug",c:"#c8a975",sc:1}),
    I("m5","Clay paint (no harsh smell)","🎨",5600,90,"Cleaner air at home, made from minerals.",{t:ALL,g:["air","nature"],v:"none",sc:1}),
    I("m6","Cork wall panels","🟫",7400,86,"Cork grows back; keeps heat and noise out.",{t:["Modern","Minimal","Japandi"],g:["energy","calm"],v:"art",c:"#b58a5a",sc:1}),
    I("m7","Recycled metal decor","🔩",3900,78,"Strong decor made from scrap metal.",{t:["Modern","Industrial","Rustic"],g:["waste"],v:"art",c:"#6f7478"}),
    I("m8","Cane (rattan) chair","🪑",8200,85,"Handmade from a renewable plant.",{t:["Boho","Scandinavian","Tropical","Coastal","Japandi"],g:["nature","cozy"],v:"chair",c:"#c99a5b"}),
    I("m9","Organic cotton cushions & sheets","🛌",3600,87,"Soft, skin-friendly and grown with less chemicals.",{t:ALL,g:["air","cozy"],v:"cushion",c:"#d6c3a3",r:["bed","guest","drawing"]}),
    I("m10","Handwoven bamboo mat","🧺",2600,90,"Light, cool and made by local hands.",{t:["Boho","Japandi","Tropical","Rustic"],g:["nature","money"],v:"rug",c:"#bfa16a"}),
    I("m11","Terracotta pots & planters","🏺",1500,89,"Clay pots keep soil fresh and look warm.",{t:["Boho","Rustic","Tropical","Classic"],g:["nature","money"],v:"none"}),
    I("m12","Recycled glass vase set","🍶",1800,82,"Beautiful vases made from old glass.",{t:ALL,g:["waste"],v:"none"})],
  plants:[
    I("p1","Snake plant","🪴",450,90,"Survives dim corners; water every 2–3 weeks.",{light:["Low","Medium","Bright"],c:0,g:["air","calm"],v:"plant",h:3}),
    I("p2","ZZ plant","🌿",700,88,"Almost impossible to kill.",{light:["Low","Medium"],c:0,g:["air"],v:"plant",h:2.5}),
    I("p3","Money plant","🍃",300,90,"Cheap, trails nicely from shelves.",{light:["Low","Medium"],c:0,g:["air","money"],v:"plant",h:2}),
    I("p4","Peace lily","🌼",650,86,"Flowers even in shade; likes moist soil.",{light:["Low","Medium"],c:1,g:["air","calm"],v:"plant",h:2.5,r:["bed","guest","wash","drawing","prayer","study"]}),
    I("p5","Aloe vera","🌵",350,92,"Loves sun, needs very little water.",{light:["Medium","Bright"],c:0,g:["money","air","water"],v:"plant",h:1.6}),
    I("p6","Rubber plant","🌳",900,85,"Big glossy leaves for a bold look.",{light:["Medium","Bright"],c:1,v:"plant",h:4}),
    I("p7","Monstera","🍀",1400,84,"Tropical leaves, grows large.",{light:["Medium","Bright"],c:1,v:"plant",h:4,r:["drawing","dining","guest","balcony","bed"]}),
    I("p8","Fiddle-leaf fig","🌴",1800,80,"A showpiece for sunny windows.",{light:["Bright"],c:3,v:"plant",h:5.5,r:["drawing","dining","balcony","guest"]}),
    I("p9","Tulsi (holy basil)","🌱",150,94,"Fresh scent, useful at home.",{light:["Medium","Bright"],c:1,g:["air","money","calm"],v:"plant",h:1.6,r:["kitchen","balcony","prayer","coffee","dining"]}),
    I("p10","Mint & herb pot","🌿",250,93,"Fresh herbs for cooking and tea.",{light:["Medium","Bright"],c:1,g:["money","water"],v:"plant",h:1.4,r:["kitchen","balcony","coffee"]}),
    I("p11","Spider plant","🪴",400,91,"Cleans the air, loves humid rooms.",{light:["Low","Medium","Bright"],c:0,g:["air"],v:"plant",h:2,r:["wash","kitchen","bed","study","guest"]}),
    I("p12","Areca palm","🌴",1100,83,"Soft feathery leaves; freshens the air.",{light:["Medium","Bright"],c:2,g:["air","calm"],v:"plant",h:5,r:["drawing","balcony","dining","guest"]}),
    I("p13","Jasmine (Beli / Rajoni)","🌸",500,88,"Sweet evening smell.",{light:["Bright"],c:1,g:["calm","cozy"],v:"plant",h:2.5,r:["balcony","prayer","drawing"]})],
  lighting:[
    I("l1","LED strip lights","💡",1800,94,"Uses far less electricity than old bulbs.",{g:["energy","cozy"],v:"strip"}),
    I("l2","Smart LED bulb pack","🔆",2400,93,"Dim or schedule to save power.",{g:["energy","money"],v:"none"}),
    I("l3","Solar desk lamp","🔋",2900,96,"Charges from the sun; great for reading.",{g:["energy"],r:["study","bed","guest","coffee"],v:"lamp"}),
    I("l4","Bamboo hanging light","🏮",3600,90,"Warm glow from natural bamboo.",{g:["nature","cozy"],r:["drawing","dining","bed","guest","coffee","prayer"],v:"pendant",c:"#e8c98a"}),
    I("l5","Motion-sensor night light","🌙",900,92,"Turns on only when you need it.",{g:["energy"],r:["bed","guest","wash","balcony"],v:"none"}),
    I("l6","Solar garden lights","🌞",1600,97,"No wires, no bill.",{g:["energy","money"],r:["balcony"],v:"lamp"}),
    I("l7","Warm LED floor lamp","🪔",3100,90,"Cozy corner light with low power use.",{g:["cozy","calm"],r:["drawing","bed","guest","prayer","study"],v:"lamp"}),
    I("l8","Paper lantern lights","🎐",1400,88,"Soft light, light on your wallet.",{g:["cozy","money"],r:["dining","coffee","drawing","prayer","balcony"],v:"pendant",c:"#f3e6c8"}),
    I("l9","Under-shelf LED strip","🔦",1500,93,"Bright where you work, off elsewhere.",{g:["energy"],r:["kitchen","coffee","wash","study"],v:"strip"}),
    I("l10","Smart plug with timer","🔌",800,91,"Stops devices wasting power at night.",{g:["energy","money"],v:"none"}),
    I("l11","Sun-pipe (light tube)","🌤️",8500,99,"Brings real daylight into dark rooms.",{g:["energy"],r:["kitchen","wash","drawing","study"],v:"none"})],
  recycled:[
    I("r1","Pallet coffee table","📦",1200,97,"Sand it, add wheels and a glass top.",{needs:"pallet",g:["waste","money"],v:"table",c:"#a07a52"}),
    I("r2","Glass-jar hanging lamps","🫙",600,96,"Add small lights inside for a soft glow.",{needs:"jars",g:["waste","cozy"],v:"pendant",c:"#dfe9ec"}),
    I("r3","Patchwork denim cushions","👖",400,95,"Turn old jeans into cushion covers.",{needs:"fabric",g:["waste","money"],v:"cushion",c:"#5b7ea6"}),
    I("r4","Ladder bookshelf","🪜",500,96,"Lean an old ladder as a plant or book stand.",{needs:"ladder",g:["waste"],v:"none"}),
    I("r5","Refinish your wooden table","🪵",900,94,"Sand and seal instead of buying new.",{needs:"table",g:["waste","money"],v:"none"}),
    I("r6","Chair makeover","🪑",700,93,"New cover from recycled fabric.",{needs:"chair",g:["waste","money"],v:"none"}),
    I("r7","Tin-can wall planters","🥫",200,98,"Painted cans make a wall herb garden.",{g:["waste","money"],v:"art",c:"#9aa59a",r:["kitchen","balcony","coffee","study","dining","drawing"]}),
    I("r8","Wine-crate wall shelves","🍷",800,95,"Stack crates for rustic storage.",{g:["waste"],v:"shelf",c:"#8a6143"}),
    I("r9","Old-shirt braided rug","🧵",350,96,"Braid old shirts into a soft rug.",{needs:"fabric",g:["waste","money","cozy"],v:"rug",c:"#8e9fb5"}),
    I("r10","Bottle vases","🍾",300,97,"Old bottles become pretty flower vases.",{g:["waste","money"],v:"none"}),
    I("r11","Cardboard & newspaper wall art","📰",150,98,"Free, creative and fully recycled.",{g:["waste","money"],v:"art",c:"#d8cdb4"}),
    I("r12","Old wardrobe drawer shelf","🗄️",500,94,"Hang a spare drawer as a wall shelf.",{needs:"wardrobe",g:["waste"],v:"shelf",c:"#a98862"}),
    I("r13","Jar candle holders","🕯️",250,97,"Calm light from jars you already own.",{needs:"jars",g:["waste","calm","cozy"],v:"none",r:["prayer","dining","drawing","bed","guest"]})],
  daylight:[ /* sunlight tips you can pick, price and see in 3D. light = which sunlight levels it suits */
    I("d1","Put a mirror opposite the window","🪞",1200,96,"Bounces daylight deeper into the room.",{light:["Low","Medium"],g:["energy"],v:"mirror"}),
    I("d2","Use thin, see-through curtains","🪟",1500,90,"Lets light in but keeps privacy.",{light:["Low","Medium","Bright"],g:["energy"],v:"curtain",c:"#f7f3ea"}),
    I("d3","Paint walls a light colour","🎨",3500,88,"Light walls reflect more daylight.",{light:["Low"],g:["energy"],v:"none",sc:1}),
    I("d4","Clear the space near the window","🧹",0,98,"Free! Move tall furniture away from light.",{light:["Low","Medium"],g:["energy","money"],v:"none"}),
    I("d5","Place the desk beside the window","🖥️",0,98,"Free! Work in daylight, switch the lamp off.",{light:["Medium","Bright"],g:["energy","money"],v:"none",r:["study"]}),
    I("d6","Add light-filter blinds","🌫️",2200,86,"Cuts hot glare but keeps the room bright.",{light:["Bright"],g:["energy"],v:"curtain",c:"#e6e0d2"}),
    I("d7","Use plants as natural shade","🌿",0,90,"Free! Tall plants soften strong sun.",{light:["Bright"],g:["air","nature"],v:"none"}),
    I("d8","Add glossy tiles or surfaces","✨",3000,82,"Shiny surfaces spread light around.",{light:["Low","Medium"],g:["energy"],v:"none",r:["kitchen","wash","coffee","dining"]}),
    I("d9","Clean your windows often","🧼",0,99,"Free! Clean glass lets in much more light.",{light:["Low","Medium","Bright"],g:["energy","money"],v:"none"}),
    I("d10","Keep shelf decor light-coloured","🌟",0,90,"Free! Pale colours keep corners bright.",{light:["Low"],g:["calm"],v:"none"}),
    I("d11","Hang a framed picture to brighten a wall","🖼️",900,84,"A light-coloured picture adds glow.",{light:["Low","Medium"],g:["calm"],v:"art",c:"#e9d9b8"})]
};

/* ===== v3 extras ===== */
/* photos (in /img). Add your own photo by putting a file in img/ and listing it here */
const IMG={p1:"snake",p3:"money",p4:"peace",m1:"bamboo",m2:"shelves",r8:"shelves",l1:"ledlamp",l3:"desklamp",l4:"pendant",l8:"pendant",d2:"window",d6:"window",m9:"cushion",r3:"cushion",r1:"table",l7:"desklamp",m8:"bamboo"};
/* plant shape in 3D (fm), days between watering (w), monthly electricity saving in currency (sv) */
const EXTRA={p1:{fm:"blade",w:14},p2:{fm:"broad",w:14},p3:{fm:"trail",w:7},p4:{fm:"broad",w:4},p5:{fm:"rosette",w:14},p6:{fm:"broad",w:7},p7:{fm:"broad",w:7},p8:{fm:"broad",w:7},p9:{fm:"herb",w:2},p10:{fm:"herb",w:2},p11:{fm:"palm",w:7},p12:{fm:"palm",w:5},p13:{fm:"bush",w:3},
  l1:{sv:90},l2:{sv:180},l3:{sv:120},l4:{sv:60},l5:{sv:40},l6:{sv:150},l7:{sv:70},l8:{sv:40},l9:{sv:80},l10:{sv:100},l11:{sv:300},
  d1:{sv:60},d2:{sv:40},d3:{sv:50},d4:{sv:80},d5:{sv:150},d6:{sv:30},d7:{sv:20},d9:{sv:50},d10:{sv:30}};
Object.values(CATALOG).flat().forEach(i=>Object.assign(i,EXTRA[i.id]||{}));
/* EcoNest's own "best idea" for each room — used when the user's choices are not the best ones */
const PROFILE={
  bed:{style:"Japandi",goals:["calm","air","cozy"],wall:"Warm white",floor:"Light wood",why:"Bedrooms feel best with calm colours, soft warm light and plants that freshen the air."},
  study:{style:"Scandinavian",goals:["energy","calm","air"],wall:"Warm white",floor:"Light wood",why:"A study needs bright, glare-free light and a tidy, calm look so you can focus."},
  kitchen:{style:"Minimal",goals:["water","waste","air"],wall:"Warm white",floor:"White tiles",why:"Kitchens need easy-to-clean surfaces, less waste and fresh herbs close by."},
  prayer:{style:"Japandi",goals:["calm","nature","cozy"],wall:"Warm white",floor:"Light wood",why:"A prayer room should feel quiet and pure: soft light, natural materials and no clutter."},
  dining:{style:"Rustic",goals:["cozy","nature","energy"],wall:"Sand",floor:"Dark wood",why:"Dining rooms feel warm with natural wood, soft hanging light and fresh greenery."},
  coffee:{style:"Boho",goals:["cozy","waste","nature"],wall:"Clay",floor:"Terracotta",why:"A coffee corner is about mood: warm colours, handmade pieces and a little greenery."},
  balcony:{style:"Tropical",goals:["nature","water","air"],wall:"Soft green",floor:"Terracotta",why:"Balconies get strong sun and wind, so tough plants, clay pots and solar light work best."},
  drawing:{style:"Scandinavian",goals:["cozy","nature","energy"],wall:"Warm white",floor:"Light wood",why:"A drawing room is where guests sit: keep it bright, welcoming and full of natural textures."},
  guest:{style:"Minimal",goals:["cozy","air","calm"],wall:"Warm white",floor:"Light wood",why:"Guest rooms should feel fresh and simple, with soft light and clean air."},
  wash:{style:"Coastal",goals:["water","air","energy"],wall:"Sky blue",floor:"White tiles",why:"Washrooms need moisture-friendly plants, light colours and low-energy lights."}};
CONFIG.features=[
  {i:"🧠",t:"Expert's Best Idea",d:"Preferences not ideal? EcoNest builds its own best plan for your room.",c:"lav"},
  {i:"🔍",t:"Smart Check",d:"Spots clashes in your answers and offers one-tap fixes.",c:"rose"},
  {i:"🌱",t:"Eco-friendly things",d:"Bamboo, old wood, clay paint and more, matched to your room.",c:"mint"},
  {i:"🪴",t:"Plant Advisor",d:"Plants that grow in your light, with a watering calendar.",c:"mint"},
  {i:"☀️",t:"Sunlight Tips",d:"Easy ideas to bring more daylight into your room.",c:"butter"},
  {i:"💡",t:"Smart Lights",d:"Save electricity without losing the warm feeling.",c:"butter"},
  {i:"♻️",t:"Reuse Old Things",d:"Turn what you already own into beautiful decor.",c:"sky"},
  {i:"🧊",t:"Realistic 3D Preview",d:"Walk around your finished room in 3D before spending.",c:"sky"},
  {i:"💰",t:"Budget Advisor",d:"Shows where money goes and cheaper swaps if you overspend.",c:"peach"},
  {i:"⚡",t:"Energy Saver",d:"Estimates how much electricity money you save each month.",c:"peach"},
  {i:"🎨",t:"Colour Palette",d:"A matching colour palette for walls, floor and accents.",c:"rose"},
  {i:"💧",t:"Plant Care Calendar",d:"Know exactly when to water each plant.",c:"lav"}];
