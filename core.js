/* ============================================================================
 *  PIXEL WAR  -  CORE v2  (tarayıcı istemcisi ve Node sunucusu TARAFINDAN PAYLAŞILIR)
 *  ----------------------------------------------------------------------------
 *  - DOM / ağ / gerçek zamanlayıcı YOK: deterministik, advance(ms) ile ilerler.
 *  - Oyun kurallarının TEK doğruluk kaynağı burasıdır (otoriter sunucu modeli).
 *  - Aynı dosya game.html içindeki <script id="px-core"> bloğunda ve
 *    server/core.js içinde BİREBİR aynı olmalıdır (npm run sync / npm test kontrol eder).
 * ========================================================================== */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./pixel_map.js'));
  else root.PXCore = factory(root.PXPixelMap);
})(typeof self !== 'undefined' ? self : this, function makeCore(pixelMap) {
  'use strict';

  /* ------------------------------------------------------------------ CONFIG */
  const PROTOCOL = 2;

  const CONFIG = {
    // lobby / session
    MIN_PLAYERS: 2,
    MAX_PLAYERS: 50,
    LOBBY_COUNTDOWN: 10,
    LOBBY_WAIT_SECONDS: 20,
    BOT_FILL_TO: 50,
    BOT_SLOT_MULTIPLIER: 2,
    SETUP_SECONDS: 30,
    ROUND_SECONDS: 30,
    NAME_MAX: 18,
    CHAT_MAX: 160,
    CHAT_COOLDOWN: 500,
    CMD_COOLDOWN: 120,
    MAX_CMDS_PER_SEC: 20,
    REJECT_FLOOD: 40,

    // economy
    START_MONEY: 20,
    BASE_INCOME: 3,
    FACTORY_INCOME: 1,
    INCOME_INTERVAL_MS: 30000,
    START_INFANTRY: 200,
    START_LIGHT_TANKS: 0,
    BUILD_TIME_MS: 15000,
    INFANTRY_STEP_MS: 180,
    INFANTRY_CAPTURE_MS: 5000,
    CROSSING_MS: 10000,
    LANDING_LOSS_FRACTION: 0.30,
    TANK_STEP_MS: 347,
    SHIP_STEP_MS: 240,
    BOMBARD_MS: 5000,
    SHIP_HP: 500,
    SEA_DUEL_RANGE: 7,
    SHELLED_SPEED: 0.45,
    TRANSPORT_FIRE_SPEED: 0.22,
    LIGHT_ARMOR: 25,
    BURST_MS: 2500,
    RELOAD_MS: 1000,
    TANK_LIGHT_CAPTURE_MS: 5000,
    TANK_MEDIUM_CAPTURE_MS: 4000,
    TANK_HEAVY_CAPTURE_MS: 3000,

    // building costs
    COST_BARRACKS: 4,
    COST_FACTORY: 6,
    COST_TANK_INDUSTRY: 7,
    COST_ARTILLERY: 8,
    COST_HARBOR: 6,
    COST_AIR_INDUSTRY: 7,
    COST_AIRFIELD: 5,
    COST_FRONTLINE: 5,

    // production
    INFANTRY_BUY_COST: 1,
    INFANTRY_BUY_AMOUNT: 100,
    INFANTRY_TRAIN_MS: 5000,
    TANK_LIGHT_COST: 5,  TANK_LIGHT_TIME_MS: 5000,
    TANK_MEDIUM_COST: 7, TANK_MEDIUM_TIME_MS: 5000,
    TANK_HEAVY_COST: 9,  TANK_HEAVY_TIME_MS: 7000,
    SHIP_HEAVY_COST: 15, SHIP_HEAVY_TIME_MS: 7000,
    SHIP_MEDIUM_COST: 12, SHIP_MEDIUM_TIME_MS: 6000,
    SUBMARINE_COST: 10,  SUBMARINE_TIME_MS: 5000,
    FIGHTER_COST: 7, FIGHTER_TIME_MS: 10000,
    BOMBER_COST: 9, BOMBER_TIME_MS: 10000,
    RECON_COST: 5,   RECON_TIME_MS: 10000,
    PRODUCTION_REFUND_ON_DESTROY: 0.5,

    // unit stats
    TANK_LIGHT_HP: 150,  TANK_LIGHT_DMG: 22, TANK_LIGHT_RANGE: 2,
    TANK_MEDIUM_HP: 200, TANK_MEDIUM_DMG: 30, TANK_MEDIUM_RANGE: 3,
    TANK_HEAVY_HP: 250,  TANK_HEAVY_DMG: 45,  TANK_HEAVY_RANGE: 5,
    SHIP_HEAVY_HP: 400,  SHIP_MEDIUM_HP: 280, SUBMARINE_HP: 150,
    FIGHTER_HP: 120, BOMBER_HP: 100, RECON_HP: 80,

    // upkeep per 30s
    UPKEEP_INFANTRY_100: 0.25,
    UPKEEP_TANK_LIGHT: 0.25,
    UPKEEP_TANK_MEDIUM: 0.40,
    UPKEEP_TANK_HEAVY: 0.55,
    UPKEEP_SHIP_MEDIUM: 0.55,
    UPKEEP_SHIP_HEAVY: 0.80,
    UPKEEP_SUBMARINE: 0.35,
    UPKEEP_FIGHTER: 0.30,
    UPKEEP_BOMBER: 0.45,
    UPKEEP_RECON: 0.20,

    // territory / capture (keep existing pixel map)
    CAPTURE_MS_FREE: 5000,
    CAPTURE_MS_SEA: 5000,
    CAPTURE_MS_ENEMY: 5000,
    CAPTURE_RADIUS: 0,
    MAX_QUEUE: 40,
    SUPPLY_INFANTRY: 100,
    SUPPLY_TANK: 70,

    // combat/buildings
    BUILDING_HP_DEFAULT: 100,
    HARBOR_HP: 150,
    BOMBER_BUILDING_DMG: 50,
    COMBAT_INTERVAL_MS: 2000,

    // diplomacy
    WAR_COOLDOWN_ROUNDS: 6,
    WAR_DELAY_ROUNDS: 0,
    WAR_PROTECTION_ROUNDS: 5,
    RATE_TIER1_MAX: 50,
    RATE_TIER2_MAX: 100,
    TRUCE_ROUNDS: 5,
    ALLIANCE_COOLDOWN_ROUNDS: 10,
    DIPLO_EXPIRE_ROUNDS: 3,
    MAX_WARS: 5,
    MAX_ALLIES: 3,

    // legacy compatibility / required by existing code paths
    START_POOL: 225,
    MAX_DICE_POINTS: 12,
    MAX_POINTS: 120,
    ATTRITION_STEP: 10,
    ATTRITION_CHANCE: 0.5,
    ATTRITION_LOSS_SINGLE: 2,
    ATTRITION_LOSS_MULTI: 1,
    ATTRITION_MAX_FRONTS: 3,
    ATTRITION_COOLDOWN: 5,
    DICE: 6,
    ELIM_TURNS: 3,
    ENCLAVE_SURVIVE: 3,
    GIFT_MAX: 8,
    GIFT_COOLDOWN_ROUNDS: 1,
    MAX_ROUNDS: 300,
    END_COUNTRIES: 10,
    NAVAL_UNLOCK_MS: 5000,
    SEA_HOLD_MS: 8000,
    SIEGE_LOSS: 5,
    SIEGE_RADIUS: 6,
    CAPITAL_RELOC_SECONDS: 20,
    PROPOSAL_TTL_ROUNDS: 2,
    PACT_LOCK_ROUNDS: 2,
    EXP_REWARDS: [50,40,30,20,10],
    GAME_OVER_SECONDS: 20,
    EMPTY_ROOM_SECONDS: 60,
    DM_COOLDOWN_MS: 800,
    CHAT_COOLDOWN_MS: 800,
    MAX_CELLS_PER_MESSAGE: 4000,
    GIFT_MAX_CELLS: 25,
    FLAG_PENALTY: 10,
    RATE_TIER: 1,
    SETUP_FREE_PLACEMENT: true,
    DEBT_FLOOR: -20
  };

  const SEA_COLOR = '#2980b9';
  const LAND_COLOR = '#2c3e50';

  const BOT_NAMES = ['ANADOLU', 'TRAKYA', 'İBERYA', 'GALYA', 'ROMA', 'SLAV', 'VİKİNG', 'KELT',
    'HUN', 'PERS', 'BİZANS', 'ARAGON', 'BAVYERA', 'LİTVANYA', 'KASTİLYA', 'SAKSONYA',
    'PRUSYA', 'FRANK', 'LOMBARD', 'NORMAN'];

  /* ------------------------------------------------------------------ BAYRAK */
  const FLAG_W = 30, FLAG_H = 15;                    // bayrak oranı 30x15'e KİLİTLİ
  const FLAG_B64_LEN = FLAG_W * FLAG_H * 4;           // 450 piksel * 3 bayt = 1350 bayt -> 1800 base64 karakteri
  function validateFlag(s) {
    return (typeof s === 'string' && s.length === FLAG_B64_LEN && /^[A-Za-z0-9+/]+$/.test(s)) ? s : '';
  }

  /* --------------------------------------------------------------- RENK ÇARKI */
  function hslToHex(h, s, l) {
    s /= 100; l /= 100;
    const k = (n) => (n + h / 30) % 12, a = s * Math.min(l, 1 - l);
    const f = (n) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
    const x = (v) => Math.round(255 * v).toString(16).padStart(2, '0');
    return '#' + x(f(0)) + x(f(8)) + x(f(4));
  }
  function hexToRgb(hex) {
    return [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)];
  }
  function colorDistance(a, b) {
    const x = hexToRgb(a), y = hexToRgb(b);
    return Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2]);
  }
  function rgbToHsl(hex) {
    const [r, g, b] = hexToRgb(hex).map(v => v / 255);
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2;
    let h = 0, s = 0;
    if (mx !== mn) {
      const d = mx - mn;
      s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn);
      if (mx === r) h = (g - b) / d + (g < b ? 6 : 0); else if (mx === g) h = (b - r) / d + 2; else h = (r - g) / d + 4;
      h *= 60;
    }
    return { h: h, s: s, l: l };
  }
  // MAVİ tamamen yasak (denizle karışır): camgöbeği-mavi-lacivert tonları
  function isBlueish(hex) {
    const c = rgbToHsl(hex);
    return c.h >= 175 && c.h <= 265 && c.s >= 0.2 && c.l > 0.08 && c.l < 0.95;
  }
  // 9 renk tonu (mavi aralığı çıkarıldı) x 3 parlaklık halkası + 3 nötr
  const PALETTE = (function () {
    const hues = [0, 30, 60, 90, 120, 150, 270, 300, 330];
    const tones = [{ s: 80, l: 68 }, { s: 78, l: 50 }, { s: 70, l: 32 }];
    const raw = [];
    tones.forEach((t, ring) => hues.forEach((h, i) => raw.push({ hex: hslToHex(h, t.s, t.l), hue: h, ring: ring, slot: i })));
    [['#ffffff', 0], ['#bdc3c7', 1], ['#8d6e63', 2]].forEach(n => raw.push({ hex: n[0], hue: -1, ring: 3, slot: n[1] }));
    // Extra automatic colors for crowded rooms, outside the manual wheel.
    for(const s of [44,95,18]) for(const l of [42,65,23,80,55]) for(let h=0;h<360;h+=15)
      raw.push({hex:hslToHex(h,s,l),hue:h,ring:4,slot:h/15});
    const out = [];
    for (const c of raw) {
      if (isBlueish(c.hex)||(c.hue>=165&&c.hue<=265)) continue;
      if (colorDistance(c.hex, SEA_COLOR) < 40 || colorDistance(c.hex, LAND_COLOR) < 40) continue;
      if (out.some(o => colorDistance(o.hex, c.hex) < 45)) continue;
      out.push(c);
    }
    return out.map((c, i) => ({ id: i, hex: c.hex, hue: c.hue, ring: c.ring, slot: c.slot }));
  })();
  const PALETTE_HEX = new Set(PALETTE.map(p => p.hex));

  /* --------------------------------------------------------------------- MAP */
  const MAP_DATA = [
    "000000000000000000111100000",
    "000000000000000111111111110",
    "011100000000001111011111011",
    "000000000000111110111111111",
    "000000000000111110011111111",
    "000000001000000100111111111",
    "000000011100011001111111111",
    "000000101110111111111111111",
    "000000000011111111111111111",
    "000000000111111111111111111",
    "000000000111111011111000011",
    "000000011110000101111011001",
    "000000011100000000101111111",
    "000000011011110000000111111",
    "000000011111110000000000111",
    "000000111111111100111011111",
    "000000111111111111111111111",
    "000001111111111111111110111",
    "000011111111111111111111011",
    "000011111111111111111111011"
  ];
  if (!pixelMap) throw new Error('Missing pixel map data');
  const ROWS = pixelMap.height;
  const COLS = pixelMap.width;
  const N = ROWS * COLS;
  const LAND_MASK = pixelMap.landMask;
  if (LAND_MASK.length !== N) throw new Error('Invalid pixel map dimensions');
  const DIRS8 = [[-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [-1, 1], [1, -1], [1, 1]];

  /* ----------------------------------------------------------------- HELPERS */
  function hash32(str) {
    let h = 2166136261 >>> 0;
    for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
    return h >>> 0;
  }
  const MAP_HASH = hash32(pixelMap.encodedMask);
  const maps=new Map();
  function forMap(mode,seed=0) {
    if(!['teams','islands'].includes(mode))return api;
    const key=mode+':'+seed;
    if(maps.has(key))return maps.get(key);
    const landMask=new Uint8Array(N),starts=[];
    const teams=mode==='teams';
    for(let k=0;k<(teams?2:15);k++){
      const x=teams?337+(k?44:-44):77+(k%5)*130+Math.round(7*Math.sin(k*9));
      const y=teams?250:92+Math.floor(k/5)*158+Math.round(11*Math.sin(k*5));
      starts.push(y*COLS+x);
    }
    for(let k=0;k<(teams?1:15);k++){
      const cx=teams?337:starts[k]%COLS,cy=teams?250:Math.floor(starts[k]/COLS);
      const w=teams?96:50,h=teams?68:58;
      for(let y=cy-h-22;y<=cy+h+22;y++)for(let x=cx-w-22;x<=cx+w+22;x++){
        const a=Math.atan2(y-cy,x-cx),r=Math.hypot((x-cx)/w,(y-cy)/h);
        if(r>1+.055*Math.sin(a*7+k)+.042*Math.sin(a*13-k)+.02*Math.cos(x*.53+y*.27))continue;
        if(teams&&Math.abs(x-cx-8*Math.sin((y-cy)/17))<5)continue;
        landMask[y*COLS+x]=1;
      }
    }
    if(!teams){
      const rand=mulberry32(seed+517);
      for(let attempt=0,count=0;attempt<1500&&count<42;attempt++){
        const x=40+Math.floor(rand()*595),y=42+Math.floor(rand()*416);
        const r=4+Math.floor(rand()*7),gap=r+7;
        let clear=true;
        for(let j=y-gap;j<=y+gap&&clear;j++)
          clear=!landMask.subarray(j*COLS+x-gap,j*COLS+x+gap+1).includes(1);
        if(!clear)continue;
        count++;
        for(let j=-r;j<=r;j++)for(let i=-r;i<=r;i++)
          if(Math.hypot(i,j*1.2)<r*(.84+.13*Math.sin(5*Math.atan2(j,i)+count)+rand()*.1))
            landMask[(y+j)*COLS+x+i]=1;
      }
    }
    const rules=makeCore({width:COLS,height:ROWS,landMask,starts,encodedMask:mode+gridHash(landMask)});
    if(maps.size>=8)maps.delete(maps.keys().next().value);
    maps.set(key,rules);return rules;
  }
  function gridHash(grid) { // sunucu-istemci durum senkronu doğrulaması
    let h = 2166136261 >>> 0;
    for (let i = 0; i < grid.length; i++) { h ^= (grid[i] & 0xffff); h = Math.imul(h, 16777619) >>> 0; }
    return h >>> 0;
  }

  function mulberry32(a) {
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  const INVISIBLE = /[\u0000-\u001F\u007F-\u009F\u200B-\u200F\u2028-\u202E\u2060-\u206F\uFEFF]/g;

  function sanitizeName(s, max) {
    if (typeof s !== 'string') return '';
    s = s.normalize('NFC').replace(INVISIBLE, '');
    s = s.replace(/[^\p{L}\p{N} _\-.]/gu, '').replace(/\s+/g, ' ').trim();
    return Array.from(s).slice(0, max).join('').trim();
  }
  function sanitizeChat(s, max) {
    if (typeof s !== 'string') return '';
    s = s.normalize('NFC').replace(INVISIBLE, ' ').replace(/\s+/g, ' ').trim();
    return Array.from(s).slice(0, max).join('');
  }
  function normalizeColor(c) {
    if (typeof c !== 'string') return null;
    c = c.trim().toLowerCase();
    return /^#[0-9a-f]{6}$/.test(c) ? c : null;
  }
  function pairKey(a, b) { return a < b ? a + '-' + b : b + '-' + a; }
  function cheb(a, b) {
    return Math.max(Math.abs(((a / COLS) | 0) - ((b / COLS) | 0)), Math.abs((a % COLS) - (b % COLS)));
  }

  const INDUSTRY={
    barracks:{name:'Askerî Üs',cost:CONFIG.COST_BARRACKS,tile:0,icon:4,kind:'infantry',unit:'Piyade',batch:100,price:2},
    hangar:{name:'Uçak Fabrikası',cost:10,tile:4,icon:6,kind:'fighter',width:12},
    city:{name:'Şehir',cost:8,tile:0,icon:1},
    tower:{name:'Gözetleme Kulesi',cost:6},
    runway:{name:'Uçak Pisti',cost:12,tile:1,icon:3},
    tank_industry:{name:'Tank Fabrikası',cost:CONFIG.COST_TANK_INDUSTRY,tile:3,icon:7,kind:'tank_medium',unit:'Orta Tank',batch:5,price:1},
    foundry:{name:'Top Fabrikası',cost:CONFIG.COST_ARTILLERY,tile:4,icon:7,kind:'artillery',unit:'Savaş Topu',batch:1,price:2},
    harbor:{name:'Tersane',cost:CONFIG.COST_HARBOR,tile:6,icon:10,kind:'warship',unit:'Savaş Gemisi',batch:1,price:2},
    factory:{name:'Fabrika',cost:CONFIG.COST_FACTORY,tile:9,icon:11}
  };
  function siteFor(grid,pid,type,cell) {
    const width=INDUSTRY[type]?.width||4;
    if(!Number.isInteger(cell)||cell<0||cell%COLS>COLS-width||cell+3*COLS+width>N) return null;
    const cells=[];
    let land=0;
    for(let y=0;y<4;y++) for(let x=0;x<width;x++) {
      const i=cell+y*COLS+x;
      if(LAND_MASK[i]) {
        if(grid[i]!==pid) return null;
        land++;
      } else if(type!=='harbor') return null;
      cells.push(i);
    }
    return type==='harbor' && (land<8 || land===16)?null:cells;
  }
  const PRODUCTS={
    artillery:{...INDUSTRY.foundry,plant:'foundry',type:'artillery',hp:95,step:750,range:9,reload:5000,rounds:1,site:45},
    infantry:{...INDUSTRY.barracks,plant:'barracks'},
    gunner:{plant:'barracks',unit:'Makineli Piyade',type:'gunner',price:4,batch:100,cycle:2500,burst:1500,power:3},
    bomber:{plant:'hangar',unit:'Bombardıman',price:19,fuel:40,batch:1,range:30,hp:160,tile:0,speed:5,air:25,site:90,ground:65,sea:45},
    fighter:{plant:'hangar',unit:'Avcı',price:14,fuel:30,batch:1,range:25,hp:125,tile:1,speed:8,air:65,site:22,ground:16,sea:52},
    recon:{plant:'hangar',unit:'Keşif',price:8,fuel:20,batch:1,range:15,hp:75,tile:2,speed:6,air:12,site:6,ground:5,sea:8},
    carrier:{plant:'harbor',unit:'Uçak Gemisi',type:'carrier',price:22,batch:1,hp:1450,step:420,range:2,rounds:2,reload:6500,damage:38,landing:45,site:10},
    tank_light:{plant:'tank_industry',unit:'Hafif Tank',type:'light',price:1,batch:7,cycle:3500,burst:2000,power:2,hp:18,step:310},
    tank_medium:{...INDUSTRY.tank_industry,plant:'tank_industry',type:'medium',cycle:2000,damage:60,hp:28,step:347},
    tank_heavy:{plant:'tank_industry',unit:'Ağır Tank',type:'heavy',price:3,batch:3,cycle:2500,damage:120,hp:140,step:520},
    patrol:{plant:'harbor',unit:'Hafif Gemi',type:'patrol',price:1,batch:1,hp:240,step:175,range:2,rounds:2,reload:3500,damage:40,landing:140,site:18},
    warship:{...INDUSTRY.harbor,unit:'Orta Gemi',plant:'harbor',type:'warship',hp:500,step:240,range:4,rounds:3,reload:5000,damage:95,landing:100,site:40},
    battleship:{plant:'harbor',unit:'Ağır Gemi',type:'battleship',price:5,batch:1,hp:1100,step:360,range:8,rounds:8,reload:7000,delay:5000,damage:210,landing:130,site:65},
    submarine:{plant:'harbor',unit:'Denizaltı',type:'submarine',price:3,batch:1,hp:280,step:220,range:0,rounds:2,reload:5000,damage:85,landing:180,site:0}
  };
  const TYPES=Object.fromEntries(Object.values(PRODUCTS).filter(s=>s.type).map(s=>[s.type,s]));
  const specOf=u=>TYPES[u?.type]||PRODUCTS.infantry;
  const isShip=u=>specOf(u).plant==='harbor';
  const isTank=u=>specOf(u).plant==='tank_industry';
  const isGun=u=>u.type==='artillery';
  const foot=u=>specOf(u).plant==='barracks';
  const armorOf=u=>specOf(u).hp||1;
  const hiddenSub=(u,now)=>u.type==='submarine'&&u.diveUntil>now&&!(u.revealUntil>now);
  const troops=p=>[p.unit,...p.extraUnits].filter(Boolean);
  const distance=(a,b)=>Math.hypot(a%COLS-b%COLS,Math.floor(a/COLS)-Math.floor(b/COLS));
  const airbase=b=>b.type==='hangar'||b.type==='runway';
  const stripCenter=b=>b.type==='carrier'?b.cell:b.cell+COLS+(b.type==='hangar'?8:1);
  const flightRange=(a,b)=>PRODUCTS[a.kind].range+5*(b?.level||0);
  const basedAt=(p,id)=>p.aircraft.filter(a=>a.base===id||a.dest===id).length;
  function polygonArea(path) {
    const xs=path.map(i=>i%COLS),ys=path.map(i=>Math.floor(i/COLS));
    const area={path,x0:Math.min(...xs),x1:Math.max(...xs),y0:Math.min(...ys),y1:Math.max(...ys)};
    const cells=new Set();
    Object.defineProperty(area,'cells',{value:cells});
    for(let j=0,k=path.length-1;j<path.length;k=j++) {
      const n=cheb(path[j],path[k]);
      for(let t=0;t<n;t++) cells.add(Math.round(xs[k]+(xs[j]-xs[k])*t/n)+COLS*Math.round(ys[k]+(ys[j]-ys[k])*t/n));
    }
    for(let y=area.y0;y<=area.y1;y++) {
      const cuts=[];
      for(let j=0,k=path.length-1;j<path.length;k=j++) if((ys[j]>y)!==(ys[k]>y))
        cuts.push(xs[j]+(y-ys[j])*(xs[k]-xs[j])/(ys[k]-ys[j]));
      cuts.sort((a,b)=>a-b);
      for(let j=0;j<cuts.length;j+=2) for(let x=Math.ceil(cuts[j]);x<=cuts[j+1];x++) cells.add(y*COLS+x);
    }
    return area;
  }
  function siteDistance(idx,b) {
    if(b.type==='capital')return cheb(idx,b.cell);
    const dx=idx%COLS-b.cell%COLS,dy=Math.floor(idx/COLS)-Math.floor(b.cell/COLS);
    return Math.max(0,-dx,dx-(INDUSTRY[b.type]?.width||4)+1,-dy,dy-3);
  }
  // Reuse A* scratch storage between synchronous searches, including across rooms.
  let scratch;
  function travelPath(game,p,u,goal) {
    const start=u.idx, ship=isShip(u),tank=isTank(u), grid=game.grid;
    const speed=specOf(u).step||game.cfg.INFANTRY_STEP_MS;
    const capture=u.area?1100/3:(tank?game.cfg['TANK_'+u.type.toUpperCase()+'_CAPTURE_MS']:game.cfg.INFANTRY_CAPTURE_MS)/3;
    const inside=u.area?.cells?.has(start);
    const seaCost=game.cfg.CROSSING_MS;
    if ((tank||isGun(u)) && !LAND_MASK[goal]) {
      // Stop on the last land cell along the requested bearing.
      const n=cheb(start,goal), x=start%COLS,y=Math.floor(start/COLS);
      const dx=goal%COLS-x,dy=Math.floor(goal/COLS)-y;
      goal=start;
      for(let k=1;k<=n;k++){
        const i=Math.round(y+dy*k/n)*COLS+Math.round(x+dx*k/n);
        if(!LAND_MASK[i] || !game.canEnter(p.id,i)) break;
        goal=i;
      }
    }
    if(start===goal) return [];
    // The first landing captures a connected 5×5 beachhead at no extra delay.
    if(!ship && !LAND_MASK[start] && LAND_MASK[goal] && cheb(start,goal)<=3) {
      let beach;
      anyNeighbor(start,i=>{
        if(LAND_MASK[i] && (!u.area?.cells||u.area.cells.has(i)) && game.canEnter(p.id,i) && cheb(i,goal)<cheb(start,goal) &&
           game.captureCells(p.id,i,game.areaAt(u,i)).includes(goal)) {
          if(beach===undefined || cheb(i,goal)<cheb(beach,goal)) beach=i;
        }
        return false;
      });
      if(beach!==undefined) return [beach];
    }
    if(!scratch) scratch={dist:new Float64Array(N),prev:new Int32Array(N),stamp:new Uint32Array(N),serial:0};
    const {dist,prev,stamp}=scratch, mark=++scratch.serial;
    const gx=goal%COLS,gy=Math.floor(goal/COLS);
    const heap=[];
    function push(i,g) {
      const dx=Math.abs(i%COLS-gx),dy=Math.abs(Math.floor(i/COLS)-gy);
      const h=(Math.max(dx,dy)+.41421356*Math.min(dx,dy))*speed+
        (LAND_MASK[i]!==LAND_MASK[goal]?seaCost:0);
      const entry={i,g,f:g+h};
      let k=heap.length;
      while(k && heap[(k-1)>>1].f>entry.f) { heap[k]=heap[(k-1)>>1]; k=(k-1)>>1; }
      heap[k]=entry;
    }
    function pop() {
      const top=heap[0],last=heap.pop();
      if(heap.length) {
        let k=0;
        while(2*k+1<heap.length) {
          let j=2*k+1;
          if(j+1<heap.length && heap[j+1].f<heap[j].f) j++;
          if(heap[j].f>=last.f) break;
          heap[k]=heap[j];k=j;
        }
        heap[k]=last;
      }
      return top;
    }
    const passable=new Set([-1,0,p.id]);
    const halls=new Set(),friendly=new Set([p.id]);
    for(const q of game.players.values()){
      if(game.partners(p.id,q.id)){passable.add(q.id);friendly.add(q.id);}
      else if(game.hostile(p.id,q.id)){passable.add(q.id);if(q.capital>=0)halls.add(q.capital);}
    }
    stamp[start]=mark;dist[start]=0;push(start,0);
    let best=start, budget=p.isBot?Math.min(5000,game.botSearchBudget):N;
    while(heap.length && budget>0) {
      const {i,g}=pop();
      if(g!==dist[i]) continue;
      budget--;
      if(p.isBot) game.botSearchBudget--;
      if(cheb(i,goal)<cheb(best,goal)) best=i;
      if(i===goal) break;
      const x=i%COLS,y=Math.floor(i/COLS);
      for(const [dy,dx] of DIRS8) {
        if(x+dx<0||x+dx>=COLS||y+dy<0||y+dy>=ROWS) continue;
        const j=i+dx+dy*COLS;
        if(ship && LAND_MASK[j]) continue;
        if((tank||isGun(u)||u.arc) && !LAND_MASK[j]) continue;
        if(LAND_MASK[j] && !passable.has(grid[j])) continue;
        if(j!==goal&&halls.has(j))continue;
        if(inside&&LAND_MASK[j]&&grid[j]!==p.id&&!u.area.cells.has(j))continue;
        const crossing=LAND_MASK[i]!==LAND_MASK[j];
        const cost=g+speed*(dx&&dy?Math.SQRT2:1)+(crossing?seaCost:
          LAND_MASK[j]&&!friendly.has(grid[j]) ? capture:0);
        if(stamp[j]===mark && dist[j]<=cost) continue;
        stamp[j]=mark;dist[j]=cost;prev[j]=i;push(j,cost);
      }
    }
    // On a distant bot order, plan another section after reaching this one.
    const route=[];
    if(best!==goal && !tank && !ship && (budget>0 || !p.isBot)) return route;
    for(let i=best;i!==start;i=prev[i]) route.push(i);
    return route;
  }

  /* Genişleme hızı R (piksel/sn): S = oyuncunun toplam piksel sayısı */
  function expansionRate(px, cfg) {
    cfg = cfg || CONFIG;
    return px < cfg.RATE_TIER1_MAX ? 1 : (px < cfg.RATE_TIER2_MAX ? 2 : 3);
  }

  function rleEncode(arr) {
    const out = [];
    let i = 0;
    while (i < arr.length) {
      const v = arr[i]; let j = i + 1;
      while (j < arr.length && arr[j] === v) j++;
      out.push(v, j - i); i = j;
    }
    return out;
  }
  function rleDecode(rle, len) {
    const out = new Int16Array(len);
    let p = 0;
    for (let i = 0; i + 1 < rle.length; i += 2) {
      const v = rle[i] | 0, n = rle[i + 1] | 0;
      if (n < 0 || p + n > len) throw new Error('rle overflow');
      if (v !== 0) out.fill(v, p, p + n);
      p += n;
    }
    if (p !== len) throw new Error('rle length mismatch');
    return out;
  }
  function freshGrid() {
    const g = new Int16Array(N);
    for (let i = 0; i < N; i++) g[i] = LAND_MASK[i] ? -1 : 0;
    return g;
  }

  /* ------------------------------------------------ SAF YAKALAMA KONTROLÜ ----
   * Sunucu (doğrulama) ve istemci (fare üstü vurgusu) AYNI fonksiyonu kullanır.
   * v = { grid, activeWar, pendingWar, isAlly, extraOwned?(idx) }
   * grid: -1 boş kara | 0 boş deniz | >0 sahibi olan hücre (denizde geçici işgal)  */
  function anyNeighbor(idx, test) {
    const r = (idx / COLS) | 0, c = idx - r * COLS;
    for (let k = 0; k < 8; k++) {
      const nr = r + DIRS8[k][0], nc = c + DIRS8[k][1];
      if (nr < 0 || nr >= ROWS || nc < 0 || nc >= COLS) continue;
      if (test(nr * COLS + nc)) return true;
    }
    return false;
  }
  function adjacentOwned(grid, idx, pid) { return anyNeighbor(idx, (n) => grid[n] === pid); }
  function captureCheck(v, pid, idx) {
    if (!Number.isInteger(idx) || idx < 0 || idx >= N) return { ok: false, code: 'bounds' };
    const cur = v.grid[idx];
    if (cur === pid) return { ok: false, code: 'own' };
    const land = LAND_MASK[idx] === 1;
    const naval = !!v.navalOpen;                                           // kurulumda ve ilk 5 sn: deniz kapalı
    if (!land) {
      if (!naval) return { ok: false, code: 'naval_locked' };
      if (cur !== 0) return { ok: false, code: 'sea_taken' };
    } else if (cur > 0) {
      if (v.protectedNow) return { ok: false, code: 'protected' };         // savaş koruması: işgal yok
      if (!v.activeWar(pid, cur)) {
        if (v.isAlly(pid, cur)) return { ok: false, code: 'ally' };
        if (v.pendingWar(pid, cur)) return { ok: false, code: 'war_pending' };
        return { ok: false, code: 'no_war' };
      }
    }
    const ex = v.extraOwned;
    // komşuluk: kara komşuluğu her zaman geçerli; deniz köprüsü (geçici deniz hücresi) yalnızca deniz açıkken
    if (!anyNeighbor(idx, (n) => (v.grid[n] === pid || (ex && ex(n))) && (naval || LAND_MASK[n] === 1))) return { ok: false, code: 'not_adjacent' };
    return { ok: true, kind: land ? (cur === -1 ? 'free' : 'enemy') : 'sea', target: cur };
  }

  const REJECT_TEXT = {
    no_war: 'Savaş ilan etmeden başka bir ülkenin topraklarını alamazsın!',
    war_pending: 'Savaş henüz başlamadı! Bir sonraki turda aktifleşecek.',
    ally: 'Müttefikinin topraklarına saldıramazsın.',
    not_adjacent: 'Sadece kendi sınırına komşu pikselleri alabilirsin.',
    sea_taken: 'Bu deniz hücresi başka bir ülke tarafından işgal edilmiş.',
    no_points: 'Genişleme puanın bitti. Yeni zar için turu bekle.',
    queue_full: 'Fetih kuyruğu dolu.',
    cell_busy: 'Bu piksel şu an başka bir ülke tarafından fethediliyor.',
    pool_empty: 'Yerleştirecek pikselin kalmadı.',
    need_capital: 'Önce başkentini seç ve onayla.',
    bad_capital: 'Başkent için uygun bir kara parçası seç.',
    cap_locked: 'Savaş sırasında mevcut başkent taşınamaz.',
    phase: 'Şu an bu işlem yapılamaz.',
    cooldown: 'Çok hızlı yazıyorsun.',
    bad_target: 'Geçersiz hedef.',
    not_ally: 'Piksel devri sadece müttefiklere yapılabilir.',
    gift_bad: 'Geçersiz puan transferi.',
    already_ally: 'Zaten müttefiksiniz.',
    at_war: 'Savaştaki ülkeyle ittifak kurulamaz. Önce barış yap.',
    no_war_with: 'Bu ülkeyle savaşta değilsin.',
    dup: 'Bu teklifi zaten gönderdin.',
    no_proposal: 'Teklif bulunamadı veya süresi doldu.',
    already_war: 'Bu ülkeyle zaten savaş halindesin.',
    ally_war: 'Müttefikine savaş açamazsın. Önce ittifakı boz.',
    not_allied: 'Bu ülkeyle müttefik değilsin.',
    lock: 'Antlaşma kilidi aktif.',
    color_taken: 'Bu renk başka bir oyuncu tarafından seçildi.',
    bad_color: 'Geçersiz renk (mavi tonları yasak).',
    dead: 'Ülken yok edildi.',
    no_sea: 'Denizaşırı toprak alınamaz: yalnızca kara sınırındaki pikselleri alabilirsin.',
    naval_locked: 'Deniz hareketi kilitli: kurulumda kullanılamaz, oyun başladıktan 5 sn sonra açılır.',
    protected: 'Savaş koruması: oyunun ilk turlarında işgal yapılamaz.',
    war_protect: 'Savaş koruması: ilk turlarda savaş ilan edilemez.',
    debt: 'Borcun var: borç ödenene kadar yeni genişleme kilitli (yeni zarla ödenir).',
    gift_cd: 'Puan transferi bekleme süresinde.',
    gift_adj: 'Devir yalnızca alıcının topraklarına komşu sınır pikselleriyle yapılabilir.',
    cap_gift: 'Başkent hiçbir diplomatik işlemle devredilemez.',
    cap_debt: 'Borcun varken başkent taşınamaz.',
    cap_same: 'Başkent zaten bu piksel.'
  };

  /* -------------------------------------------------------------------- GAME */
  class Game {
    constructor(opts) {
      opts = opts || {};
      this.cfg = Object.assign({}, CONFIG, opts.config || {});
      this.rng = opts.rng || Math.random;
      this.genToken = opts.genToken || function () {
        let s = '';
        for (let i = 0; i < 4; i++) s += Math.floor(Math.random() * 0xffffffff).toString(16).padStart(8, '0');
        return s;
      };
      this.grid = freshGrid();
      this.players = new Map();
      this.unions=new Map();this.nextUnion=1;
      this.nextId = 1;
      this.nextBuildingId = 1;
      this.nextUnitId = 1;
      this.phase = 'LOBBY';
      this.timer = 0;
      this.round = 0;
      this.countdown = null;
      this.lobbyElapsed = 0;
      this.nowMs = 0;
      this.acc = 0;
      this.matchId = '';
      this.wars = new Map();       // pairKey -> {a,b,declared,startRound,active}
      this.allies = new Set();     // pairKey
      this.locks = new Map();      // pairKey -> {type:'peace'|'alliance'|'breakup', until}
      this.proposals = new Map();  // id -> {id,kind,from,to,exp}
      this.nextProposalId = 1;
      this.pending = new Map();    // idx -> pid  (fethedilmekte olan şeritli pikseller)
      this.seaExpiries = new Map(); // idx -> mutlak deterministik bitiş zamanı (ms)
      this.navalUnlockAt = Infinity; // deniz hareketinin açılacağı oyun saati (kurulum boyunca kapalı)
      this.out = [];
      this.tickCount = 0;
      this.winners = null;
      this.rank = null;
      this.overTimer = 0;
      this.suspects = new Set();
    }

    /* ---------- çıkış kuyruğu (taşıyıcıdan bağımsız) ---------- */
    emit(msg, to) { this.out.push({ to: to === undefined ? 'all' : to, msg: msg }); }
    drain() { const o = this.out; this.out = []; return o; }
    news(text, kind, who) { this.emit({ t: 'news', text: text, kind: kind || 'info', who: who || [] }); }
    notice(pid, text, kind) { this.emit({ t: 'notice', text: text, kind: kind || 'info' }, pid); }
    reject(pid, code, text) {
      const p = this.players.get(pid);
      if (!p) return;
      p.rej10++;
      const last = p.lastReject[code];
      if (last !== undefined && this.nowMs - last < 1500) return; // spam kontrolü
      p.lastReject[code] = this.nowMs;
      this.emit({ t: 'reject', code: code, text: text || REJECT_TEXT[code] || 'Reddedildi.' }, pid);
    }

    publicCfg() {
      const c = this.cfg;
      return {
        proto: PROTOCOL, mapHash: MAP_HASH, rows: ROWS, cols: COLS, MAP:c.MAP,seed:c.seed,
        MIN_PLAYERS: c.MIN_PLAYERS, MAX_PLAYERS: c.MAX_PLAYERS, LOBBY_COUNTDOWN: c.LOBBY_COUNTDOWN,
        LOBBY_WAIT_SECONDS: c.LOBBY_WAIT_SECONDS, SETUP_SECONDS: c.SETUP_SECONDS, ROUND_SECONDS: c.ROUND_SECONDS,
        START_POOL: c.START_POOL, MAX_CELLS_PER_MESSAGE: c.MAX_CELLS_PER_MESSAGE, NAME_MAX: c.NAME_MAX,
        CHAT_MAX: c.CHAT_MAX, CHAT_COOLDOWN_MS: c.CHAT_COOLDOWN_MS, DM_COOLDOWN_MS: c.DM_COOLDOWN_MS,
        WAR_DELAY_ROUNDS: c.WAR_DELAY_ROUNDS, PACT_LOCK_ROUNDS: c.PACT_LOCK_ROUNDS, MAX_QUEUE: c.MAX_QUEUE,
        SETUP_FREE_PLACEMENT: c.SETUP_FREE_PLACEMENT, WAR_PROTECTION_ROUNDS: c.WAR_PROTECTION_ROUNDS, FLAG_PENALTY: c.FLAG_PENALTY,
        DEBT_FLOOR: c.DEBT_FLOOR, GIFT_MAX_CELLS: c.GIFT_MAX_CELLS, GIFT_COOLDOWN_ROUNDS: c.GIFT_COOLDOWN_ROUNDS
      };
    }
    info() {
      return {
        phase: this.phase, players: this.players.size, max: this.cfg.MAX_PLAYERS, humans: this.humanCount(),
        bots: this.players.size - this.humanCount(), countdown: this.countdown,
        wait: this.phase === 'LOBBY' ? Math.max(0, this.cfg.LOBBY_WAIT_SECONDS - this.lobbyElapsed) : 0, round: this.round
      };
    }

    /* ---------- oyuncular ---------- */
    colorTaken(hex, exceptPid) {
      for (const p of this.players.values()) if (p.id !== exceptPid && p.color === hex) return true;
      return false;
    }
    freePaletteColors() {
      return PALETTE.filter(c => !this.colorTaken(c.hex, 0));
    }
    pickFreeColor() {
      const free = this.freePaletteColors();
      return free.length ? free[Math.floor(this.rng() * free.length)].hex : null;
    }

    addPlayer(info, isBot) {
      info = info || {};
      if (this.phase !== 'LOBBY') return { ok: false, code: 'in_progress', text: 'Oyun zaten başladı.' };
      if (this.players.size >= this.cfg.MAX_PLAYERS) return { ok: false, code: 'full', text: 'Sunucu dolu.' };
      let color = null;
      if (info.color !== undefined && info.color !== null) {
        color = normalizeColor(info.color);
        if (!color || !PALETTE_HEX.has(color)) return { ok: false, code: 'bad_color', text: REJECT_TEXT.bad_color };
        if (this.colorTaken(color, 0)) return { ok: false, code: 'color_taken', text: REJECT_TEXT.color_taken };
      }
      const id = this.nextId++;
      let name = sanitizeName(info.name, this.cfg.NAME_MAX) || ('ÜLKE ' + id);
      const lower = new Set(Array.from(this.players.values()).map(p => p.name.toLowerCase()));
      if (lower.has(name.toLowerCase())) {
        let k = 2, cand;
        do { cand = Array.from(name).slice(0, this.cfg.NAME_MAX - String(k).length - 1).join('') + ' ' + k; k++; }
        while (lower.has(cand.toLowerCase()));
        name = cand;
      }
      const p = {
        id: id, name: name, color: color, flag: validateFlag(info.flag), isBot: !!isBot, connected: true, alive: true,
        token: isBot ? '' : this.genToken(), pool: 0, px: 0, capital: -1, needCapital: false, capDue: 0,
        points: 0, dice: [0, 0], queue: [], queued: new Set(), siege: false, lost: {},
        botDue: 0, lastChat: -1e9, lastDm: -1e9, lastReject: {}, rej10: 0, giftUntil: 0,
        // economy / military (spec slice)
        money: 0, infantry: 0, tanks: {light:0, medium:0, heavy:0}, tankUnits: [], extraUnits: [],
        ships: {medium:0, heavy:0, sub:0}, planes: {fighter:0, bomber:0, recon:0},
        buildings: [], aircraft:[], nextIncomeMs: this.cfg.INCOME_INTERVAL_MS,
        grossIncome: 0, factoryIncome: 0, upkeep: 0, netIncome: 0,
        prodQueue: [] // {kind, readyMs, buildingId}
      };
      this.players.set(id, p);
      this.afterRosterChange();
      return { ok: true, pid: id, token: p.token };
    }

    addBot() {
      const color = this.pickFreeColor();
      if (!color) return { ok: false, code: 'full' };
      const used = new Set(Array.from(this.players.values()).map(p => p.name));
      const free = BOT_NAMES.filter(n => !used.has(n));
      const name = free.length ? free[Math.floor(this.rng() * free.length)] : 'BOT ' + this.nextId;
      return this.addPlayer({ name: name, color: color }, true);
    }
    fillBots(target) {
      const cap = Math.min(target, this.cfg.MAX_PLAYERS);
      while (this.players.size < cap) {
        if (!this.addBot().ok) break;
      }
    }

    setColor(pid, hex) {
      const p = this.players.get(pid);
      if (!p) return;
      if (this.phase !== 'LOBBY') return this.reject(pid, 'phase', 'Renk sadece lobide seçilebilir.');
      const c = normalizeColor(hex);
      if (!c || !PALETTE_HEX.has(c) || isBlueish(c)) return this.reject(pid, 'bad_color');
      if (this.colorTaken(c, pid)) { this.reject(pid, 'color_taken'); return this.emitSnapshot(pid); }
      p.color = c;
      this.emitSnapshots();
    }
    autoAssignColors() {
      for (const p of this.players.values()) if (!p.color) p.color = this.pickFreeColor() || PALETTE[0].hex;
    }

    removePlayer(pid) {
      if (this.phase === 'LOBBY') {
        if (this.players.delete(pid)) this.afterRosterChange();
      } else {
        this.setConnected(pid, false);
      }
    }
    setConnected(pid, flag) {
      const p = this.players.get(pid);
      if (!p) return;
      if (this.phase === 'LOBBY' && !flag && !p.isBot) { this.removePlayer(pid); return; }
      p.connected = !!flag;
    }
    humanCount() { let n = 0; for (const p of this.players.values()) if (!p.isBot) n++; return n; }
    connectedHumans() { let n = 0; for (const p of this.players.values()) if (!p.isBot && p.connected) n++; return n; }
    aliveList() { return Array.from(this.players.values()).filter(p => p.alive); }

    afterRosterChange() {
      if (this.phase !== 'LOBBY') return;
      if (this.players.size >= this.cfg.MIN_PLAYERS) {
        if (this.countdown === null) this.countdown = this.cfg.LOBBY_COUNTDOWN;
      } else {
        this.countdown = null;
      }
      this.emitSnapshots();
    }

    /* ---------- ilişkiler ---------- */
    navalOpen() { return this.phase === 'PLAYING' && this.nowMs >= this.navalUnlockAt; }
    navalLeftMs() { return (this.phase === 'PLAYING' && isFinite(this.navalUnlockAt)) ? Math.max(0, Math.round(this.navalUnlockAt - this.nowMs)) : -1; }
    inProtection() { return this.phase === 'PLAYING' && this.round <= this.cfg.WAR_PROTECTION_ROUNDS; }
    partners(a,b) {
      if(a===b||b<=0)return false;
      const p=this.players.get(a),q=this.players.get(b);
      return !!(p&&q&&p.alive&&q.alive&&((p.team&&p.team===q.team)||(p.union&&p.union===q.union)));
    }
    isAlly(a,b) {return this.partners(a,b)||this.allies.has(pairKey(a,b));}
    activeWar(a, b) { const w = this.wars.get(pairKey(a, b)); return !!(w && w.active); }
    pendingWar(a, b) { const w = this.wars.get(pairKey(a, b)); return !!(w && !w.active); }
    hasActiveWar(pid) { for (const w of this.wars.values()) if (w.active && (w.a === pid || w.b === pid)) return true; return false; }
    activeFronts(pid) {
      const out = [];
      for (const w of this.wars.values()) if (w.active && (w.a === pid || w.b === pid)) out.push(w.a === pid ? w.b : w.a);
      return out;
    }
    lockOf(a, b) {
      const l = this.locks.get(pairKey(a, b));
      return (l && l.until > this.round) ? l : null;
    }
    view(p) {
      return {
        grid: this.grid, activeWar: (a, b) => this.activeWar(a, b), pendingWar: (a, b) => this.pendingWar(a, b),
        isAlly: (a, b) => this.isAlly(a, b), extraOwned: p ? (i) => p.queued.has(i) : null,
        protectedNow: this.inProtection(),
        navalOpen: this.navalOpen()
      };
    }

    /* ---------- zaman: advance(ms) -> pump (fetih ilerlemesi) + her 1000 ms'de tick ---------- */
    advance(ms) {
      if (!Number.isFinite(ms) || ms <= 0) return;
      this.nowMs += ms;
      if(this.phase==='PLAYING')for(const p of this.players.values())if(p.alive&&p.needCapital&&p.moraleUntil&&this.nowMs>=p.moraleUntil)this.safeCapital(p);
      this.pump(ms);
      this.expireSeaCells();
      this._productionTick();
      this._infantryTick(ms);
      this.updateIndustryOwners();
      if(this.phase==='PLAYING') this.airTick(ms);
      this.acc += ms;
      while (this.acc >= 1000) { this.acc -= 1000; this.tick(); }
    }

    controlsBuilding(p, b) {
      return b.footprint.every(i => !LAND_MASK[i] || this.grid[i]===p.id);
    }

    updateIndustryOwners() {
      for(const p of this.players.values()) for(const b of [...p.buildings]) {
        if(this.controlsBuilding(p,b)) continue;
        const q=this.players.get(this.grid[b.footprint.find(i=>LAND_MASK[i])]);
        if(!q?.alive || !this.controlsBuilding(q,b)) continue;
        p.buildings.splice(p.buildings.indexOf(b),1);
        q.buildings.push(b);b.owner=q.id;
        this.notice(q.id,INDUSTRY[b.type].name+' ele geçirildi.','ok');
        this.notice(p.id,INDUSTRY[b.type].name+' kaybedildi.','war');
        this.emitYou(p.id);this.emitYou(q.id);
      }
    }

    buildingView(p) {
      const own=troops(p),list=[];
      for(const q of this.players.values()) for(const b of q.buildings) {
        if(p!==q && !this.isAlly(p.id,q.id) && !this.canSee(p,q,b.cell,own,b)) continue;
        list.push({id:b.id,owner:q.id,type:b.type,cell:b.cell,hp:b.hp,maxHp:300,
          level:b.level||0,training:Math.max(0,(b.trainingUntil||0)-this.nowMs),repair:Math.max(0,(b.repairUntil||0)-this.nowMs),
          constructing:b.constructing,disabled:!this.controlsBuilding(q,b),
          constructionMs:b.constructing?Math.max(0,b.readyAt-this.nowMs):0});
      }
      return list;
    }

    buildFor(pid, type, cellIdx) {
      const p = this.players.get(pid);
      if (!p || !p.alive) return {ok:false, code:'no_player'};
      if (this.phase !== 'PLAYING') return {ok:false, code:'phase', text:'İnşaat oyun başladıktan sonra yapılabilir.'};
      if(typeof type!=='string'||!Object.hasOwn(INDUSTRY,type)) return {ok:false,code:'bad_type'};
      const {cost,name}=INDUSTRY[type];
      if(p.points<cost) return {ok:false,code:'no_points',text:`Puan yetmiyor. ${name} için ${cost} puan gerekli.`};
      const footprint=siteFor(this.grid,pid,type,cellIdx);
      if(!footprint) return {ok:false,code:'bad_cell',text:type==='harbor'?
        'Tersane için en az 8 kendi kara pikselin ve en az 1 deniz pikseli gerekli.':`${INDUSTRY[type].width||4}×4 alanın tamamı kendi karanda olmalı.`};
      for (const owner of this.players.values()) {
        if(owner.alive&&footprint.includes(owner.capital))return {ok:false,code:'occupied',text:'Başkent alanı boş kalmalı.'};
        if (owner.buildings.some(b => !b.destroyed && (b.footprint || [b.cell]).some(i => footprint.includes(i))))
          return {ok:false, code:'occupied', text:'Bu konumda zaten bina var.'};
      }
      p.points-=cost;
      const b={id:'b'+this.nextBuildingId++,owner:pid,type,cell:cellIdx,footprint,hp:300,level:type==='city'?1:0,
        constructing:true,readyAt:this.nowMs+this.cfg.BUILD_TIME_MS};
      p.buildings.push(b);
      this.notice(pid,name+' inşaatı başladı.','ok');
      this.emitYou(pid);
      return {ok:true, building:b};
    }

    produceFor(pid, kind, buildingId, spend) {
      const p = this.players.get(pid);
      if (!p || !p.alive) return {ok:false, code:'no_player'};
      if (this.phase !== 'PLAYING') return {ok:false, code:'phase', text:'Üretim oyun başladıktan sonra yapılabilir.'};
      const b=p.buildings.find(v=>v.id===buildingId);
      const spec=typeof kind==='string'&&Object.hasOwn(PRODUCTS,kind)&&PRODUCTS[kind];
      if(!b||b.constructing||!this.controlsBuilding(p,b)||!spec||spec.plant!==b.type)
        return {ok:false,code:'no_building',text:'Bu tesis üretime hazır değil.'};
      if(!Number.isSafeInteger(spend)||spend<spec.price||spend%spec.price||spend>p.points)
        return {ok:false,code:'no_points',text:'Puan yetmiyor veya geçersiz miktar.'};
      if(b.trainingUntil>this.nowMs)
        return {ok:false,code:'training',text:`Yeni sipariş için ${Math.ceil((b.trainingUntil-this.nowMs)/1000)} sn bekle.`};
      const nextOrder=this.nowMs+10000;
      if(b.type==='hangar') {
        if(spend!==spec.price||basedAt(p,b.id)>=3)
          return {ok:false,code:'capacity',text:'Tek uçak sipariş et. Fabrikada en fazla üç uçak konuşlanabilir.'};
        p.points-=spend;
        b.trainingUntil=nextOrder;
        const idx=stripCenter(b);
        p.aircraft.push({id:'f'+this.nextUnitId++,kind,base:b.id,idx,x:idx%COLS,y:Math.floor(idx/COLS),
          hp:spec.hp,state:'parked',ready:0});
        this.notice(pid,`+1 ${spec.unit} hazır`,'production');
        this.emitYou(pid);return {ok:true};
      }
      if(kind==='carrier'&&spend!==spec.price)return {ok:false,code:'capacity',text:'Tek seferde bir uçak gemisi üret.'};
      const water=b.type==='harbor',type=spec.type;
      // Prefer a free exit just outside the sprite, still touching the facility.
      const exits=new Set();
      for(const i of b.footprint) if(!!LAND_MASK[i]!==water) anyNeighbor(i,j=>{
        if(!b.footprint.includes(j) && (water?!LAND_MASK[j]:LAND_MASK[j]&&this.grid[j]===pid) &&
          !p.buildings.some(v=>v.footprint.includes(j))) exits.add(j);
        return false;
      });
      const positions=[...exits,...b.footprint.filter(i=>!!LAND_MASK[i]!==water)];
      const existing=troops(p);
      const idx=positions.find(i=>!existing.some(u=>cheb(u.idx,i)<3))??
        positions.find(i=>!existing.some(u=>u.idx===i));
      const count=spend/spec.price*spec.batch;
      const same=existing.find(u=>u.type===type && positions.includes(u.idx) && !u.fighting && u.target===null && !u.crossing && !u.capture);
      if(idx===undefined&&(!same||type==='carrier')) return {ok:false,code:'occupied',text:'Önce tesisin çıkışını boşalt.'};
      p.points-=spend;
      b.trainingUntil=nextOrder;
      if(b.type==='barracks') p.infantry+=count;
      if(idx===undefined) same.count+=count;
      else {
        const u={id:'a'+this.nextUnitId++,idx,count,type,target:null,stepMs:0,capture:null};
        if(!p.unit) p.unit=u;else p.extraUnits.push(u);
      }
      this.notice(pid,`+${count.toLocaleString('tr-TR')} ${spec.unit} hazır`,'production');
      this.emitYou(pid);
      return {ok:true};
    }

    citySupport(p) {
      let levels=0;
      for(const b of p.buildings)if(b.type==='city'&&!b.constructing&&b.hp>150&&this.controlsBuilding(p,b))levels+=b.level;
      return {income:levels/2,bonus:Math.min(12,levels*2)};
    }

    maintain(p,m) {
      const b=p.buildings.find(v=>v.id===m.id);
      if(!p.alive||this.phase!=='PLAYING'||!b||!this.controlsBuilding(p,b)||b.repairUntil)return;
      const repair=m.t==='repair';
      if(repair?b.hp>150:b.type!=='city'||b.level>=3||b.constructing||b.hp<=150)return;
      const cost=repair?2:b.level===1?6:10;
      if(p.points<cost)return this.reject(p.id,'no_points',`${cost} puan gerekli.`);
      p.points-=cost;
      if(repair)b.repairUntil=this.nowMs+5000;
      else b.level++;
      this.emitYou(p.id);
    }

    _productionTick() {
      if (this.phase !== 'PLAYING') return;
      for (const p of this.players.values()) {
        for (const building of p.buildings) {
          if(building.repairUntil) {
            if(!this.controlsBuilding(p,building))building.repairUntil=0;
            else if(this.nowMs>=building.repairUntil) {
              building.hp=300;building.repairUntil=0;this.emitYou(p.id);
            }
          }
          if(building.constructing && this.nowMs>=building.readyAt) {
            building.constructing=false;
            this.notice(p.id,INDUSTRY[building.type].name+' tamamlandı.','ok');
            this.emitYou(p.id);
          }
        }
      }
    }

    hostile(pid, owner) {
      return owner > 0 && owner !== pid && !this.inProtection() &&
        this.activeWar(pid,owner) && !this.isAlly(pid,owner);
    }

    canEnter(pid, i) {
      return !LAND_MASK[i] || this.grid[i] === -1 || this.grid[i] === pid || this.partners(pid,this.grid[i])||this.hostile(pid,this.grid[i]);
    }
    enemyHall(pid,i) {
      const id=this.grid[i];
      return id>0&&id!==pid&&this.players.get(id)?.capital===i&&!this.partners(pid,id);
    }
    hall(p) {
      if(!p.alive||p.capital<0)return null;
      if(p.hall?.cell!==p.capital){
        if(p.hall)p.hall.hp=0;
        p.hall={id:'capital'+p.id,owner:p.id,type:'capital',hp:500,cell:p.capital,footprint:[p.capital]};
      }
      return p.hall;
    }
    targets(p) {
      const hall=this.hall(p);
      return hall?[hall,...p.buildings]:p.buildings;
    }

    cancelOccupation(p,u) {
      if (!u.capture) return;
      for (const i of u.capture.cells) if (this.pending.get(i) === p.id) this.pending.delete(i);
      u.capture = null;
    }

    damageSite(b,damage,attacker) {
      const owner=this.players.get(b.owner);
      if(b.hp<=0)return;
      b.hp=Math.max(0,b.hp-damage);
      if(b.type==='capital'){
        if(!b.hp&&owner.hall===b&&owner.capital===b.cell)this.capitalLost(owner,attacker);
        return;
      }
      if(b.hp<=0) {
        owner.buildings=owner.buildings.filter(v=>v!==b);
        this.notice(owner.id,INDUSTRY[b.type].name+' yıkıldı.','war');
        this.emitYou(owner.id);
      }
    }

    // Direct attacks stop at the nearest edge. Capturing the surrounding
    // territory instead keeps the facility intact for its new owner.
    siegeTick(p,u,ms) {
      if(!u.attack || isShip(u)||isGun(u)) return false;
      const b=u.attack;
      if(b.hp<=0 || !this.hostile(p.id,b.owner)) {
        this.orderMove(p,u,null);return true;
      }
      if(!LAND_MASK[u.idx] || siteDistance(u.idx,b)>1) {
        if(u.target===null) u.attack=null;
        return false;
      }
      this.cancelOccupation(p,u);u.target=null;u.route=null;u.crossing=null;
      this.damageSite(b,ms*(u.type?0.03:0.02)*(p.needCapital ? 0.75 : 1),p);
      return true;
    }

    subOrder(pid,id,dive) {
      const p=this.players.get(pid),u=p?.alive&&troops(p).find(v=>v.id===id);
      if(this.phase!=='PLAYING'||!u||u.type!=='submarine') return;
      if(dive) {
        if(u.diveReady>this.nowMs) return this.notice(pid,'Dalış henüz hazır değil.','warn');
        u.diveUntil=this.nowMs+60000;
        u.diveReady=u.diveUntil+15000;
        u.silent=true;
      } else if(u.diveUntil>this.nowMs) u.silent=!u.silent;
      this.emitYou(pid);
    }

    navalTick(ms) {
      const fleets=this.aliveList().map(p=>({p,units:troops(p)}));
      const dirty=new Set(),salvos=[],previous=new Map();
      for(const {units} of fleets) for(const u of units) {
        if(u.seaTarget) previous.set(u,u.seaTarget);
        u.seaTarget=null;
      }
      const hull=u=>u.count*armorOf(u)-(u.wear||0);
      const hit=(u,n)=>{
        const armor=armorOf(u);
        const damage=(u.wear||0)+n;
        u.count=Math.max(0,u.count-Math.floor(damage/armor));
        u.wear=damage%armor;
      };
      for(const {p,units} of fleets) for(const ship of units) {
        const gun=isGun(ship);
        if((!isShip(ship)&&!gun)||!ship.count) continue;
        if(gun&&ship.attack&&(ship.attack.hp<=0||!this.hostile(p.id,ship.attack.owner))) this.orderMove(p,ship,null);
        const spec=specOf(ship),diving=ship.diveUntil>this.nowMs;
        if(diving&&ship.silent) continue;
        let target=null,priority=Infinity,contact=null,closest=Infinity;
        function consider(q,obj,idx,rank) {
          const d=distance(ship.idx,idx);
          if(!spec.range||d>spec.range) return;
          const value=(ship.attack===obj || ship.aim===idx?-20:rank)+d;
          if(value<priority) {priority=value;target={q,obj,idx};}
        }
        for(const {p:q,units:others} of fleets) {
          if(!this.hostile(p.id,q.id)) continue;
          for(const v of others) {
            if(!v.count || !ship.count || hiddenSub(v,this.nowMs)) continue;
            if(!LAND_MASK[v.idx]) {
              if(gun) continue;
              const d=distance(ship.idx,v.idx);
              const escort=ship.type==='patrol'||ship.type==='submarine';
              if(d>(isShip(v)?this.cfg.SEA_DUEL_RANGE:escort?5:4)) continue;
              const score=d+(isShip(v)===escort?10:0);
              if(score<closest) {closest=score;contact={q,obj:v,idx:v.idx};}
            } else consider(q,v,v.idx,0);
          }
          for(const b of this.targets(q)) {
            if(siteDistance(ship.idx,b)>spec.range) continue;
            for(const i of b.footprint) consider(q,b,i,gun?10:2);
          }
        }
        if(contact && (!hiddenSub(ship,this.nowMs)||this.nowMs>=(ship.reloadAt||0))) {
          target=contact;ship.seaTarget=target.obj.id;
          if(!isShip(target.obj)) target.obj.seaTarget=ship.id;
          ship.stepMs=0;
        }
        if(!target) {ship.windup=null;continue;}
        if(gun && (target.obj===ship.attack || (ship.aim!=null&&!ship.attack))) {
          ship.target=null;ship.route=null;ship.stepMs=0;
        }
        if(this.nowMs<(ship.reloadAt||0)) continue;
        if(spec.delay && ship.windup==null) ship.windup=this.nowMs+spec.delay;
        if(ship.windup>this.nowMs) continue;
        const {obj,q,idx}=target;
        if(diving) ship.revealUntil=this.nowMs+3000;
        ship.reloadAt=this.nowMs+spec.reload;
        ship.shot={from:ship.idx,to:idx,at:this.nowMs,target:obj.id};
        salvos.push({obj,ship,count:ship.count,p});
        dirty.add(p);dirty.add(q);
      }
      // Resolve simultaneous volleys after every ship has picked its opponent.
      for(const {obj,ship,count,p} of salvos) {
        const spec=specOf(ship);
        if(obj.footprint) {
          if(obj.hp>0) this.damageSite(obj,Math.min(75,Math.round(spec.site*Math.sqrt(count))),p);
        } else if(isShip(obj)) {
          hit(obj,Math.round(spec.damage*(.84+this.rng()*.32)*Math.min(2,Math.sqrt(count))));
        } else if(!LAND_MASK[obj.idx]) {
          const loss=Math.min(Math.ceil(obj.count*(spec.landing/650)),spec.landing*count);
          if(loss && hull(ship)>0) hit(ship,Math.min(hull(ship),Math.ceil(loss*.08)));
          hit(obj,loss);
        } else {
          // A shore volley suppresses movement but never locks retreat orders.
          const strength=obj.count*armorOf(obj);
          const gun=isGun(ship);
          hit(obj,Math.max(1,Math.min((gun?22:spec.rounds*4)*count,Math.ceil(strength*(gun ? .12 : .08)))));
          obj.shelledUntil=this.nowMs+(gun?spec.reload:this.cfg.BOMBARD_MS);
        }
      }
      const afloat=new Set();
      for(const {units} of fleets) for(const u of units) if(u.count>0&&!LAND_MASK[u.idx]) afloat.add(u.id);
      for(const {p,units} of fleets) for(const u of units) {
        if(u.seaTarget && !afloat.has(u.seaTarget)) u.seaTarget=null;
        if((previous.get(u)||null)!==u.seaTarget) {
          u.fighting=isShip(u)&&!!u.seaTarget;dirty.add(p);
        }
      }
      for(const p of dirty) {
        const live=troops(p).filter(u=>{
          if(!u.count) this.cancelOccupation(p,u);
          return u.count>0;
        });
        p.infantry=live.reduce((n,u)=>n+(foot(u)?u.count:0),0);
        p.unit=live.shift()||null;p.extraUnits=live;
      }
      for(const p of dirty) this.emitYou(p.id);
    }

    navalView(u) {
      if(!isShip(u)) return undefined;
      const ms=Math.max(0,(u.reloadAt||0)-this.nowMs);
      const {hp:maxHp,reload,rounds}=specOf(u);
      const dive=Math.max(0,(u.diveUntil||0)-this.nowMs);
      return {ms,reload,rounds,dive,silent:dive>0&&u.silent,exposed:u.revealUntil>this.nowMs,
        cooldown:Math.max(0,(u.diveReady||0)-this.nowMs),aimMs:Math.max(0,(u.windup||0)-this.nowMs),
        hp:maxHp-(u.wear||0),maxHp,from:u.shot?.from,to:u.shot?.to,target:u.shot?.target};
    }

    // A nearby hostile army pins movement and occupation. Each soldier lost
    // takes one opponent with them, even when several armies share a front.
    combatTick(ms) {
      const forces = [];
      for (const p of this.players.values()) {
        if (!p.alive) continue;
        const units = [p.unit,...p.extraUnits].filter(Boolean);
        const bonus=this.citySupport(p).bonus;
        for (const u of units) {
          u.cityBonus=(foot(u)?bonus:0)-(p.needCapital?25:0);
          const weapon=specOf(u);
          if(weapon.cycle) {
            const next=u.fighting?(u.burstTime||0)+ms:0;
            u.fireNow=!u.fighting||next>=weapon.cycle;
            u.burstTime=next%weapon.cycle;
          }
          u.fighting=isShip(u)&&!!u.seaTarget; u.front=null;
          if (u.crossing) u.crossing.underFire=false;
        }
        forces.push({p,units});
      }
      const contacts = [], underFire = new Set();
      for (let i=0; i<forces.length; i++) for (let j=i+1; j<forces.length; j++) {
        const a=forces[i], b=forces[j];
        if (!this.hostile(a.p.id,b.p.id)) continue;
        for (const u of a.units) for (const v of b.units) {
          // Transports never fight each other. A land defender can cover the landing cell.
          if (!LAND_MASK[u.idx] || !LAND_MASK[v.idx]) {
            const [ship,guard]=LAND_MASK[u.idx]?[v,u]:[u,v];
            if (LAND_MASK[guard.idx] && ship.crossing?.kind==='land' &&
                cheb(guard.idx,ship.crossing.next)<=6) underFire.add(ship);
            continue;
          }
          if (cheb(u.idx,v.idx)>(isGun(u)||isGun(v)?2:6)) continue;
          contacts.push([u,v]);
          u.fighting=v.fighting=true;
        }
      }
      if (!contacts.length && !underFire.size) return;
      for (const ship of underFire) {
        const t=ship.crossing;
        t.underFire=true;
        t.fireMs=(t.fireMs||0)+Math.max(0,Math.min(ms,t.readyAt-this.nowMs+ms));
        t.initialCount??=ship.count;
        const losses=Math.floor(t.initialCount*this.cfg.LANDING_LOSS_FRACTION*
          Math.min(1,t.fireMs/this.cfg.CROSSING_MS));
        ship.count=Math.max(0,ship.count-losses+(t.losses||0));
        t.losses=losses;
      }
      for (const {p,units} of forces) for (const u of units) {
        if (!u.fighting || u.seaTarget) continue;
        u.crossing=null;
        this.cancelOccupation(p,u);
        u.stepMs=0;
        u.combatMs=(u.combatMs||0)+ms;
        u.lossBudget=Math.floor(u.combatMs/50);
        u.combatMs%=50;
      }
      // Rotate first contact so reinforcements share the losses.
      const first=contacts.length ? Math.floor(this.nowMs/100)%contacts.length : 0;
      for (let i=0;i<contacts.length;i++) {
        const [u,v]=contacts[(first+i)%contacts.length];
        const loss=Math.min(u.lossBudget,v.lossBudget,
          u.count*armorOf(u)-(u.wear||0),v.count*armorOf(v)-(v.wear||0));
        if(!u.type && !v.type&&!u.cityBonus&&!v.cityBonus) {u.count-=loss;v.count-=loss;}
        else {
          for(const [attacker,defender] of [[u,v],[v,u]]) {
            const w=specOf(attacker);
            if(!loss || isGun(attacker) || attacker.burstTime>=w.burst || (w.damage&&!attacker.fireNow)) continue;
            let hit=w.damage||loss*(w.power||1);
            if(attacker.cityBonus) {
              const extra=(attacker.cityCarry||0)+hit*attacker.cityBonus;
              hit+=Math.floor(extra/100);attacker.cityCarry=extra%100;
            }
            attacker.fireNow=false;
            if(defender.type) {
              const damage=(defender.wear||0)+hit;
              defender.count=Math.max(0,defender.count-Math.floor(damage/armorOf(defender)));
              defender.wear=damage%armorOf(defender);
            } else defender.count=Math.max(0,defender.count-hit);
          }
        }
        u.lossBudget-=loss; v.lossBudget-=loss;
        u.fighting=v.fighting=false;
      }
      // Connected, surviving contacts share a display front; units keep their own losses and orders.
      const parent=new Map();
      function root(id) {
        while (parent.has(id)) {
          const next=parent.get(id);
          if (parent.has(next)) parent.set(id,parent.get(next));
          id=next;
        }
        return id;
      }
      for (const [u,v] of contacts) if (u.count && v.count) {
        u.fighting=v.fighting=true;
        const a=root(u.id), b=root(v.id);
        if (a!==b) parent.set(a<b?b:a,a<b?a:b);
      }
      for (const {p,units} of forces) {
        const live=units.filter(u=>u.count>0);
        if (units.some(u=>!u.count && u.crossing)) this.notice(p.id,'Çıkarma birliği kıyı savunmasında kaybedildi.','war');
        for (const u of live) if (u.fighting&&!u.seaTarget) u.front=root(u.id);
        p.infantry=live.reduce((sum,u)=>sum+(foot(u)?u.count:0),0);
        p.unit=live.shift()||null;
        p.extraUnits=live;
      }
      if(Math.floor(this.nowMs/200)!==Math.floor((this.nowMs-ms)/200))
        for(const {p,units} of forces)
          if(!p.isBot && units.some(u=>u.fighting || !u.count || underFire.has(u))) this.emitYou(p.id);
    }

    armyView(u,owner) {
      return {id:u.id,type:u.type,naval:this.navalView(u),seaTarget:u.seaTarget,
        artillery:isGun(u)?{...u.shot,reload:PRODUCTS.artillery.reload,rounds:1,ms:Math.max(0,(u.reloadAt||0)-this.nowMs)}:undefined,
        shelled:u.shelledUntil>this.nowMs||!!u.seaTarget&&!isShip(u),burstTime:u.burstTime,owner,idx:u.idx,count:u.count,
        fighting:!!u.fighting,front:u.front,crossing:this.crossingView(u)};
    }

    airfields(p) {
      const bases=p.buildings.filter(b=>airbase(b)&&!b.constructing&&this.controlsBuilding(p,b));
      for(const u of troops(p))if(u.type==='carrier'&&u.count)
        bases.push({id:u.id,type:'carrier',cell:u.idx,footprint:[u.idx]});
      return bases;
    }

    airCommand(p,m) {
      if(!p.alive||this.phase!=='PLAYING')return;
      const fail=text=>this.reject(p.id,'flight',text);
      const bases=this.airfields(p);
      if(m.t==='upgrade_runway') {
        const b=bases.find(v=>v.id===m.id&&v.type==='runway');
        if(!b||b.level>=3||p.points<10)return fail('Pist için 10 puan gerekir. En fazla üç yükseltme yapılır.');
        b.level=(b.level||0)+1;p.points-=10;return this.emitYou(p.id);
      }
      const a=p.aircraft.find(v=>v.id===m.id),idx=m.idx;
      if(!a||!Number.isInteger(idx)||idx<0||idx>=N||!['strike','observe','transfer','patrol'].includes(m.mode))return;
      const b=bases.find(v=>v.id===a.base);
      if(!b||a.state!=='parked'||a.ready>this.nowMs)return fail('Uçak henüz hazır değil.');
      const dest=bases.find(v=>v.footprint.includes(idx)&&v.id!==b.id);
      const transfer=m.mode==='transfer';
      if(transfer&&!dest)return fail('Kendi pistini, uçak gemini veya uçak fabrikanı seç.');
      if(transfer&&basedAt(p,dest.id)>=3)return fail('Hedef pist dolu.');
      if(m.mode==='observe'&&a.kind!=='recon')return fail('Gözetleme için keşif uçağı gerekli.');
      if(m.mode==='patrol'&&a.kind!=='fighter')return fail('Hava devriyesi için avcı gerekli.');
      if(m.mode==='strike'&&!this.hasActiveWar(p.id))return fail('Saldırı için aktif savaş gerekli.');
      const target=transfer?stripCenter(dest):idx;
      if(distance(stripCenter(b),target)>flightRange(a,b))return fail('Hedef menzil dışında.');
      Object.assign(a,{target,mode:m.mode,state:'out',dest:transfer?dest.id:null,passes:0,shot:null,engaged:false});
      this.emitYou(p.id);
    }

    airStrike(p,a) {
      const spec=PRODUCTS[a.kind],list=[];
      for(const q of this.aliveList())if(this.hostile(p.id,q.id)) {
        for(const b of this.targets(q))if(siteDistance(a.target,b)<=1)
          list.push({q,b,score:a.kind==='bomber'?0:3});
        for(const u of troops(q))if(!hiddenSub(u,this.nowMs)&&distance(a.target,u.idx)<=3)
          list.push({q,u,score:distance(a.target,u.idx)+(isTank(u)&&a.kind==='bomber'||isShip(u)&&a.kind==='fighter'?0:2)});
      }
      const hit=list.sort((x,y)=>x.score-y.score)[0];
      a.shot={idx:hit?.u?.idx??a.target,at:this.nowMs};
      if(!hit)return;
      const {b,u,q}=hit;
      if(b)this.damageSite(b,spec.site,p);
      else {
        const damage=(u.wear||0)+(isShip(u)?spec.sea:foot(u)?Math.min(spec.ground,Math.ceil(u.count*.18)):spec.ground);
        u.count=Math.max(0,u.count-Math.floor(damage/armorOf(u)));
        u.wear=damage%armorOf(u);
        if(!u.count) {
          this.cancelOccupation(q,u);
          const left=troops(q).filter(v=>v!==u);
          q.unit=left.shift()||null;q.extraUnits=left;
        }
        q.infantry=troops(q).reduce((n,v)=>n+(foot(v)?v.count:0),0);
      }
      this.emitYou(q.id);
    }

    airTick(ms) {
      const flying=[];
      for(const p of this.players.values()) {
        if(!p.aircraft.length)continue;
        if(!p.alive){p.aircraft=[];continue;}
        const bases=this.airfields(p);
        for(const a of p.aircraft) {
          const spec=PRODUCTS[a.kind];
          let base=bases.find(b=>b.id===a.base);
          if(!base) {
            base=bases.filter(v=>basedAt(p,v.id)<3||v.id===a.dest).sort((b,c)=>distance(a.idx,stripCenter(b))-distance(a.idx,stripCenter(c)))[0];
            if(!base||a.state==='parked'){a.hp=0;continue;}
            a.base=base.id;a.dest=null;a.state='return';
          }
          if(a.state==='parked') {
            a.idx=stripCenter(base);a.x=a.idx%COLS;a.y=Math.floor(a.idx/COLS);continue;
          }
          if(a.mode==='transfer'&&a.state==='out') {
            const dest=bases.find(b=>b.id===a.dest);
            if(!dest||distance(stripCenter(base),stripCenter(dest))>flightRange(a,base)) {
              a.dest=null;a.state='return';
            } else a.target=stripCenter(dest);
          }
          flying.push({p,a});
          if(a.state==='duel')continue;
          if(a.state==='orbit') {
            const age=this.nowMs-a.since,angle=age*Math.PI/2000;
            const heading=Math.atan2(Math.floor(a.target/COLS)-Math.floor(stripCenter(base)/COLS),a.target%COLS-stripCenter(base)%COLS);
            a.x=a.target%COLS+2*(Math.cos(angle+heading)-Math.cos(heading));
            a.y=Math.floor(a.target/COLS)+2*(Math.sin(angle+heading)-Math.sin(heading));
            a.angle=angle+heading+Math.PI/2;
            if(a.mode==='observe'||a.mode==='patrol') {
              if(age>=30000)a.state='return';
            } else if(age>=a.passes*4000) {
              this.airStrike(p,a);
              if(++a.passes>=3)a.state='return';
            }
          } else {
            const target=a.state==='return'?stripCenter(base):a.target;
            const dx=target%COLS-a.x,dy=Math.floor(target/COLS)-a.y,d=Math.hypot(dx,dy);
            a.angle=Math.atan2(dy,dx);
            const f=Math.min(1,ms*spec.speed/1000/(d||.001));
            a.x+=dx*f;a.y+=dy*f;
            if(f===1) {
              if(a.state==='return'||a.mode==='transfer') {
                if(a.state!=='return'&&!bases.some(b=>b.id===a.dest))a.state='return';
                else {
                  if(a.state!=='return')a.base=a.dest;
                  a.dest=null;a.state='parked';a.ready=this.nowMs+spec.fuel*1000;a.angle=-Math.PI/2;
                }
              } else {
                if(a.mode==='strike'){this.airStrike(p,a);a.passes=1;}
                a.state=a.mode==='observe'||a.kind==='fighter'?'orbit':'return';
                a.since=this.nowMs;
              }
            }
          }
          a.x=Math.max(0,Math.min(COLS-1,a.x));a.y=Math.max(0,Math.min(ROWS-1,a.y));
          a.idx=Math.round(a.x)+COLS*Math.round(a.y);
        }
      }
      // Resolve one opposing pair at a time. A fighter can intercept a raid.
      for(let i=0;i<flying.length;i++) {
        const {p,a}=flying[i];
        if(a.state==='duel') {
          const opponent=flying.find(v=>v.a.id===a.rival&&v.a.state==='duel');
          if(!opponent||!this.hostile(p.id,opponent.p.id)){a.state='return';continue;}
          const b=opponent.a;
          if(a.id>b.id)continue;
          const age=this.nowMs-a.since,theta=age*Math.PI/1500;
          for(const [u,angle] of [[a,theta],[b,theta+Math.PI]]) {
            u.x=a.cx+2*Math.cos(angle);u.y=a.cy+2*Math.sin(angle);
            u.idx=Math.round(u.y)*COLS+Math.round(u.x);u.angle=angle+Math.PI/2;
          }
          if(age>=9000) {
            const power=u=>u.hp*PRODUCTS[u.kind].air*(.75+this.rng()*.5);
            const [win,lose]=power(a)>power(b)?[a,b]:[b,a];
            lose.hp=0;win.hp=Math.max(1,win.hp-PRODUCTS[lose.kind].air);
            win.state='return';lose.state='lost';
          }
          continue;
        }
        if(a.engaged||!['out','orbit','return'].includes(a.state))continue;
        for(const {p:q,a:b} of flying.slice(i+1)) {
          if(b.engaged||!['out','orbit','return'].includes(b.state)||!this.hostile(p.id,q.id)||
            (a.kind!=='fighter'&&b.kind!=='fighter')||distance(a.idx,b.idx)>6)continue;
          const cx=Math.max(2,Math.min(COLS-3,(a.x+b.x)/2)),cy=Math.max(2,Math.min(ROWS-3,(a.y+b.y)/2));
          for(const u of [a,b])Object.assign(u,{state:'duel',engaged:true,dest:null,since:this.nowMs,cx,cy,rival:u===a?b.id:a.id});
          break;
        }
      }
      for(const p of this.players.values())if(p.aircraft.length) {
        for(const a of p.aircraft)if(!a.hp)this.notice(p.id,PRODUCTS[a.kind].unit+' uçağı kaybedildi.','war');
        p.aircraft=p.aircraft.filter(a=>a.hp>0);
      }
      if(flying.length&&Math.floor(this.nowMs/200)!==Math.floor((this.nowMs-ms)/200))
        for(const p of this.players.values())if(!p.isBot&&p.alive)this.emitYou(p.id);
    }

    airView(p) {
      const out=[],own=troops(p);
      for(const q of this.players.values())for(const a of q.aircraft) {
        if(p!==q&&!this.isAlly(p.id,q.id)&&!this.canSee(p,q,a.idx,own))continue;
        out.push({id:a.id,owner:q.id,kind:a.kind,state:a.state,x:a.x,y:a.y,angle:a.angle,hp:a.hp,
          deck:a.state==='parked'&&troops(q).some(u=>u.id===a.base&&u.type==='carrier')?a.base:undefined,
          ...(a.state==='duel'?{aimX:2*a.cx-a.x,aimY:2*a.cy-a.y}:{}),
          shot:a.shot&&this.nowMs-a.shot.at<900?{idx:a.shot.idx,age:this.nowMs-a.shot.at}:undefined,
          ...(p===q?{base:a.base,range:flightRange(a,q.buildings.find(b=>b.id===a.base)),
            wait:Math.max(0,a.ready-this.nowMs),mode:a.mode}:{})});
      }
      return out;
    }

    canSee(p,q,idx,own,b) {
      if(!p.alive)return false;
      const dist=i=>b?siteDistance(i,b):cheb(i,idx);
      if(p.aircraft.some(a=>a.state!=='parked'&&(b?dist(a.idx):distance(a.idx,idx))<=(a.kind==='recon'?12:5)))return true;
      if(p.buildings.some(t=>t.type==='tower'&&!t.constructing&&t.hp>150&&this.controlsBuilding(p,t)&&
        (b?dist(stripCenter(t)):distance(stripCenter(t),idx))<=15))return true;
      if(!b&&!LAND_MASK[idx]){
        if(own.some(v=>distance(v.idx,idx)<=(!LAND_MASK[v.idx]?24:3)))return true;
        const x=idx%COLS,y=Math.floor(idx/COLS);
        for(let row=Math.max(0,y-5);row<=Math.min(ROWS-1,y+5);row++)
          for(let col=Math.max(0,x-5);col<=Math.min(COLS-1,x+5);col++){
            const i=row*COLS+col;
            if(this.grid[i]===p.id&&LAND_MASK[i]&&(row-y)**2+(col-x)**2<=25)return true;
          }
        return false;
      }
      const war=this.hostile(p.id,q.id);
      // Ships and embarked armies can scout the shore without declaring war.
      if(b&&own.some(v=>!LAND_MASK[v.idx]&&dist(v.idx)<=12))return true;
      if(own.some(v=>dist(v.idx)<=(LAND_MASK[v.idx]?(war?12:3):war&&isShip(v)?specOf(v).range:3)))return true;
      const x=idx%COLS,y=Math.floor(idx/COLS),edge=b&&b.type!=='capital'?3:0,r=war?9:3;
      for(let row=Math.max(0,y-r);row<=Math.min(ROWS-1,y+edge+r);row++)
        for(let col=Math.max(0,x-r);col<=Math.min(COLS-1,x+(b?.type==='hangar'?11:edge)+r);col++)
          if(this.grid[row*COLS+col]===p.id&&LAND_MASK[row*COLS+col])return true;
      return false;
    }

    nearbyEnemies(p) {
      const own=[p.unit,...p.extraUnits].filter(Boolean), visible=[];
      if (!p.alive) return visible;
      for (const q of this.players.values()) {
        if (!q.alive || p===q || this.isAlly(p.id,q.id)) continue;
        for (const u of [q.unit,...q.extraUnits]) {
          if (u && !hiddenSub(u,this.nowMs) && this.canSee(p,q,u.idx,own))
            visible.push(this.armyView(u,q.id));
        }
      }
      return visible;
    }

    alliedSupport(p) {
      const support=[];
      if (!p.alive) return support;
      for (const q of this.players.values()) {
        if (!q.alive || !this.isAlly(p.id,q.id)) continue;
        for (const u of [q.unit,...q.extraUnits]) {
          if(u) support.push(this.armyView(u,q.id));
        }
      }
      return support;
    }

    moveGroup(pid,target,ids) {
      const p=this.players.get(pid);
      if (!p?.alive || this.phase!=='PLAYING' || !Array.isArray(ids) || !ids.length ||
          ids.length>p.extraUnits.length+1 || !Number.isInteger(target) || target<0 || target>=N ||
          !this.canEnter(pid,target))
        return this.reject(pid,'unit_destination','Geçersiz grup veya hedef. Düşman toprağı için aktif savaş gerekli.');
      const wanted=new Set(ids);
      const group=[p.unit,...p.extraUnits].filter(u=>u && wanted.has(u.id) && !u.fighting && u.count>0);
      if (!group.length) return this.reject(pid,'battle','Hareket edebilen ordu yok.');
      for (const u of group) this.orderMove(p,u,target);
      this.emitYou(pid);
    }

    orderMove(p,u,target) {
      this.cancelOccupation(p,u);
      u.attack=null;u.aim=null;
      if(target!==null) {
        for(const q of this.players.values()) if(this.hostile(p.id,q.id)) {
          const b=this.targets(q).find(v=>v.footprint.includes(target));
          if(b && (b.type==='capital'||this.canSee(p,q,b.cell,troops(p),b))) {
            u.attack=b;
            if(!isShip(u)) target=b.footprint.filter(i=>LAND_MASK[i]).sort((a,c)=>cheb(u.idx,a)-cheb(u.idx,c))[0];
            break;
          }
        }
        if(isGun(u) && (u.attack||
          this.aliveList().some(q=>this.hostile(p.id,q.id)&&troops(q).some(v=>v.idx===target&&LAND_MASK[target])))) {
          u.aim=target;
          if((u.attack?u.attack.footprint:[target]).some(i=>distance(u.idx,i)<=PRODUCTS.artillery.range)) target=null;
        }
        if(isShip(u) && target!==null && (LAND_MASK[target]||u.attack)) {
          const range=specOf(u).range;
          u.aim=target;
          let best=null,dist=Infinity;
          const cells=u.attack?u.attack.footprint:[target];
          for(const cell of cells) for(let y=-range;y<=range;y++) for(let x=-range;x<=range;x++) {
            const i=cell+y*COLS+x;
            if(i<0||i>=N||LAND_MASK[i]||distance(i,cell)>range) continue;
            const d=cheb(u.idx,i);
            if(d<dist) {best=i;dist=d;}
          }
          target=best;
          if(best===null && !p.isBot) this.notice(p.id,range?`Kıyı menzili ${range} piksel.`:'Denizaltı sadece deniz hedeflerine ateş eder.','warn');
        }
      }
      u.route=null;u.area=null;u.pathIndex=0;u.skipped=null;u.retryAt=0;
      u.mergeInto=null;
      u.crossing=null;
      u.target=target;
      u.stepMs=0;
    }

    moveInfantry(pid, target, unitId) {
      const p = this.players.get(pid);
      const u = p && [p.unit, ...p.extraUnits].find(v => v && (unitId === undefined || v.id === unitId));
      if (this.phase !== 'PLAYING' || !p || !p.alive || !u || u.count <= 0)
        return this.reject(pid, 'unit_unavailable', 'Piyade kullanılamıyor.');
      if (u.fighting) return this.reject(pid,'battle','Çatışma bitene kadar ordu ayrılamaz.');
      if (!Number.isInteger(target) || target < 0 || target >= N || !this.canEnter(pid,target))
        return this.reject(pid,'unit_destination','Başka ülkeye girmek için aktif savaş gerekli.');
      this.orderMove(p,u,target);
      this.emitYou(pid);
    }

    placeInfantry(pid, idx) {
      const p = this.players.get(pid);
      if (!p || !p.alive || (this.phase !== 'SETUP' && this.phase !== 'PLAYING'))
        return this.reject(pid, 'unit_unavailable', 'Piyade yerleştirilemiyor.');
      if (p.unit) return this.reject(pid, 'unit_placed', 'Piyade zaten yerleştirildi; hareket ettirmek için seç.');
      if (p.infantry <= 0 || !Number.isInteger(idx) || idx < 0 || idx >= N || !LAND_MASK[idx] || this.grid[idx] !== pid)
        return this.reject(pid, 'unit_destination', 'Piyadeyi kendi kara toprağına yerleştir.');
      p.unit = {id:'a'+this.nextUnitId++, count:p.infantry, idx, target:null, stepMs:0, capture:null};
      this.emitYou(pid);
    }

    createArmy(pid, idx, amount, type) {
      if (type!==undefined && type!=='light') return this.reject(pid,'bad_kind','Geçersiz birlik.');
      const p = this.players.get(pid);
      if (!p || !p.alive || this.phase !== 'PLAYING') return this.reject(pid,'phase','Ordu oyun s?ras?nda olu?turulur.');
      if (!Number.isInteger(idx) || idx < 0 || idx >= N || !LAND_MASK[idx] || this.grid[idx] !== pid)
        return this.reject(pid,'bad_cell','Orduyu kendi topra??na yerle?tir.');
      const want = amount === 'max' ? p.points : (Number.isInteger(amount) && amount > 0 ? amount : 1);
      const spend = Math.min(p.points, want);
      if (spend < 1) return this.reject(pid,'no_points','Üretim için 1 puan gerekli.');
      if ([p.unit,...p.extraUnits].some(u => u && u.idx === idx)) {
        let free = -1;
        anyNeighbor(idx, i => {
          if (LAND_MASK[i] && this.grid[i] === pid && ![p.unit,...p.extraUnits].some(u => u && u.idx === i)) {free=i; return true;}
          return false;
        });
        if (free < 0) return this.reject(pid,'unit_occupied','Yak?n?nda bo? dost toprak yok.');
        idx = free;
      }
      p.points -= spend;
      const count = spend * (type?5:100);
      if(!type) p.infantry += count;
      const u = {id:'a'+this.nextUnitId++,type,count,idx,target:null,stepMs:0,capture:null};
      if (!p.unit) p.unit=u; else p.extraUnits.push(u);
      this.emitYou(pid);
    }
    splitArmy(pid, id) {
      const p=this.players.get(pid), u=p && [p.unit,...p.extraUnits].find(v=>v && v.id===id);
      const part=specOf(u).batch;
      if (this.phase!=='PLAYING' || !p || !p.alive || !u || u.count<part*2 || u.fighting || u.capture || u.crossing || !LAND_MASK[u.idx])
        return this.reject(pid,'bad_split',`Bölmek için bekleyen en az ${part*2} birlik gerekir.`);
      let destination=-1;
      anyNeighbor(u.idx, i => {
        if (LAND_MASK[i] && this.grid[i]===pid && ![p.unit,...p.extraUnits].some(v=>v && v.idx===i)) {destination=i;return true;}
        return false;
      });
      if (destination<0) return this.reject(pid,'bad_split','Yanında boş dost toprak yok.');
      u.count-=part;
      p.extraUnits.push({id:'a'+this.nextUnitId++,type:u.type,count:part,idx:destination,target:null,stepMs:0,capture:null});
      this.emitYou(pid);
    }

    mergeArmy(pid, id, ids) {
      const p=this.players.get(pid), units=p && [p.unit,...p.extraUnits].filter(Boolean);
      const u=units && units.find(v=>v.id===id);
      if (this.phase!=='PLAYING' || !p || !p.alive || !u || u.fighting || isShip(u))
        return this.reject(pid,'bad_merge','Bu ordu şu anda birleştirilemez.');
      if (ids!==undefined) {
        if (!Array.isArray(ids) || ids.length<2 || ids.length>units.length || !ids.includes(id))
          return this.reject(pid,'bad_merge','En az iki ordu seç.');
        const wanted=new Set(ids);
        const group=units.filter(v=>wanted.has(v.id) && !v.fighting);
        if(group.some(v=>v.type!==u.type)) return this.reject(pid,'bad_merge','Tank ve piyadeleri ayrı ayrı birleştir.');
        if (group.length!==ids.length || !this.canEnter(pid,u.idx))
          return this.reject(pid,'bad_merge','Seçimi yenile. Çatışmadaki ordular ayrılamaz.');
        for (const v of group) {
          this.orderMove(p,v,v===u?null:u.idx);
          if (v!==u) v.mergeInto=id;
        }
        this.mergeArrivals(p);
        this.notice(pid,'Seçilen ordular buluşunca birleşecek.','ok');
        return this.emitYou(pid);
      }
      if (u.capture || u.crossing) return this.reject(pid,'bad_merge','Önce hareketin tamamlanmasını bekle.');
      const other=units.find(v=>v.id!==id && v.type===u.type && !v.fighting && !v.capture && !v.crossing &&
        LAND_MASK[v.idx]===LAND_MASK[u.idx] && cheb(v.idx,u.idx)<=3);
      if (!other) return this.reject(pid,'bad_merge','Yakında birleştirilecek ordu yok.');
      this.combine(u,other);
      if (other===p.unit) {p.unit=u; p.extraUnits=p.extraUnits.filter(v=>v!==u && v!==other);}
      else p.extraUnits=p.extraUnits.filter(v=>v!==other);
      this.emitYou(pid);
    }

    combine(u,other) {
      u.count+=other.count;
      if(u.type) {
        const wear=(u.wear||0)+(other.wear||0);
        u.count-=Math.floor(wear/armorOf(u));
        u.wear=wear%armorOf(u);
      }
    }

    mergeArrivals(p) {
      const units=[p.unit,...p.extraUnits].filter(Boolean);
      if (!units.some(u=>u.mergeInto)) return;
      const anchors=new Map(units.map(u=>[u.id,u]));
      for (const u of units) {
        if (!u.mergeInto) continue;
        const anchor=anchors.get(u.mergeInto);
        if (!anchor || anchor.mergeInto || anchor.target!==null || anchor.crossing) {
          u.mergeInto=null;
          continue;
        }
        if (u.fighting || anchor.fighting || u.crossing || u.capture) continue;
        if (LAND_MASK[u.idx]!==LAND_MASK[anchor.idx] || cheb(u.idx,anchor.idx)>1) {
          if (u.target===null) u.mergeInto=null;
          continue;
        }
        this.combine(anchor,u);
        anchors.delete(u.id);
      }
      const live=[...anchors.values()];
      p.unit=live.shift()||null; p.extraUnits=live;
    }

    placeTank(pid, type, idx) {
      const p = this.players.get(pid);
      if (!p || !p.alive || (this.phase !== 'SETUP' && this.phase !== 'PLAYING'))
        return this.reject(pid, 'unit_unavailable', 'Tank yerleştirilemiyor.');
      if (!['light','medium','heavy'].includes(type)) return this.reject(pid, 'bad_kind', 'Geçersiz tank türü.');
      if (!Number.isInteger(idx) || idx < 0 || idx >= N || !LAND_MASK[idx] || this.grid[idx] !== pid)
        return this.reject(pid, 'unit_destination', 'Tankı kendi kara toprağına yerleştir.');
      const deployed = p.tankUnits.filter(u => u.type === type).length;
      if (deployed >= p.tanks[type]) return this.reject(pid, 'no_tank', 'Yerleştirilecek tankın kalmadı.');
      if (p.tankUnits.some(u => u.idx === idx)) return this.reject(pid, 'unit_occupied', 'Bu noktada zaten tank var.');
      const hp = {light:this.cfg.TANK_LIGHT_HP,medium:this.cfg.TANK_MEDIUM_HP,heavy:this.cfg.TANK_HEAVY_HP}[type];
      p.tankUnits.push({id:'t'+this.nextUnitId++, type, idx, hp, target:null, stepMs:0, capture:null});
      this.emitYou(pid);
    }

    moveTank(pid, id, target) {
      const p = this.players.get(pid);
      const u = p && p.tankUnits.find(t => t.id === id);
      if (this.phase !== 'PLAYING' || !p || !p.alive || !u)
        return this.reject(pid, 'unit_unavailable', 'Tank kullanılamıyor.');
      if (!Number.isInteger(target) || target < 0 || target >= N || !LAND_MASK[target] ||
          (this.grid[target] !== -1 && this.grid[target] !== pid))
        return this.reject(pid, 'unit_destination', 'Hedef sahipsiz veya dost kara olmalı.');
      if (u.capture) {
        for (const i of u.capture.cells) if (this.pending.get(i) === pid) this.pending.delete(i);
        u.capture = null;
      }
      u.target = target;
      u.stepMs = 0;
      this.emitYou(pid);
    }

    occupy(pid,id,a,b,path) {
      if(path!==undefined) {
        if(!Array.isArray(path)||path.length<3||path.length>512||!path.every(i=>Number.isInteger(i)&&i>=0&&i<N))
          return this.reject(pid,'bad_area','Kapalı bir alan çiz.');
        a=path[0];b=path.at(-1);
      }
      const p=this.players.get(pid);
      const u=p && [p.unit,...p.extraUnits].find(v=>v?.id===id);
      if(this.phase!=='PLAYING'||!p?.alive||!u||u.fighting||isShip(u)||
         ![a,b].every(i=>Number.isInteger(i)&&i>=0&&i<N))
        return this.reject(pid,'bad_area','Geçerli bir birlik ve alan seç.');
      this.orderMove(p,u,null);
      u.area=path?polygonArea(path):{x0:Math.min(a%COLS,b%COLS),x1:Math.max(a%COLS,b%COLS),
        y0:Math.floor(Math.min(a,b)/COLS),y1:Math.floor(Math.max(a,b)/COLS)};
      this.nextAreaCell(p,u);
      this.emitYou(pid);
    }

    nextAreaCell(p,u) {
      const r=u.area;
      let best=-1,score=Infinity,waiting=false;
      if(r.path) {
        while(u.pathIndex<r.path.length) {
          const i=r.path[u.pathIndex];
          if(LAND_MASK[i]&&this.canEnter(p.id,i)&&!u.skipped?.has(i)&&i!==u.idx) {
            u.target=i;u.route=null;u.stepMs=0;return;
          }
          u.pathIndex++;
        }
      }
      for(let y=r.y0;y<=r.y1;y++) for(let x=r.x0;x<=r.x1;x++) {
        const i=y*COLS+x;
        if((r.cells&&!r.cells.has(i))||!LAND_MASK[i] || this.grid[i]===p.id ||this.partners(p.id,this.grid[i])||this.enemyHall(p.id,i)||!this.canEnter(p.id,i)) continue;
        if(this.pending.has(i)) {waiting=true;continue;}
        if(u.skipped?.has(i)) continue;
        const d=cheb(i,u.idx);
        if(d>=score) continue;
        const cost=d+(adjacentOwned(this.grid,i,p.id)?0:5);
        if(cost<score) {best=i;score=cost;}
      }
      if(best<0) {
        if(waiting) {u.retryAt=this.nowMs+500;return;}
        this.notice(p.id,u.skipped?.size?'Ulaşılamayan hücreler kaldı.':'Seçili alanda alınabilecek toprak kalmadı.','ok');
        u.area=null;u.skipped=null;return;
      }
      u.target=best;u.route=null;u.stepMs=0;
    }

    crossingView(u) {
      const t=u.crossing;
      return t ? {kind:t.kind,next:t.next,remainingMs:Math.max(0,t.readyAt-this.nowMs),
        duration:this.cfg.CROSSING_MS,underFire:!!t.underFire} : undefined;
    }

    // Flood from the destination, so every acquired cell connects to the beachhead.
    captureCells(pid,next,area) {
      const cells=[], seen=new Set(), todo=[next];
      const cx=next%COLS, cy=Math.floor(next/COLS);
      while (todo.length) {
        const i=todo.shift(), ix=i%COLS, iy=Math.floor(i/COLS);
        if(this.partners(pid,this.grid[i])||this.enemyHall(pid,i))continue;
        if(area && (ix<area.x0 || ix>area.x1 || iy<area.y0 || iy>area.y1 || (area.cells&&!area.cells.has(i)))) continue;
        if (seen.has(i) || Math.abs(ix-cx)>2 || Math.abs(iy-cy)>2 ||
            !LAND_MASK[i] || this.grid[i]===pid || !this.canEnter(pid,i) || this.pending.has(i)) continue;
        seen.add(i); cells.push(i);
        if (ix>0) todo.push(i-1);
        if (ix<COLS-1) todo.push(i+1);
        if (iy>0) todo.push(i-COLS);
        if (iy<ROWS-1) todo.push(i+COLS);
      }
      return cells;
    }

    _infantryTick(ms) {
      if (this.phase !== 'PLAYING') return;
      this.botSearchBudget=12000;
      this.navalTick(ms);
      this.combatTick(ms);
      for (const p of this.players.values()) {
        if (!p.alive) continue;
        const units = [p.unit,...p.extraUnits].filter(Boolean);
        for (const u of units) {
        if (u.fighting) continue;
        if(this.siegeTick(p,u,ms)) continue;
        if(u.area && !u.capture && !u.crossing && this.nowMs>=(u.retryAt||0) &&
            (u.target===null || (!u.area.path&&this.grid[u.target]===p.id) || !this.canEnter(p.id,u.target))) {
          u.target=null;this.nextAreaCell(p,u);
        }
        if ((u.target!==null && !this.canEnter(p.id,u.target)) ||
            (u.crossing && !this.canEnter(p.id,u.crossing.next))) {
          this.orderMove(p,u,null);
          continue;
        }
        if (u.crossing) {
          const {readyAt,next,kind}=u.crossing;
          if (this.nowMs<readyAt) continue;
          if(this.enemyHall(p.id,next)){u.crossing=null;u.target=null;continue;}
          if (kind==='land' && this.grid[next]!==p.id&&!this.partners(p.id,this.grid[next])) {
            if (this.pending.has(next)) continue;
            u.capture={cells:this.captureCells(p.id,next,this.areaAt(u,next)),beach:next,readyAt:this.nowMs};
          }
          u.crossing=null;
          u.stepMs=0;
          if (!u.capture) {
            u.idx=next;
            if (u.idx===u.target) u.target=null;
            this.emitYou(p.id);
            continue;
          }
        }
        if (u.capture) {
          if (this.nowMs < u.capture.readyAt) continue;
          const beach=u.capture.beach;
          const changes = [];
          for (const i of u.capture.cells) {
            if (this.pending.get(i) === p.id) this.pending.delete(i);
            const owner=this.grid[i];
            if (owner !== p.id && LAND_MASK[i] && this.canEnter(p.id,i) && (i===beach || adjacentOwned(this.grid, i, p.id))) {
              if(this.enemyHall(p.id,i)||this.partners(p.id,owner))continue;
              if (owner>0) {
                const defender=this.players.get(owner);
                defender.px--;
              if (defender.px<=0) this.eliminate(defender,p,changes);
              }
              this.grid[i] = p.id; p.px++; changes.push([i, p.id]);
            }
          }
          u.capture = null;
          if (beach!==undefined && this.grid[beach]===p.id) {
            u.idx=beach;
            if (u.target===beach) u.target=null;
          }
          if (changes.length) this.enclose(p, changes);
          if(changes.length && u.arc) this.dropGuard(p,u,changes[0][0]);
          if (changes.length) this.emit({t:'cells', c:changes});
          this.emitYou(p.id);
          if (changes.length) this.checkEnd();
          if (this.phase!=='PLAYING') return;
          if (beach!==undefined) continue;
        }
        if (u.target === null) continue;
        const speed=u.seaTarget&&!isShip(u)?this.cfg.TRANSPORT_FIRE_SPEED:
          u.shelledUntil>this.nowMs&&LAND_MASK[u.idx]?this.cfg.SHELLED_SPEED:1;
        u.stepMs+=ms*speed*(p.needCapital ? 0.75 : 1);
        let steps = 0;
        const stepDuration = specOf(u).step||this.cfg.INFANTRY_STEP_MS;
        while (u.stepMs >= stepDuration && steps++ < 100 && u.target !== null) {
          const x = u.idx % COLS, y = Math.floor(u.idx / COLS);
          if(u.idx===u.target) {u.target=null;u.route=null;break;}
          if(!u.route?.length || !this.canEnter(p.id,u.route.at(-1))) {
            if(p.isBot && this.botSearchBudget<5000) {u.stepMs=0;break;}
            u.route=travelPath(this,p,u,u.target);
            if(!foot(u) && u.route.length) u.target=u.route[0];
          }
          const next=u.route.at(-1);
          if(next===undefined || (isShip(u)?LAND_MASK[next]:(isTank(u)||isGun(u)) && !LAND_MASK[next])) {
            if(u.area) (u.skipped??=new Set()).add(u.target);
            else if(!p.isBot) this.notice(p.id,isGun(u)?'Savaş topu kıyıda durdu.':isTank(u)?'Tank kıyıda durdu.':'Ulaşılabilir bir yol yok.','warn');
            u.target=null;u.stepMs=0;break;
          }
          const diagonal = Math.abs((next % COLS) - x) === 1 && Math.abs(Math.floor(next / COLS) - y) === 1;
          const cost = stepDuration * (diagonal ? Math.SQRT2 : 1);
          if (u.stepMs < cost) break;
          u.stepMs -= cost;
          if (LAND_MASK[next]!==LAND_MASK[u.idx]) {
            u.route.pop();
            u.crossing={kind:LAND_MASK[next]?'land':'board',next,readyAt:this.nowMs+this.cfg.CROSSING_MS};
            u.stepMs=0;
            this.emitYou(p.id);
            break;
          }
          if(this.enemyHall(p.id,next)){
            if(u.area)(u.skipped??=new Set()).add(u.target);
            u.target=null;u.route=null;break;
          }
          if (LAND_MASK[next] && this.grid[next] !== p.id&&!this.partners(p.id,this.grid[next])) {
            if (this.pending.has(next)) { u.stepMs=0; break; }
            const cells=this.captureCells(p.id,next,this.areaAt(u,next)).filter(i=>!u.attack?.footprint.includes(i));
            if (!cells.length || !adjacentOwned(this.grid, next, p.id)) {
              if(u.area)(u.skipped??=new Set()).add(u.target);
              u.target=null;
              this.notice(p.id, 'Yeni toprak mevcut karana bağlı olmalı.', 'warn');
              break;
            }
            for (const i of cells) this.pending.set(i,p.id);
            const captureMs = isTank(u) ? this.cfg['TANK_'+u.type.toUpperCase()+'_CAPTURE_MS'] : this.cfg.INFANTRY_CAPTURE_MS;
            u.capture = {cells, readyAt:this.nowMs + (u.area?Math.min(1100,captureMs):captureMs)};
            u.stepMs = 0;
            this.emitYou(p.id);
            break;
          }
          u.route.pop();u.idx = next;
          if(u.attack && !isShip(u) && siteDistance(next,u.attack)<=1) break;
        }
        }
        this.mergeArrivals(p);
      }
    }

    areaAt(u,i) {
      const r=u.area,x=i%COLS,y=Math.floor(i/COLS);
      if(r?.cells&&!r.cells.has(i))return {x0:x,x1:x,y0:y,y1:y};
      return r && x>=r.x0 && x<=r.x1 && y>=r.y0 && y<=r.y1 && (!r.cells||r.cells.has(i)) ? r : null;
    }

    tick() {
      this.tickCount++;
      if (this.phase === 'LOBBY') this.tickLobby();
      else if (this.phase === 'SETUP') this.tickSetup();
      else if (this.phase === 'PLAYING') this.tickPlaying();
      else if (this.phase === 'ENDED') { if (this.overTimer > 0) this.overTimer--; }
      if (this.tickCount % 10 === 0) {
        for (const p of this.players.values()) { if (p.rej10 > this.cfg.REJECT_FLOOD) this.suspects.add(p.id); p.rej10 = 0; }
      }
      if (this.phase === 'PLAYING') for (const p of this.players.values()) this.emitYou(p.id);
      this.emitTick();
    }

    tickLobby() {
      if (this.players.size > 0) this.lobbyElapsed++;
      if (this.players.size >= this.cfg.MIN_PLAYERS) {
        if (this.countdown === null) this.countdown = this.cfg.LOBBY_COUNTDOWN;
        else this.countdown--;
        if (this.countdown <= 0) this.startSetup();
      } else {
        this.countdown = null;
        if (this.lobbyElapsed >= this.cfg.LOBBY_WAIT_SECONDS && this.humanCount() > 0) {
          const target=this.cfg.BOT_FILL_TO;
          const multiplier=target===CONFIG.BOT_FILL_TO?this.cfg.BOT_SLOT_MULTIPLIER:1;
          this.fillBots(target-(multiplier-1)*this.humanCount());
          this.startSetup();
        }
      }
    }

    startSetup() {
      this.startCountries=this.players.size;
      this.autoAssignColors();
      this.phase = 'SETUP';
      this.countdown = null;
      this.timer = this.cfg.SETUP_SECONDS;
      this.grid = freshGrid();
      this.matchId = 'm' + this.nextId + '-' + Math.floor(this.rng() * 0xffffffff).toString(36);
      for (const p of this.players.values()) {
        p.pool = this.cfg.START_POOL; p.px = 0; p.capital = -1; p.needCapital = false; p.capDue = 0;
        p.points = 0; p.dice = [0, 0]; p.queue = []; p.queued = new Set();
        p.infantryRound=null;
        p.alive = true; p.siege = false; p.lost = {}; p.botDue = p.isBot ? (2 + Math.floor(this.rng() * 4)) : 0;
        // economy reset
        p.money = this.cfg.START_MONEY;
        p.infantry = this.cfg.START_INFANTRY;
        p.tanks = {light:this.cfg.START_LIGHT_TANKS, medium:0, heavy:0};
        p.ships = {medium:0, heavy:0, sub:0};
        p.planes = {fighter:0, bomber:0, recon:0};
        p.buildings = []; p.prodQueue = []; p.unit = null; p.tankUnits = []; p.extraUnits = [];
        p.deployment=null;p.nextCampaign=0;p.aircraft=[];
        p.hall=null;p.moraleUntil=0;p.team=null;p.union=null;p.joinAfter=0;p.foundAfter=0;
        p.nextIncomeMs = this.nowMs + this.cfg.INCOME_INTERVAL_MS;
        p.grossIncome = 0; p.factoryIncome = 0; p.upkeep = 0; p.netIncome = 0;
      }
      this.wars.clear(); this.allies.clear(); this.locks.clear(); this.proposals.clear();
      this.unions.clear();
      this.pending.clear(); this.seaExpiries.clear(); this.navalUnlockAt = Infinity;
      this.out = [];
      if(pixelMap.starts) {
        const starts=pixelMap.starts.slice();
        if(this.cfg.MAP==='islands')for(let j=starts.length-1;j>0;j--){
          const k=Math.floor(this.rng()*(j+1));[starts[j],starts[k]]=[starts[k],starts[j]];
        }
        let k=0;
        for(const p of this.players.values()){
          if(this.cfg.MAP==='teams')p.team=k%2+1;
          this.chooseCapital(p.id,starts[k++]);
        }
        this.news(this.cfg.MAP==='teams'?'Düello · 15 tur hazırlık, 16. turda savaş. Barış yok. 100. tur sonunda en çok toprak kazanır.':'Her ülke ayrı bir adada başladı.','start');
      } else this.news('Oyun başladı! Başkentini seç. 30sn sonra ilk gelir gelecek.', 'start');
      // schedule bots
      for (const p of this.players.values()) { if (p.isBot) p.botDue = 1; }
      this.emitSnapshots();
    }

    tickSetup() {
      this.timer--;
      for (const p of this.players.values()) {
        if (p.isBot && p.alive && p.botDue > 0 && --p.botDue === 0) this.botSetup(p);
      }
      if (this.timer <= 0) { this.finishSetup(); this.startRound(1); }
    }

    // süre bitince eksikleri otomatik tamamla
    finishSetup() {
      for (const p of this.players.values()) {
        if (!p.alive) continue;
        if (p.capital < 0) {
          // sahip olunan kara pikseli varsa onlardan rastgele; yoksa rastgele boş kara
          const owned = []; for (let i = 0; i < N; i++) if (this.grid[i] === p.id && LAND_MASK[i]) owned.push(i);
          if (owned.length) { p.capital = owned[Math.floor(this.rng() * owned.length)]; }
          else { const idx = this.pickRandomFreeLand(); if (idx >= 0) this.applySetupCell(p, idx); }
          this.notice(p.id, 'Başkent seçmediğin için rastgele atandı.', 'warn');
        }
        if (p.pool > 0) {
          const cells = this.growShape(p, p.pool, false);
          for (const idx of cells) if (p.pool > 0) this.applySetupCell(p, idx);
        }
      }
    }

    pickRandomFreeLand() {
      const free = [];
      for (let i = 0; i < N; i++) if (this.grid[i] === -1) free.push(i);
      return free.length ? free[Math.floor(this.rng() * free.length)] : -1;
    }

    applySetupCell(p, idx) {
      this.grid[idx] = p.id;
      if (p.capital < 0) p.capital = idx;
      p.pool--; p.px++;
      this.emit({ t: 'cells', c: [[idx, p.id]] });
    }

    growShape(p, count, fallbackAnywhere) {
      const chosen = [], set = new Set(), cand = new Set();
      const g = this.grid;
      const consider = (i) => { if (LAND_MASK[i] && g[i] === -1 && !set.has(i)) cand.add(i); };
      const neighbors = (i, fn) => {
        const r=(i/COLS)|0,c=i%COLS;
        if (r>0) fn(i-COLS); if (r<ROWS-1) fn(i+COLS);
        if (c>0) fn(i-1); if (c<COLS-1) fn(i+1);
      };
      for (let i = 0; i < N; i++) if (g[i] === p.id) neighbors(i, consider);
      while (chosen.length < count) {
        if (cand.size === 0) {
          if (!fallbackAnywhere) break;
          const free = [];
          for (let i = 0; i < N; i++) if (g[i] === -1 && !set.has(i)) free.push(i);
          if (!free.length) break;
          const s = free[Math.floor(this.rng() * free.length)];
          chosen.push(s); set.add(s); neighbors(s, consider);
          continue;
        }
        const arr = Array.from(cand);
        const idx = arr.reduce((best, candidate) => cheb(candidate,p.capital) < cheb(best,p.capital) ? candidate : best);
        cand.delete(idx); chosen.push(idx); set.add(idx);
        neighbors(idx, consider);
      }
      return chosen;
    }

    /* ---------- tur (30 sn): zar -> genişleme puanı ---------- */
    startRound(n) {
      if(this.cfg.MAP==='teams'){
        if(n>this.cfg.MAX_ROUNDS){
          const [a,b]=this.aliveList();
          this.endGame(null,`${this.cfg.MAX_ROUNDS}. tur bitti. `+(a&&b&&a.px===b.px?'Topraklar eşit: beraberlik.':'En çok toprağı olan ülke kazandı.'));
          return;
        }
      }else if (n>=this.cfg.MAX_ROUNDS) {
        this.round=n;
        this.endGame(null, n+'. tura ulaşıldı. En çok toprağı olan ülke kazandı.');
        return;
      }
      if (n === 1) { for (const p of this.players.values()) { p.nextIncomeMs = this.nowMs + this.cfg.INCOME_INTERVAL_MS; } }
      if (n === 1) for (const p of this.players.values()) {
        if (!p.unit && p.capital >= 0) p.unit = {id:'a'+this.nextUnitId++,count:p.infantry,idx:p.capital,target:null,stepMs:0,capture:null};
      }
      this.phase = 'PLAYING';
      if (n === 1) { this.navalUnlockAt = this.nowMs + this.cfg.NAVAL_UNLOCK_MS; this.seaExpiries.clear(); }   // oyun başladı: 5 sn sonra deniz açılır
      this.round = n;
      this.timer = this.cfg.ROUND_SECONDS;
      if(this.cfg.MAP==='teams'&&n===16) {
        for(const a of this.aliveList())for(const b of this.aliveList())
          if(a.team===1&&b.team===2)this.declareWar(a.id,b.id);
        this.news('DÜELLO · SAVAŞ BAŞLADI! Barış yapılamaz.','war');
      }
      for (const w of this.wars.values()) {
        if (!w.active && w.startRound <= n) {
          w.active = true;
          const a = this.players.get(w.a), b = this.players.get(w.b);
          if (a && b) this.news('⚔ ' + a.name + ' ile ' + b.name + ' arasında SAVAŞ BAŞLADI! Piksel cephesi aktif.', 'war', [w.a, w.b]);
        }
      }
      for (const [id, pr] of Array.from(this.proposals)) if (pr.exp < n) this.proposals.delete(id);
      for (const [k, l] of Array.from(this.locks)) if (l.until <= n) this.locks.delete(k);
      for (let i = 0; i < N; i++) if (!LAND_MASK[i] && this.grid[i] > 0) this.grid[i] = 0; // geçici deniz işgalleri
      for (const p of this.players.values()) {
        if (!p.alive) { p.dice = [0, 0]; continue; }
        // siege upkeep: no balance below 0
        if (p.siege) {
          p.siege = false;
          if (p.points > 0) {
            const cut = Math.min(p.points, this.cfg.SIEGE_LOSS);
            p.points -= cut;
            this.notice(p.id, 'Ba?kent ku?atma alt?nda: -' + cut + ' puan.', 'war');
          }
        }
        const d1 = 1 + Math.floor(this.rng() * 6), d2 = 1 + Math.floor(this.rng() * 6);
        p.dice = [d1, d2];
        const war = this.hasActiveWar(p.id);
        p.warTurns = war ? ((p.warTurns||0) + 1) : 0;
        p.lastLand = Math.max(1, p.lastLand || p.px || 1);
        const lostRatio = Math.max(0, Math.min(1, (p.lastLand - p.px) / p.lastLand));
        const diceGain = d1+d2;
        const landGain = Math.max(0, Math.round(lostRatio * 12)); // toprak kayb?na g?re telafi
        p.factoryIncome=p.buildings.filter(b=>b.type==='factory'&&!b.constructing&&this.controlsBuilding(p,b)).length;
        p.grossIncome=war?0:Math.min(this.cfg.MAX_DICE_POINTS,diceGain+landGain);
        const gain=p.netIncome=p.grossIncome+p.factoryIncome+this.citySupport(p).income;
        p.points = Math.min(this.cfg.MAX_POINTS, p.points + gain);
        p.lastLand = Math.max(p.px, 1);
        // bot asker ?retimi zamanlay?c?s? (saniye)
        if (p.isBot) p.botDue = p.needCapital ? 15 : 5;
        this.maybePromptCapital(p);
      }
      this.emitSnapshots();
      this.emitDiploAll();
    }

    tickPlaying() {
      this.timer--;
      for (const p of this.players.values()) {
        if (!p.alive) continue;
        if(p.isBot && p.needCapital&&!p.moraleUntil) this.safeCapital(p);
        else if (p.capDue > 0 && --p.capDue === 0) this.autoCapital(p);
        if (p.isBot) {
          p.botDue = (p.botDue || 0) - 1;
          if (p.botDue <= 0) {
            this.botAct(p);
            p.botDue = p.needCapital ? 15 : 5;
          } else if (this.hasActiveWar(p.id) || !p.unit || p.unit.target===null) {
            this.botExpand(p);
          }
        }
      }
      if (this.phase !== 'PLAYING') return;
      if (this.timer <= 0) this.nextRound();
    }

    nextRound() {
      this.startRound(this.round + 1);
    }

    checkEnd() {
      if (this.phase !== 'PLAYING') return;
      const alive = this.aliveList();
      if(this.cfg.MAP==='teams'){
        if(alive.length<=1)this.endGame(alive.map(p=>p.id),'Düello sona erdi.');
        return;
      }
      if (alive.length <= 1) {
        this.endGame(alive.map(p => p.id), alive.length ? 'Son ayakta kalan ülke!' : 'Kimse hayatta kalmadı.');
        return;
      }
      if (this.startCountries>this.cfg.END_COUNTRIES && alive.length<=this.cfg.END_COUNTRIES)
        this.endGame(null, alive.length+' ülke kaldı. En çok toprağı olan ülke kazandı.');
    }

    // sıralama: toplam piksel. İlk 5'e Savaş Deneyimi (50/40/30/20/10)
    computeRank() {
      const list = Array.from(this.players.values()).sort((a, b) => (b.px - a.px) || (a.id - b.id));
      return list.map((p, i) => ({ id: p.id, px: p.px, exp: i < this.cfg.EXP_REWARDS.length ? this.cfg.EXP_REWARDS[i] : 0 }));
    }

    endGame(winnerIds, reason) {
      this.rank = this.computeRank();
      if(!winnerIds&&this.cfg.MAP==='teams'){
        const score=t=>this.aliveList().reduce((n,p)=>n+(p.team===t?p.px:0),0);
        const top=Math.max(score(1),score(2));
        winnerIds=[...this.players.values()].filter(p=>score(p.team)===top).map(p=>p.id);
        if(winnerIds.length===2)for(const row of this.rank)row.exp=0;
      }
      if (!winnerIds) {
        const top = this.rank.length ? this.rank[0].px : 0;
        winnerIds = this.rank.filter(r => r.px === top).map(r => r.id);
      }
      this.phase = 'ENDED';
      this.winners = winnerIds.slice();
      this.overTimer = this.cfg.GAME_OVER_SECONDS;
      for (const p of this.players.values()) { p.queue = []; p.queued = new Set(); }
      this.pending.clear();
      const names = winnerIds.map(id => (this.players.get(id) || {}).name).filter(Boolean).join(', ');
      this.news('🏆 OYUN BİTTİ! Kazanan: ' + (names || '—') + '. ' + reason, 'info', winnerIds.slice(0, 2));
      this.emit({ t: 'over', winners: this.winners, reason: reason, rank: this.rank, match: this.matchId });
      this.emitTick();
    }

    /* ---------- başkent ---------- */
    chooseCapital(pid, idx) {
      const p = this.players.get(pid);
      if (!p) return;
      if (!p.alive) return this.reject(pid, 'dead');
      if (!Number.isInteger(idx) || idx < 0 || idx >= N) return this.reject(pid, 'bad_capital');
      if (this.phase === 'SETUP') {
        if (p.capital >= 0) return;
        if (!LAND_MASK[idx] || this.grid[idx] !== -1) return this.reject(pid, 'bad_capital');
        this.grid[idx] = pid; p.capital = idx; p.pool--; p.px++;
        const changes = [[idx, pid]];
        for (const cell of this.growShape(p, p.pool, false)) {
          if (p.pool <= 0 || this.grid[cell] !== -1) continue;
          this.grid[cell] = pid; p.pool--; p.px++; changes.push([cell,pid]);
        }
        this.emit({ t: 'cells', c: changes });
        this.notice(pid, 'Başkent ve başlangıç toprağı kuruldu. Piyadeni yerleştir.', 'ok');
        this.emitYou(pid);
      } else if (this.phase === 'PLAYING') {
        if(p.moraleUntil>this.nowMs||p.buildings.some(b=>b.footprint.includes(idx)))return this.reject(pid,'bad_capital');
        if (p.needCapital) {                    // kaybedilen başkent yerine yenisi (ceza kayıp anında düşüldü)
          if (p.capDue <= 0) return this.reject(pid, 'cap_locked');
          if (!LAND_MASK[idx] || this.grid[idx] !== pid) return this.reject(pid, 'bad_capital');
          this.setCapital(p, idx);
        } else {                                // MANUEL bayrak relokasyonu: -2 puan
          if (!LAND_MASK[idx] || this.grid[idx] !== pid) return this.reject(pid, 'bad_capital');
          if (idx === p.capital) return this.reject(pid, 'cap_same');
          if (this.hasActiveWar(pid)) return this.reject(pid, 'cap_locked');
          if (p.points < 0) return this.reject(pid, 'cap_debt');
          p.capital = idx;
          this.flagPenalty(p, '🚩 Bayrak manuel taşındı');
        }
      } else this.reject(pid, 'phase');
    }
    setCapital(p, idx) {
      p.capital = idx; p.needCapital = false; p.capDue = 0;p.moraleUntil=0;
      this.notice(p.id, '🏛 Yeni başkent belirlendi.', 'ok');
      this.emitYou(p.id);
    }
    autoCapital(p) {
      const owned = []; for (let i = 0; i < N; i++) if (this.grid[i] === p.id && LAND_MASK[i]) owned.push(i);
      if (!owned.length) return;
      this.setCapital(p, owned[Math.floor(this.rng() * owned.length)]);
      this.notice(p.id, 'Süre doldu; başkent rastgele atandı.', 'warn');
    }
    safeCapital(p) {
      // Multi-source distances from enemy territory and deployed units.
      const threats=new Set(this.aliveList().filter(q=>this.hostile(p.id,q.id)).map(q=>q.id));
      const dist=new Uint16Array(N),queue=new Int32Array(N);
      let end=0,best=-1;
      const seed=i=>{if(!dist[i]) {dist[i]=1;queue[end++]=i;}};
      for(const id of threats) {
        const q=this.players.get(id);
        for(const u of [q.unit,...q.extraUnits]) if(u) seed(u.idx);
      }
      for(let i=0;i<N;i++) if(threats.has(this.grid[i])) seed(i);
      for(let k=0;k<end;k++) {
        const i=queue[k];
        anyNeighbor(i,j=>{
          if(!dist[j]) {dist[j]=dist[i]+1;queue[end++]=j;}
          return false;
        });
      }
      const built=new Set(p.buildings.flatMap(b=>b.footprint));
      for(let i=0;i<N;i++) if(this.grid[i]===p.id && LAND_MASK[i] && !built.has(i)&&
         (best<0 || dist[i]>dist[best])) best=i;
      if(best>=0) this.setCapital(p,best);else this.autoCapital(p);
    }
    maybePromptCapital(p) {
      if (!p.alive || !p.needCapital || p.capDue > 0 || p.isBot||p.moraleUntil) return;
      p.capDue = this.cfg.CAPITAL_RELOC_SECONDS;
      this.emit({ t: 'capital_prompt', secs: p.capDue }, p.id);
      this.emitYou(p.id);
    }

    /* ---------- piksel işlemleri ---------- */
    ints(arr) {
      if (!Array.isArray(arr)) return [];
      const out = [];
      for (let i = 0; i < arr.length && out.length < this.cfg.MAX_CELLS_PER_MESSAGE; i++) {
        if (Number.isInteger(arr[i]) && arr[i] >= 0 && arr[i] < N) out.push(arr[i]);
      }
      return out;
    }

    paint(pid, idxs) {
      const p = this.players.get(pid);
      if (!p) return;
      if (!p.alive) return this.reject(pid, 'dead');
      idxs = this.ints(idxs);
      if (!idxs.length) return;
      if (this.phase === 'SETUP') return this.paintSetup(p, idxs);
      if (this.phase !== 'PLAYING') return this.reject(pid, 'phase');
      const added = [];
      for (const idx of idxs) {
        if (p.queued.has(idx)) continue;
        if (p.queue.length >= this.cfg.MAX_QUEUE) { this.reject(pid, 'queue_full'); break; }
        // economy mode: no points gate; captures cost time only (spec slice)
        const other = this.pending.get(idx);
        if (other !== undefined && other !== pid) { this.reject(pid, 'cell_busy'); continue; }
        const res = captureCheck(this.view(p), pid, idx);
        if (!res.ok) { if (res.code !== 'own' && res.code !== 'bounds') this.reject(pid, res.code); continue; }
        const ms = res.kind === 'enemy' ? this.cfg.CAPTURE_MS_ENEMY : (res.kind === 'sea' ? this.cfg.CAPTURE_MS_SEA : this.cfg.CAPTURE_MS_FREE);
        p.queue.push({ idx: idx, kind: res.kind, ms: ms, left: ms, base: ms, started: false });
        p.queued.add(idx);
        this.pending.set(idx, pid);
        added.push(idx);
      }
      if (added.length) {
        this.emit({ t: 'capq', pid: pid, c: added });
        this.emitYou(pid);
      }
    }

    paintSetup(p, idxs) {
      if (p.capital < 0) return this.reject(p.id, 'need_capital');
      const changes = [];
      for (const idx of idxs) {
        if (p.pool <= 0) { this.reject(p.id, 'pool_empty'); break; }
        if (!LAND_MASK[idx] || this.grid[idx] !== -1) continue;
        if (!this.cfg.SETUP_FREE_PLACEMENT && !adjacentOwned(this.grid, idx, p.id)) { this.reject(p.id, 'not_adjacent'); continue; }
        this.grid[idx] = p.id; p.pool--; p.px++;
        changes.push([idx, p.id]);
      }
      if (changes.length) { this.emit({ t: 'cells', c: changes }); this.emitYou(p.id); }
    }

    /* Süresi dolan geçici deniz köprülerini deterministik oyun saatine göre kaldır. */
    expireSeaCells() {
      if (!this.seaExpiries.size) return;
      const expired = [];
      for (const [idx, expiresAt] of this.seaExpiries) {
        if (expiresAt <= this.nowMs && !LAND_MASK[idx] && this.grid[idx] > 0) {
          this.grid[idx] = 0;
          expired.push([idx, 0]);
        }
        if (expiresAt <= this.nowMs) this.seaExpiries.delete(idx);
      }
      if (expired.length) this.emit({ t: 'cells', c: expired });
    }

    /* zamanlı fetih: oyuncu kuyruğunda yalnızca ilk hücre çalışır; sonraki hücre öncekinin
       tamamlanmasından sonra başlar. Büyük zaman adımlarında dahi sıralama korunur. */
    pump(ms) {
      if (this.phase !== 'PLAYING' || ms <= 0) return;
      for (const p of this.players.values()) {
        if (!p.alive || !p.queue.length) continue;
        let budget = ms;
        while (budget > 0 && p.queue.length) {
          const h = p.queue[0];
          if (!h.started) {
            h.started = true;
            // A capture retains its configured duration regardless of territory size.
            h.ms = Math.max(1, h.base || h.ms);
            h.left = h.ms;
            this.emit({ t: 'capstart', pid: p.id, idx: h.idx, ms: h.ms });
          }
          if (h.left > budget) { h.left -= budget; budget = 0; break; }
          budget -= h.left; h.left = 0;
          p.queue.shift(); p.queued.delete(h.idx); this.pending.delete(h.idx);
          this.finishCapture(p, h);
          if (this.phase !== 'PLAYING') return;
        }
      }
    }

    finishCapture(p, h) {
      if (!p.alive) return;
      const res = captureCheck(this.view(null), p.id, h.idx);
      if (!res.ok||this.enemyHall(p.id,h.idx)) { // durum değişti (barış, komşuluk kaybı...): iptal + iade
        this.emit({ t: 'capcancel', pid: p.id, c: [h.idx] });
        this.emitYou(p.id);
        return;
      }
      const changes = [[h.idx, p.id]];
      this.grid[h.idx] = p.id;
      if (res.kind === 'sea') this.seaExpiries.set(h.idx, this.nowMs + this.cfg.SEA_HOLD_MS);   // geçici: 5 sn sonra geri döner
      else p.px++;
      let victim = null;
      if (res.kind === 'enemy') {
        const d = this.players.get(res.target);
        d.px--;
        if (d.capital >= 0 && cheb(h.idx, d.capital) <= this.cfg.SIEGE_RADIUS) {
          d.siege = true; // başkent muharebe içinde
        }
        d.lost[p.id] = (d.lost[p.id] || 0) + 1;
        if (d.lost[p.id] % this.cfg.ATTRITION_STEP === 0) this.attrition(d);
        if (d.px <= 0 && d.alive) victim = d;
      }
      if (victim) this.eliminate(victim, p, changes);
      if (p.alive && res.kind !== 'sea') this.enclose(p, changes);   // çevrelenen alanlar otomatik oyuncuya geçer
      this.emit({ t: 'cells', c: changes });
      if (this.phase === 'PLAYING') this.checkEnd();
    }

    /* BAYRAK (başkent) kaybı: başkent düşer + 2 puan ceza (bakiye -2'ye kadar düşebilir = borç) */
    capitalLost(d, by) {
      if(d.hall)d.hall.hp=0;
      d.hall=null;d.moraleUntil=this.nowMs+30000;
      d.capital = -1; d.needCapital = true; d.capDue = 0;
      this.news(`${by.name}, ${d.name} başkentini yıktı! 30 sn moral kaybı.`,'war',[d.id,by.id]);
      this.flagPenalty(d, 'Başkent yıkıldı');
    }
    flagPenalty(p, why) {
      if (!p.alive) return;
      p.points = Math.max(this.cfg.DEBT_FLOOR, p.points - this.cfg.FLAG_PENALTY);
      this.notice(p.id, why + ': −' + this.cfg.FLAG_PENALTY + ' puan' +
        (p.points < 0 ? ' — BORÇ ' + p.points + ': borç ödenene kadar yeni genişleme kilitli.' : '.'), 'war');
      this.emitYou(p.id);
    }

    /* ÇEVRELEME (flood-fill): haritanın dışından (4 yönlü) erişilemeyen, oyuncu dışı kara hücreleri
       tamamen oyuncunun topraklarıyla çevrilidir -> sahipsiz ve (müttefik olmayan, korumadışı) rakip
       parçaları otomatik oyuncuya geçer. Oyuncu toprağı 8 yönlü bitişik sayıldığı için dış akış 4 yönlüdür. */
    enclose(p, changes) {
      if (!p.alive || p.px <= 0 || this.phase !== 'PLAYING') return 0;
      const g = this.grid, me = p.id, seen = new Uint8Array(N), stack = [];
      const push = (i) => { if (!seen[i] && (g[i] !== me || !LAND_MASK[i])) { seen[i] = 1; stack.push(i); } };   // geçici deniz köprüsü duvar olmaz
      for (let c = 0; c < COLS; c++) { push(c); push((ROWS - 1) * COLS + c); }
      for (let r = 0; r < ROWS; r++) { push(r * COLS); push(r * COLS + COLS - 1); }
      while (stack.length) {
        const i = stack.pop(), r = (i / COLS) | 0, c = i - r * COLS;
        if (r > 0) push(i - COLS);
        if (r < ROWS - 1) push(i + COLS);
        if (c > 0) push(i - 1);
        if (c < COLS - 1) push(i + 1);
      }
      const prot = this.inProtection();
      const victims = []; let gained = 0;
      for (let i = 0; i < N; i++) {
        if (seen[i] || !LAND_MASK[i] || g[i] === me) continue;
        const o = g[i];
        if (this.pending.has(i)) continue;
        if (o === -1) { g[i] = me; p.px++; gained++; changes.push([i, me]); continue; }
        const d = this.players.get(o);
        if (!d || !d.alive || d.capital===i||prot || this.isAlly(me, o) || !this.activeWar(me,o)) continue;
        g[i] = me; p.px++; d.px--; gained++; changes.push([i, me]);
        if (d.px <= 0 && victims.indexOf(d) < 0) victims.push(d);
      }
      for (const d of victims) if (d.alive) this.eliminate(d, p, changes);
      if (gained) this.notice(p.id, '🧩 Çevrelenen ' + gained + ' piksel otomatik olarak topraklarına katıldı.', 'ok');
      return gained;
    }

    // yıpranma zarı: her aktif cephe için ayrı %50. Tek cephe isabeti -2, çok cephede cephe başına -1
    attrition(d) {
      const fronts = this.activeFronts(d.id);
      if (!fronts.length) return;
      const per = fronts.length >= 2 ? this.cfg.ATTRITION_LOSS_MULTI : this.cfg.ATTRITION_LOSS_SINGLE;
      let hits = 0;
      for (let i = 0; i < fronts.length; i++) if (this.rng() < this.cfg.ATTRITION_CHANCE) hits++;
      const want = hits * per;
      if (want <= 0 || d.points <= 0) return;   // bakiye 0 ise kesinti atlanır
      const cut = Math.min(d.points, want);
      d.points -= cut;
      this.notice(d.id, '🩸 Savaş yorgunluğu (' + fronts.length + ' cephe, ' + hits + ' isabet): −' + cut + ' puan.', 'war');
      this.emitYou(d.id);
    }

    eliminate(victim, by, changes) {
      for (const u of [victim.unit,...victim.extraUnits]) if (u) this.cancelOccupation(victim,u);
      victim.unit=null; victim.extraUnits=[]; victim.infantry=0;
      this.leaveUnion(victim);
      victim.alive = false; victim.points = 0; victim.needCapital = false; victim.capDue = 0;
      for (const q of victim.queue) this.pending.delete(q.idx);
      if (victim.queue.length) this.emit({ t: 'capcancel', pid: victim.id, c: victim.queue.map(q => q.idx) });
      victim.queue = []; victim.queued = new Set();
      for (let i = 0; i < N; i++) {
        if (!LAND_MASK[i] && this.grid[i] === victim.id) { this.grid[i] = 0; changes.push([i, 0]); }
      }
      for (const [k, w] of Array.from(this.wars)) if (w.a === victim.id || w.b === victim.id) this.wars.delete(k);
      for (const k of Array.from(this.allies)) { const [a, b] = k.split('-').map(Number); if (a === victim.id || b === victim.id) this.allies.delete(k); }
      for (const [id, pr] of Array.from(this.proposals)) if (pr.from === victim.id || pr.to === victim.id) this.proposals.delete(id);
      for (const q of this.players.values()) delete q.lost[victim.id];
      this.news('💀 ' + victim.name + ' YOK EDİLDİ! (' + by.name + ' son pikselini ele geçirdi)', 'war', [victim.id, by.id]);
      this.emitDiploAll();
      this.emitYou(victim.id);
    }

    gift(pid, to, amount) {
      const p = this.players.get(pid), t = this.players.get(to);
      if (!p) return;
      if (this.phase !== 'PLAYING') return this.reject(pid, 'phase');
      if (!p.alive) return this.reject(pid, 'dead');
      if (!t || !t.alive || to === pid) return this.reject(pid, 'bad_target');
      if (!this.isAlly(pid,to)) return this.reject(pid,'gift_bad','Yalnızca müttefikine puan verebilirsin.');
      if (this.round < p.giftUntil) return this.reject(pid,'gift_cd');
      if (!Number.isSafeInteger(amount) || amount<1 || amount>p.points || t.points+amount>this.cfg.MAX_POINTS)
        return this.reject(pid,'gift_bad','Geçersiz miktar, yetersiz puan veya alıcı puan sınırında.');
      p.points-=amount;
      t.points+=amount;
      p.giftUntil=this.round+this.cfg.GIFT_COOLDOWN_ROUNDS;
      this.notice(pid,t.name+' ülkesine '+amount+' puan gönderdin.','ok');
      this.notice(to,p.name+' sana '+amount+' puan gönderdi.','ok');
      this.emitYou(pid);
      this.emitYou(to);
    }

    /* ---------- diplomasi ---------- */
    dropProposalsBetween(a, b) {
      for (const [id, pr] of Array.from(this.proposals)) {
        if ((pr.from === a && pr.to === b) || (pr.from === b && pr.to === a)) this.proposals.delete(id);
      }
    }
    setLock(a, b, type) {
      const rounds=type==='peace'?this.cfg.TRUCE_ROUNDS:this.cfg.PACT_LOCK_ROUNDS;
      const until=Math.max(this.round+rounds,this.lockOf(a,b)?.until||0);
      this.locks.set(pairKey(a,b),{type,until});
    }
    clearWarState(a, b) {
      const pa = this.players.get(a), pb = this.players.get(b);
      if (pa) delete pa.lost[b];
      if (pb) delete pb.lost[a];
    }

    diploGuard(pid, to) {
      const p = this.players.get(pid), t = this.players.get(to);
      if (!p) return null;
      if (this.phase !== 'PLAYING') { this.reject(pid, 'phase', 'Diplomasi sadece oyun sırasında yapılabilir.'); return null; }
      if (!p.alive) { this.reject(pid, 'dead'); return null; }
      if (!t || !t.alive || to === pid) { this.reject(pid, 'bad_target'); return null; }
      return { p: p, t: t };
    }

    leaveUnion(p) {
      for(const group of this.unions.values()){
        group.invites.delete(p.id);group.requests.delete(p.id);
        group.calls=group.calls.filter(c=>c.from!==p.id&&c.to!==p.id&&c.enemy!==p.id);
        if(!group.members.delete(p.id))continue;
        if(!group.members.size)this.unions.delete(group.id);
        else if(group.leader===p.id)group.leader=group.members.values().next().value;
        p.union=null;p.joinAfter=this.round+10;p.foundAfter=this.round+30;
        // Return troops stationed on former partners' land without capturing it.
        for(const owner of [p,...Array.from(group.members,id=>this.players.get(id))]){
          for(const u of troops(owner)){
            const id=this.grid[u.idx];
            if(!LAND_MASK[u.idx]||!(owner===p?group.members.has(id):id===p.id))continue;
            const home=owner.capital>=0?owner.capital:this.grid.indexOf(owner.id);
            if(home>=0){this.orderMove(owner,u,null);u.idx=home;}
          }
        }
      }
    }
    unionView(p){
      const groups=[];
      for(const g of this.unions.values()){
        const leader=g.leader===p.id;
        groups.push({id:g.id,name:g.name,leader:g.leader,members:[...g.members],
          invited:g.invites.has(p.id),applied:g.requests.has(p.id),
          requests:leader?[...g.requests]:[],invites:leader?[...g.invites]:[],
          calls:g.calls.filter(c=>c.to===p.id&&this.activeWar(c.from,c.enemy))});
      }
      return {groups,joinAfter:p.joinAfter||0,foundAfter:p.foundAfter||0};
    }
    council(p,m){
      if(this.phase!=='PLAYING'||!p.alive)return;
      const fail=text=>this.reject(p.id,'union',text);
      if(this.cfg.MAP==='teams')return fail('Düelloda ittifak kurulamaz.');
      const g=this.unions.get(m.group),q=this.players.get(m.to),me=p.id;
      const eligible=(v,group)=>v?.alive&&!v.union&&!(v.joinAfter>this.round)&&group.members.size<4&&
        [...group.members].every(id=>!this.wars.has(pairKey(id,v.id))&&this.lockOf(id,v.id)?.type!=='breakup');
      const add=(v,group)=>{
        v.union=group.id;group.members.add(v.id);
        for(const other of this.unions.values()){other.invites.delete(v.id);other.requests.delete(v.id);}
        if(group.members.size===4){group.invites.clear();group.requests.clear();}
        for(const id of group.members)if(id!==v.id)this.dropProposalsBetween(id,v.id);
        this.news(`${v.name}, ${group.name} birliğine katıldı.`,'ally',[v.id,group.leader]);
      };
      if(m.action==='create'){
        if(p.union||p.foundAfter>this.round)return fail('Şu anda birlik kuramazsın.');
        const name=typeof m.name==='string'?m.name.trim().replace(/[<>\x00-\x1f]/g,'').slice(0,22):'';
        if(!name||[...this.unions.values()].some(v=>v.name===name))return fail('Farklı bir birlik adı yaz.');
        this.leaveUnion(p);
        const id=this.nextUnion++;
        this.unions.set(id,{id,name,leader:me,members:new Set([me]),invites:new Set(),requests:new Set(),calls:[]});
        p.union=id;this.news(`${p.name}, ${name} ortak ittifakını kurdu.`,'ally',[me]);
      }else if(!g)return fail('Birlik artık yok.');
      else if(m.action==='leave'&&g.members.has(me)){
        this.leaveUnion(p);this.news(`${p.name}, ${g.name} birliğinden ayrıldı.`,'info',[me]);
      }else if(m.action==='apply'||m.action==='join'){
        if(!eligible(p,g))return fail('Birlik dolu, bekleme süren var veya bir üyeyle savaş ya da ayrılık kilidi var.');
        if(g.invites.has(me))add(p,g);
        else if(m.action==='apply'&&!g.requests.has(me)){
          g.requests.add(me);this.notice(g.leader,`${p.name} birliğine başvurdu.`,'ally');
        }else return;
      }else if(m.action==='decline'){
        g.invites.delete(me);g.requests.delete(me);
      }else if(m.action==='reject'&&g.leader===me){
        g.requests.delete(m.to);g.invites.delete(m.to);
      }else if(g.leader===me&&['invite','approve'].includes(m.action)){
        if(!eligible(q,g))return fail('Bu ülke şu anda katılamıyor.');
        if(g.requests.has(q.id))add(q,g);
        else if(m.action==='invite'&&!g.invites.has(q.id)){
          if(g.members.size+g.invites.size>=4)return fail('Kurucu dahil en fazla dört ülke katılabilir.');
          if(q.isBot)add(q,g);
          else {g.invites.add(q.id);this.notice(q.id,`${g.name} seni davet etti. Gazete → Ortak İttifak`,'ally');}
        }else return;
      }else if(m.action==='call'&&g.members.has(me)&&q?.alive&&this.activeWar(me,q.id)){
        for(const id of g.members){
          if(id===me||this.isAlly(id,q.id)||this.wars.has(pairKey(id,q.id))||g.calls.some(c=>c.to===id&&c.enemy===q.id))continue;
          const c={to:id,from:me,enemy:q.id};
          if(this.players.get(id).isBot)this.joinWar(c);
          else {g.calls.push(c);this.notice(id,`${p.name}, ${q.name} savaşına çağırıyor. Gazete → Ortak İttifak`,'war');}
        }
      }else if(m.action==='answer'&&g.members.has(me)){
        const i=g.calls.findIndex(c=>c.to===me&&c.enemy===m.to&&c.from===m.from);
        if(i<0)return;
        const [call]=g.calls.splice(i,1);
        if(m.accept===true&&this.activeWar(call.from,call.enemy))this.joinWar(call);
      }else return;
      this.emitDiploAll();
    }
    joinWar(c){
      if(this.isAlly(c.to,c.enemy)||this.wars.has(pairKey(c.to,c.enemy))||this.inProtection())return;
      const key=pairKey(c.to,c.enemy);
      if(this.locks.get(key)?.type==='peace')this.locks.delete(key);
      this.declareWar(c.to,c.enemy);
    }
    analysisFor(pid){
      const rows=this.aliveList().map(p=>{
        let city=0,industry=0;
        for(const b of p.buildings)if(!b.constructing&&this.controlsBuilding(p,b)){
          if(b.type==='city')city++;else if(b.type!=='tower')industry++;
        }
        return {id:p.id,army:troops(p).reduce((n,u)=>n+u.count,0)+p.aircraft.length,city,industry,economy:city+industry};
      });
      const top=k=>rows.slice().sort((a,b)=>b[k]-a[k]||a.id-b.id).slice(0,10);
      this.emit({t:'analysis',army:top('army'),economy:top('economy')},pid);
    }
    declareWar(pid, to) {
      const g = this.diploGuard(pid, to);
      if (!g) return;
      if (this.inProtection()) {
        return this.reject(pid, 'war_protect', '🛡 Savaş koruması: TUR ' + (this.cfg.WAR_PROTECTION_ROUNDS + 1) + ' başlayana kadar savaş ilan edilemez ve işgal yapılamaz.');
      }
      const key = pairKey(pid, to);
      if (this.isAlly(pid,to)) return this.reject(pid, 'ally_war');
      if (this.wars.has(key)) return this.reject(pid, 'already_war');
      const lk = this.lockOf(pid, to);
      if (lk && (lk.type === 'peace' || lk.type === 'breakup')) {
        return this.reject(pid, 'lock', (lk.type === 'peace' ? '🕊 Barış antlaşması' : '💔 İttifak bozma') + ' kilidi: ' + (lk.until - this.round) + ' tur sonra savaş ilan edebilirsin.');
      }
      const startRound = this.round + this.cfg.WAR_DELAY_ROUNDS;
      this.wars.set(key, { a: pid, b: to, declared: this.round, startRound, active: startRound <= this.round });
      if (g.t.isBot) g.t.botDue=1;
      this.dropProposalsBetween(pid, to);
      this.news('⚔ ' + g.p.name + ', ' + g.t.name + ' ülkesine SAVAŞ İLAN ETTİ! ' + (startRound <= this.round ? 'Saldırı açık.' : 'Başlangıç turu: '+startRound), 'war', [pid, to]);
      this.notice(to, '⚔ ' + g.p.name + ' sana savaş ilan etti! ' + (startRound <= this.round ? 'Saldırı açık.' : 'Başlangıç turu: '+startRound), 'war');
      this.emitDiploAll();
    }

    breakAlliance(pid, to) {
      const g = this.diploGuard(pid, to);
      if (!g) return;
      const key = pairKey(pid, to);
      if(this.partners(pid,to))return this.reject(pid,'union','Önce ortak ittifaktan ayrıl.');
      if (!this.allies.has(key)) return this.reject(pid, 'not_allied');
      const lk = this.lockOf(pid, to);
      if (lk && lk.type === 'alliance') {
        return this.reject(pid, 'lock', '🤝 İttifak kilidi: ' + (lk.until - this.round) + ' tur boyunca ittifak bozulamaz.');
      }
      this.allies.delete(key);
      this.setLock(pid, to, 'breakup');
      this.news('💔 ' + g.p.name + ', ' + g.t.name + ' ile ittifakını BOZDU.', 'war', [pid, to]);
      this.emitDiploAll();
    }

    propose(pid, kind, to) {
      if(this.cfg.MAP==='teams')return this.reject(pid,'teams','Düelloda barış veya ittifak yapılamaz.');
      if (kind !== 'alliance' && kind !== 'peace') return;
      const g = this.diploGuard(pid, to);
      if (!g) return;
      const key = pairKey(pid, to);
      if (kind === 'alliance') {
        if (this.isAlly(pid,to)) return this.reject(pid, 'already_ally');
        if (this.wars.has(key)) return this.reject(pid, 'at_war');
        const lk = this.lockOf(pid, to);
        if (lk && lk.type === 'breakup') return this.reject(pid, 'lock', '💔 İttifak bozma kilidi: ' + (lk.until - this.round) + ' tur sonra yeniden ittifak teklif edebilirsin.');
      } else if (!this.wars.has(key)) {
        return this.reject(pid, 'no_war_with');
      }
      for (const pr of this.proposals.values()) {
        if (pr.kind === kind && pr.from === pid && pr.to === to) return this.reject(pid, 'dup');
      }
      for (const pr of this.proposals.values()) { // karşılıklı teklif = otomatik kabul
        if (pr.kind === kind && pr.from === to && pr.to === pid) return this.respond(pid, pr.id, true);
      }
      const id = this.nextProposalId++;
      this.proposals.set(id, { id: id, kind: kind, from: pid, to: to, exp: this.round + this.cfg.PROPOSAL_TTL_ROUNDS - 1 });
      this.notice(to, (kind === 'alliance' ? '🤝 ' + g.p.name + ' sana İTTİFAK teklif etti!' : '🕊 ' + g.p.name + ' sana BARIŞ teklif etti!'), kind === 'alliance' ? 'ally' : 'peace');
      this.notice(pid, 'Teklif ' + g.t.name + ' ülkesine gönderildi.', 'ok');
      this.emitDiplo(pid); this.emitDiplo(to);
    }

    respond(pid, id, accept) {
      const me = this.players.get(pid);
      if (!me) return;
      const pr = this.proposals.get(id);
      if (!pr || pr.to !== pid) return this.reject(pid, 'no_proposal');
      if (this.phase !== 'PLAYING') return this.reject(pid, 'phase');
      this.proposals.delete(id);
      const from = this.players.get(pr.from);
      if (!from || !from.alive || !me.alive) return this.emitDiplo(pid);
      const key = pairKey(pid, pr.from);
      if (pr.kind === 'alliance') {
        if (accept) {
          if (this.wars.has(key)) { this.reject(pid, 'at_war'); return this.emitDiploAll(); }
          this.allies.add(key);
          this.setLock(pid, pr.from, 'alliance');
          this.dropProposalsBetween(pid, pr.from);
          this.news('🤝 ' + from.name + ' ve ' + me.name + ' İTTİFAK kurdu!', 'ally', [pr.from, pid]);
        } else {
          this.notice(pr.from, me.name + ' ittifak teklifini reddetti.', 'war');
        }
      } else {
        if (!this.wars.has(key)) return this.emitDiploAll();
        if (accept) {
          this.wars.delete(key);
          this.setLock(pid, pr.from, 'peace');
          this.clearWarState(pid, pr.from);
          this.dropProposalsBetween(pid, pr.from);
          this.news('🕊 ' + from.name + ' ve ' + me.name + ' BARIŞ yaptı! '+this.cfg.TRUCE_ROUNDS+' tur boyunca yeniden savaş ilan edemezler.', 'peace', [pr.from, pid]);
          this.maybePromptCapital(from); this.maybePromptCapital(me);   // kaybedilen başkent için yeniden seçim
        } else {
          this.notice(pr.from, me.name + ' barış teklifini REDDETTİ — piksel savaşı devam ediyor!', 'war');
        }
      }
      this.emitDiploAll();
    }

    /* ---------- sohbet ---------- */
    chat(pid, text) {
      const p = this.players.get(pid);
      if (!p) return;
      text = sanitizeChat(text, this.cfg.CHAT_MAX);
      if (!text) return;
      const wait = this.cfg.CHAT_COOLDOWN_MS - (this.nowMs - p.lastChat);
      if (wait > 0) return this.reject(pid, 'cooldown', 'Gazete için ' + Math.ceil(wait / 1000) + ' sn bekle.');
      p.lastChat = this.nowMs;
      this.emit({ t: 'chat', from: pid, text: text });
    }
    dm(pid, to, text) {
      const p = this.players.get(pid), t = this.players.get(to);
      if (!p || !t || to === pid) return;
      text = sanitizeChat(text, this.cfg.CHAT_MAX);
      if (!text) return;
      const wait = this.cfg.DM_COOLDOWN_MS - (this.nowMs - p.lastDm);
      if (wait > 0) return this.reject(pid, 'cooldown', 'Mesaj için ' + Math.ceil(wait / 1000) + ' sn bekle.');
      p.lastDm = this.nowMs;
      const msg = { t: 'dm', from: pid, to: to, text: text };
      this.emit(msg, pid); this.emit(msg, to);
    }

    /* ---------- istemci mesaj dağıtıcısı (doğrulamalı) ---------- */
    handle(pid, msg) {
      if (!msg || typeof msg !== 'object' || typeof msg.t !== 'string') return;
      const p = this.players.get(pid);
      if (!p) return;
      switch (msg.t) {
        case 'paint': return this.reject(pid, 'unit_required', 'Toprak almak için piyade kullan.');
        case 'move_infantry': return this.moveInfantry(pid, msg.idx, msg.id);
        case 'move_group': return this.moveGroup(pid,msg.idx,msg.ids);
        case 'place_infantry': return this.placeInfantry(pid, msg.idx);
        case 'create_army': return this.reject(pid,'no_building','Üretim için tamamlanan tesise sağ tıkla.');
        case 'occupy': return this.occupy(pid,msg.id,msg.a,msg.b,msg.path);
        case 'flight': case 'upgrade_runway': return this.airCommand(p,msg);
        case 'dive': case 'sub_fire': return this.subOrder(pid,msg.id,msg.t==='dive');
        case 'split_army': return this.splitArmy(pid, msg.id);
        case 'merge_army': return this.mergeArmy(pid, msg.id, msg.ids);
        case 'capital': return this.chooseCapital(pid, msg.idx);
        case 'color': return this.setColor(pid, msg.color);
        case 'gift': return this.gift(pid, msg.to, msg.amount);
        case 'chat': return this.chat(pid, msg.text);
        case 'dm': return this.dm(pid, msg.to, msg.text);
        case 'propose': return this.propose(pid, msg.kind, msg.to);
        case 'respond': return this.respond(pid, msg.id, msg.accept === true);
        case 'war': return this.declareWar(pid, msg.to);
        case 'unally': return this.breakAlliance(pid, msg.to);
        case 'sync': return this.emitSnapshot(pid);
        case 'union':return this.council(p,msg);
        case 'analysis':return this.analysisFor(pid);
        case 'repair':case 'upgrade_city':return this.maintain(p,msg);
        case 'build':
        case 'produce': {
          const result=msg.t==='build'?this.buildFor(pid,msg.kind,msg.cell):this.produceFor(pid,msg.kind,msg.buildingId,msg.amount);
          if(!result.ok) this.reject(pid,result.code,result.text);
          return;
        }
        case 'buy_factory': {
          return this.reject(pid, 'disabled', 'Bina sistemi bu sürümde kapalı.');
        }
        default: return;
      }
    }

    /* ---------- görünümler ---------- */
    publicPlayers() {
      return Array.from(this.players.values()).map(p => ({
        id: p.id, name: p.name, color: p.color, px: p.px, alive: p.alive, bot: p.isBot,
        conn: p.connected, cap: p.capital,capHp:this.hall(p)?.hp,team:p.team, hasFlag: !!p.flag,
      }));
    }
    flagsFor(ids) {
      const f = {};
      for (const p of this.players.values()) if (p.flag && (!ids || ids.includes(p.id))) f[p.id] = p.flag;
      return f;
    }
    youFor(pid) {
      const p = this.players.get(pid);
      if (!p) return null;
      return {
        morale:Math.max(0,(p.moraleUntil||0)-this.nowMs),pool: p.pool, points: p.points, dice: p.dice.slice(), capital: p.capital, alive: p.alive, queue: p.queue.length,
        needCap: p.needCapital, capDue: p.capDue, giftCd: Math.max(0, p.giftUntil - this.round),
        money:p.points,infantry:p.infantry||0,
        unit: p.unit ? {idx:p.unit.idx, target:p.unit.target, capture:p.unit.capture ?
          {cells:p.unit.capture.cells.slice(), remainingMs:Math.max(0,p.unit.capture.readyAt-this.nowMs)} : null} : null,
        enemies: this.nearbyEnemies(p),
        support: this.alliedSupport(p),
        armies: troops(p).map(u=>({...this.armyView(u),assault:u.attack?.id,area:u.area,target:u.target,
          capture:u.capture ? {cells:u.capture.cells.slice(),remainingMs:Math.max(0,u.capture.readyAt-this.nowMs)} : null})),
        tankUnits: (p.tankUnits || []).map(u => ({id:u.id, type:u.type, idx:u.idx, target:u.target, hp:u.hp,
          capture:u.capture ? {cells:u.capture.cells.slice(),remainingMs:Math.max(0,u.capture.readyAt-this.nowMs)} : null})),
        tanks: Object.assign({light:0,medium:0,heavy:0}, p.tanks||{}),
        ships: Object.assign({medium:0,heavy:0,sub:0}, p.ships||{}),
        aircraft:this.airView(p),
        buildings:this.buildingView(p),atWar:this.hasActiveWar(p.id),city:this.citySupport(p),
        grossIncome: +(p.grossIncome||0).toFixed(2), factoryIncome: +(p.factoryIncome||0).toFixed(2),
        upkeep: +(p.upkeep||0).toFixed(2), netIncome: +(p.netIncome||0).toFixed(2),
        nextIncomeMs: Math.max(0, (p.nextIncomeMs||0) - this.nowMs)
      };
    }
    diploFor(pid) {
      const wars = [];
      for (const w of this.wars.values()) wars.push([w.a, w.b, w.startRound, w.active ? 1 : 0]);
      const allies = Array.from(this.allies).map(k => k.split('-').map(Number));
      for(const a of this.players.values())if(a.team||a.union)for(const b of this.players.values())
        if(a.id<b.id&&this.partners(a.id,b.id)&&!this.allies.has(pairKey(a.id,b.id)))allies.push([a.id,b.id]);
      const props = [];
      for (const pr of this.proposals.values()) {
        if (pr.from === pid || pr.to === pid) props.push({ id: pr.id, kind: pr.kind, from: pr.from, to: pr.to, exp: pr.exp });
      }
      const locks = [];
      for (const [k, l] of this.locks) if (l.until > this.round) { const [a, b] = k.split('-').map(Number); locks.push([a, b, l.type, l.until]); }
      for(const g of this.unions.values())g.calls=g.calls.filter(c=>this.activeWar(c.from,c.enemy)&&!this.activeWar(c.to,c.enemy));
      return { t: 'diplo', council:this.unionView(this.players.get(pid)),wars: wars, allies: allies, props: props, locks: locks };
    }
    snapshotFor(pid) {
      const s = {
        t: 'snap', phase: this.phase, timer: this.timer, round: this.round, countdown: this.countdown,
        wait: this.phase === 'LOBBY' ? Math.max(0, this.cfg.LOBBY_WAIT_SECONDS - this.lobbyElapsed) : 0,
        max: this.cfg.MAX_PLAYERS, min: this.cfg.MIN_PLAYERS,
        players: this.publicPlayers(), you: this.youFor(pid), diplo: this.diploFor(pid),
        winners: this.winners, rank: this.rank, match: this.matchId, nv: this.navalLeftMs()
      };
      if (this.phase !== 'LOBBY') {
        s.grid = rleEncode(this.grid);
        s.pending = Array.from(this.pending);
        s.seaExpiries = Array.from(this.seaExpiries);
        s.activeCaptures = Array.from(this.players.values()).filter(p => p.queue.length && p.queue[0].started).map(p => [p.id, p.queue[0].idx, p.queue[0].ms, p.queue[0].left]);
      }
      return s;
    }
    emitSnapshot(pid) { const p = this.players.get(pid); if (p && !p.isBot) this.emit(this.snapshotFor(pid), pid); }
    emitSnapshots() { for (const p of this.players.values()) if (!p.isBot) this.emit(this.snapshotFor(p.id), p.id); }
    emitYou(pid) { const p = this.players.get(pid); if (p && !p.isBot) this.emit(Object.assign({ t: 'you' }, this.youFor(pid)), pid); }
    emitDiplo(pid) { const p = this.players.get(pid); if (p && !p.isBot) this.emit(this.diploFor(pid), pid); }
    emitDiploAll() { for (const p of this.players.values()) if (!p.isBot) this.emit(this.diploFor(p.id), p.id); }
    emitTick() {
      const m = {
        t: 'tick', phase: this.phase, timer: this.timer, round: this.round, countdown: this.countdown,
        wait: this.phase === 'LOBBY' ? Math.max(0, this.cfg.LOBBY_WAIT_SECONDS - this.lobbyElapsed) : 0,
        n: this.players.size, nv: this.navalLeftMs(),
        ps: Array.from(this.players.values()).map(p => [p.id, p.px, p.alive ? 1 : 0, p.connected ? 1 : 0, p.capital,this.hall(p)?.hp])
      };
      if (this.phase !== 'LOBBY' && this.tickCount % 5 === 0) m.h = gridHash(this.grid); // istemci senkron doğrulaması
      this.emit(m);
    }

    /* ---------- BOTLAR (aynı doğrulanmış API'yi kullanır) ---------- */
    botSetup(p) {
      if (this.phase !== 'SETUP' || !p.alive) return;
      if(p.capital>=0) return;
      const capitals=this.aliveList().map(q=>q.capital).filter(i=>i>=0);
      let best=-1,score=-1;
      // Sample across the map, keeping room for a contiguous starting area.
      for(let y=8;y<ROWS-8;y+=15) for(let x=8;x<COLS-8;x+=15) {
        const cx=x+Math.floor(this.rng()*9)-4,cy=y+Math.floor(this.rng()*9)-4;
        if(cx<7||cy<7||cx>=COLS-7||cy>=ROWS-7) continue;
        const i=cy*COLS+cx;
        if(this.grid[i]!==-1) continue;
        let distance=COLS;
        for(const c of capitals) distance=Math.min(distance,cheb(i,c));
        const value=distance+this.rng()*5;
        if(value<=score) continue;
        let free=true;
        for(let dy=-7;dy<=7&&free;dy++) for(let dx=-7;dx<=7;dx++)
          if(this.grid[i+dy*COLS+dx]!==-1) {free=false;break;}
        if(free) {best=i;score=value;}
      }
      this.chooseCapital(p.id,best<0?this.pickRandomFreeLand():best);
    }

    neighborOwners(pid) {
      const owners = new Set();
      for (let i = 0; i < N; i++) {
        if (this.grid[i] !== pid || !LAND_MASK[i]) continue;
        anyNeighbor(i, n => {
          if (this.grid[n] > 0 && this.grid[n] !== pid) owners.add(this.grid[n]);
          return false;
        });
      }
      return Array.from(owners);
    }

    botAct(p) {
      if (this.phase !== 'PLAYING' || !p.alive) return;
      this.botDiplomacy(p);
      this.botExpand(p);
    }

    botEconomy(p) {
      if(p.points<=0 || this.nowMs<(p.economyDue||0)) return;
      p.economyDue=this.nowMs+4000;
      const owned=p.buildings.filter(b=>this.controlsBuilding(p,b));
      const has=type=>owned.some(b=>b.type===type);
      const ready=type=>owned.find(b=>b.type===type&&!b.constructing);
      const war=this.hasActiveWar(p.id),units=troops(p);
      const buy=(kind,budget)=>{
        const s=PRODUCTS[kind];
        const plant=owned.find(b=>b.type===s.plant&&!b.constructing&&!(b.trainingUntil>this.nowMs));
        const amount=Math.floor(Math.min(budget,p.points)/s.price)*s.price;
        return !!plant&&amount>0&&this.produceFor(p.id,kind,plant.id,amount).ok;
      };
      // Spend from actual income. Keep money for industry in peace and reinforcements in war.
      const depleted=p.infantry<500;
      const reserve=!has('factory')&&p.points>=INDUSTRY.factory.cost+2?INDUSTRY.factory.cost:
        depleted||war?0:Math.max(6,Math.ceil(p.points*.45));
      const recruit=()=>{
        const budget=p.points-reserve;
        const kind=!depleted&&budget>=8&&this.rng()<.15?'gunner':'infantry';
        if(!buy(kind,budget))return false;
        p.infantryRound=this.round;
        return true;
      };
      const saveForIndustry=!war&&p.infantry>=1500&&p.infantryRound===this.round-1;
      if(!saveForIndustry&&ready('barracks')&&(depleted||p.infantryRound!==this.round)&&
          (war||depleted||has('factory'))&&recruit())return;
      const damaged=owned.find(b=>b.hp<=150&&!b.repairUntil);
      if(damaged&&p.points>=2){this.maintain(p,{t:'repair',id:damaged.id});return;}
      const city=ready('city');
      if(city&&city.level<3&&city.hp>150&&p.points>=16&&p.infantry>=500){
        this.maintain(p,{t:'upgrade_city',id:city.id});return;
      }
      const plans=[];
      if(!has('barracks')) plans.push('barracks');
      if(!has('factory')) plans.push('factory');
      if(!has('city')&&p.infantry>=500&&this.round>=6)plans.push('city');
      if(!has('tower')&&p.infantry>=500&&this.round>=9)plans.push('tower');
      if(!has('tank_industry') && p.infantry>=500) plans.push('tank_industry');
      if(!has('foundry') && p.infantry>=500&&units.some(isTank)) plans.push('foundry');
      if(!has('harbor') && p.infantry>=500) plans.push('harbor');
      if(owned.filter(b=>b.type==='factory').length<3 && p.infantry>=500) plans.push('factory');
      if(!war&&this.round>=10+p.id%18&&p.infantry>=800&&!has('hangar')&&units.some(isTank)) plans.push('hangar');
      for(const type of plans) {
        if(p.points<INDUSTRY[type].cost) {
          if(!war && has('barracks') && type!=='harbor') return;
          continue;
        }
        const land=this.botLand(p.id);
        let placed=false;
        const shift=Math.floor(this.rng()*land.length);
        for(let k=0;k<land.length&&!placed;k++) {
          const i=land[(k+shift)%land.length];
          if(type==='harbor' && !anyNeighbor(i,j=>!LAND_MASK[j])) continue;
          const offsets=type==='harbor'?[0,3,3*COLS,3*COLS+3,COLS+1]:[0];
          for(const d of offsets) {
            const cell=i-d;
            if(!siteFor(this.grid,p.id,type,cell)) continue;
            if(this.buildFor(p.id,type,cell).ok) {placed=true;break;}
          }
        }
        if(placed) return;
      }
      if(ready('hangar')&&!(ready('hangar').trainingUntil>this.nowMs)&&p.infantry>=800&&p.aircraft.length<2) {
        const kind=['fighter','bomber','recon'][(p.id+p.aircraft.length)%3];
        if(p.points>=PRODUCTS[kind].price){buy(kind,PRODUCTS[kind].price);return;}
        if(!war)return;
      }
      if(ready('foundry')&&p.points>=2&&!units.some(isGun)) buy('artillery',2);
      else if(ready('harbor') && !units.some(isShip)) {
        const roll=this.rng();
        const kind=p.points>=5&&roll<.2?'battleship':p.points>=3&&roll<.4?'submarine':p.points>=2&&roll<.8?'warship':'patrol';
        buy(kind,PRODUCTS[kind].price);
      } else if(ready('tank_industry') && p.infantry>=500 && units.filter(isTank).length<3)
        buy(p.points>=3&&this.rng()<.3?'tank_heavy':this.rng()<.5?'tank_light':'tank_medium',3);
      else if(ready('barracks')&&p.infantryRound!==this.round) recruit();
    }

    botDiplomacy(p) {
      if(this.cfg.MAP==='teams')return;
      for (const pr of Array.from(this.proposals.values())) {
        if (pr.to !== p.id) continue;
        const accept = pr.kind === 'alliance' ? this.rng() < 0.5 : this.rng() < 0.55;
        this.respond(p.id, pr.id, accept);
      }
      if (this.phase !== 'PLAYING' || !p.alive) return;
      const others = this.aliveList().filter(q => q.id !== p.id);
      if (this.round >= 2 && others.length && !p.deployment && this.rng() < 0.003) {
        const cands = others.filter(q => !this.isAlly(p.id, q.id) && !this.wars.has(pairKey(p.id, q.id)) && !this.lockOf(p.id, q.id));
        if (cands.length) this.propose(p.id, 'alliance', cands[Math.floor(this.rng() * cands.length)].id);
      }
      const myWars = Array.from(this.wars.values()).filter(w => w.a === p.id || w.b === p.id);
      if(this.inProtection()||myWars.length) p.deployment=null;
      else this.prepareCampaign(p,others);
      for (const w of myWars) {
        if (w.active && this.round - w.startRound >= 3 && this.rng() < 0.25) this.propose(p.id, 'peace', w.a === p.id ? w.b : w.a);
      }
    }


    prepareCampaign(p,others) {
      const valid=q=>q?.alive&&!this.isAlly(p.id,q.id)&&!this.lockOf(p.id,q.id)&&
        ![...this.wars.values()].some(w=>w.a===q.id||w.b===q.id);
      const plan=p.deployment;
      if(plan) {
        const ready=plan.posts.every(({u,idx})=>u.count>0&&u.idx===idx&&!u.capture&&!u.crossing);
        if(!valid(this.players.get(plan.enemy))||this.nowMs>plan.expires) p.deployment=null;
        else if(ready&&this.nowMs>=plan.start) {
          p.deployment=null;
          this.declareWar(p.id,plan.enemy);
        }
        return;
      }
      if(this.nowMs<p.nextCampaign)return;
      if(this.cfg.MAP==='islands'&&p.capital>=0&&this.round>=8&&p.infantry>=500){
        p.nextCampaign=this.nowMs+90000;
        const target=others.filter(q=>valid(q)&&q.capital>=0).sort((a,b)=>distance(p.capital,a.capital)-distance(p.capital,b.capital))[0];
        if(!target)return;
        const units=troops(p).filter(u=>foot(u)&&!u.fighting&&!u.capture&&!u.crossing&&LAND_MASK[u.idx]);
        if(!units.length)return;
        const shore=this.botLand(p.id).sort((a,b)=>distance(a,target.capital)-distance(b,target.capital))[0];
        if(shore===undefined)return;
        const u=units.sort((a,b)=>b.count-a.count)[0];
        this.orderMove(p,u,shore);
        p.deployment={enemy:target.id,posts:[{u,idx:shore}],start:this.nowMs+10000,expires:this.nowMs+45000};
        return;
      }
      if(this.rng()>=.025) return;
      const forces=troops(p).filter(u=>!isShip(u)&&LAND_MASK[u.idx]&&!u.capture&&!u.crossing&&!u.guard&&!u.mergeInto);
      if(forces.filter(u=>!isGun(u)).length<2) return;
      const land=this.botLand(p.id);
      let enemy,point,best=38;
      for(const q of others) if(valid(q)) {
        for(const v of troops(q)) if(LAND_MASK[v.idx]&&this.canSee(p,q,v.idx,forces)) {
          for(const i of land) {
            const d=cheb(i,v.idx);
            if(d<best) {best=d;enemy=q.id;point=v.idx;}
          }
        }
      }
      if(!enemy) return;
      const posts=[];
      forces.sort((a,b)=>Number(isGun(a))-Number(isGun(b))||cheb(a.idx,point)-cheb(b.idx,point));
      for(const u of forces) {
        let idx,score=Infinity;
        for(const i of land) {
          if(posts.some(post=>cheb(post.idx,i)<4)) continue;
          const d=Math.abs(cheb(i,point)-(isGun(u)?Math.max(8,best+4):best))+cheb(i,u.idx)*.08;
          if(d<score) {score=d;idx=i;}
        }
        if(idx!==undefined) posts.push({u,idx});
      }
      if(posts.filter(post=>!isGun(post.u)).length<2) return;
      p.deployment={enemy,posts,start:this.nowMs+10000,expires:this.nowMs+45000};
      p.nextCampaign=this.nowMs+90000;
      for(const post of posts) this.orderMove(p,post.u,post.idx);
    }

    // All bots acting on the same simulation step share one ownership scan.
    botLand(pid) {
      if(this.landTime!==this.nowMs || !this.landIndex) {
        this.landTime=this.nowMs;
        const land=this.landIndex=[];
        for(let i=0;i<N;i++) {
          const id=this.grid[i];
          if(id>0 && LAND_MASK[i]) (land[id]??=[]).push(i);
        }
      }
      return this.landIndex[pid]||[];
    }

    // Pick an outward arc with both ends anchored on friendly territory.
    botArc(p,u,enemy) {
      const near=[];
      for(const i of this.botLand(p.id)) if(
          anyNeighbor(i,j=>this.grid[j]===enemy.id && LAND_MASK[j])) near.push(i);
      near.sort((a,b)=>cheb(a,u.idx)-cheb(b,u.idx));
      for(const a of near.slice(0,32)) {
        const ax=a%COLS,ay=Math.floor(a/COLS);
        for(const radius of [8,6,4]) for(const direction of [1,-1,COLS,-COLS]) {
          const nx=direction%COLS,ny=Math.trunc(direction/COLS);
          for(const sign of [1,-1]) {
            const waypoints=[a];
            let depth=0;
            for(let k=1;k<=8;k++) {
              const t=k*Math.PI/8, out=Math.sin(t)*radius, along=(1-Math.cos(t))*radius*sign;
              const x=Math.round(ax+nx*out-ny*along),y=Math.round(ay+ny*out+nx*along);
              if(x<0||x>=COLS||y<0||y>=ROWS) break;
              const i=y*COLS+x;
              if(!LAND_MASK[i] || (this.grid[i]!==p.id && this.grid[i]!==enemy.id)) break;
              if(this.grid[i]===enemy.id) depth++;
              waypoints.push(i);
            }
            if(waypoints.length===9 && depth>=5 && this.grid[waypoints[8]]===p.id)
              return {enemy:enemy.id,waypoints,last:a};
          }
        }
      }
      return null;
    }

    dropGuard(p,u,idx) {
      if(u.count<200 || cheb(u.arc.last,idx)<4 || this.grid[idx]!==p.id) return;
      u.arc.last=idx;
      u.count-=100;
      p.extraUnits.push({id:'a'+this.nextUnitId++,idx,count:100,target:null,guard:u.id,stepMs:0});
    }

    botRegroup(p,leader,units) {
      leader.arc=null;
      this.orderMove(p,leader,null);
      leader.rallyUntil=this.nowMs+30000;
      for(const g of units) if(g.guard===leader.id) {
        g.guard=null;this.orderMove(p,g,leader.idx);g.mergeInto=leader.id;
      }
    }

    botExpand(p) {
      this.botEconomy(p);
      const enemies=this.aliveList().filter(q=>this.hostile(p.id,q.id));
      if(enemies.length) p.deployment=null;
      const reserved=[];
      let border;
      let candidates;
      const units=[p.unit,...p.extraUnits].filter(Boolean);
      if(enemies.length&&p.aircraft.length&&this.nowMs>=(p.nextFlight||0)) {
        p.nextFlight=this.nowMs+3000;
        for(const a of p.aircraft) {
          if(a.state!=='parked'||a.ready>this.nowMs)continue;
          const range=flightRange(a,p.buildings.find(b=>b.id===a.base));
          const targets=[];
          for(const q of enemies) {
            if(a.kind==='fighter')for(const enemy of q.aircraft)
              if(enemy.state!=='parked'&&distance(a.idx,enemy.idx)<=range&&this.canSee(p,q,enemy.idx,units))
                targets.unshift(enemy.idx);
            if(a.kind==='bomber')for(const b of this.targets(q))
              if(distance(a.idx,b.cell)<=range&&this.canSee(p,q,b.cell,units,b))targets.push(b.cell);
            for(const u of troops(q))if(!hiddenSub(u,this.nowMs)&&distance(a.idx,u.idx)<=range&&this.canSee(p,q,u.idx,units))targets.push(u.idx);
          }
          if(targets.length)this.airCommand(p,{t:'flight',id:a.id,idx:targets[0],mode:a.kind==='recon'?'observe':'strike'});
          else if(a.kind==='fighter'&&p.buildings.some(b=>b.hp<300))this.airCommand(p,{t:'flight',id:a.id,idx:a.idx,mode:'patrol'});
        }
      }
      for(const u of units) if(u.arc) reserved.push(u.arc.center);
      for (const u of units) {
        if(p.deployment?.posts.some(post=>post.u===u)) continue;
        if(u.guard && !units.some(v=>v.id===u.guard && v.arc)) u.guard=null;
        if(u.guard || u.mergeInto) continue;
        if (!u || u.fighting || u.capture || u.crossing) continue;
        const near=(isShip(u)||LAND_MASK[u.idx])&&enemies.find(q=>q.capital>=0&&cheb(u.idx,q.capital)<=(isShip(u)?specOf(u).range:10));
        if(near&&!u.attack){this.orderMove(p,u,near.capital);continue;}
        if(isShip(u)) {
          if(u.target===null && enemies.length && this.nowMs>=(u.patrolDue||0)) {
            u.patrolDue=this.nowMs+5000;
            const shore=enemies.flatMap(q=>this.botLand(q.id).filter(i=>anyNeighbor(i,j=>!LAND_MASK[j])));
            const goals=enemies.flatMap(q=>troops(q).filter(v=>!hiddenSub(v,this.nowMs)&&this.canSee(p,q,v.idx,units)).map(v=>v.idx));
            const choices=goals.length?goals:shore;
            if(choices.length) this.orderMove(p,u,choices.sort((a,b)=>cheb(a,u.idx)-cheb(b,u.idx))[0]);
          }
          continue;
        }
        if(isGun(u)) {
          if(!enemies.length||u.target!==null) continue;
          const targets=enemies.flatMap(q=>troops(q).filter(v=>LAND_MASK[v.idx]&&this.canSee(p,q,v.idx,units)).map(v=>v.idx));
          const goal=targets.sort((a,b)=>cheb(a,u.idx)-cheb(b,u.idx))[0];
          if(goal!==undefined&&cheb(u.idx,goal)>PRODUCTS.artillery.range) this.orderMove(p,u,goal);
          continue;
        }
        if(u.attack) continue;
        if(u.rallyUntil) {
          if(this.nowMs<u.rallyUntil && units.some(v=>v.mergeInto===u.id)) continue;
          u.rallyUntil=0;
        }
        if(u.arc && !this.hostile(p.id,u.arc.enemy)) {this.botRegroup(p,u,units);continue;}
        if(!u.arc && u.count>=500 && LAND_MASK[u.idx] && enemies.length &&
           this.nowMs>=(u.nextArc||0)) {
          u.nextArc=this.nowMs+12000;
          for(const q of enemies) {
            u.arc=this.botArc(p,u,q);
            if(u.arc) {
              u.arc.center=u.arc.waypoints[4];
              if(reserved.some(i=>cheb(i,u.arc.center)<6)) {u.arc=null;continue;}
              reserved.push(u.arc.center);this.orderMove(p,u,null);break;
            }
          }
        }
        if(u.arc) {
          if(u.target!==null) continue;
          while(u.arc.waypoints[0]===u.idx) u.arc.waypoints.shift();
          if(!u.arc.waypoints.length) this.botRegroup(p,u,units);
          else this.orderMove(p,u,u.arc.waypoints.shift());
          continue;
        }
        if(u.target!==null) continue;
        if(!border && enemies.length) {
          border=[];
          const outer=[];
          for(const q of enemies) for(const i of this.botLand(q.id)) {
            if(adjacentOwned(this.grid,i,p.id)) border.push(i);
            else if(anyNeighbor(i,j=>!LAND_MASK[j] || this.grid[j]===-1)) outer.push(i);
          }
          if(!border.length) border=outer;
        }
        let goal, distance=Infinity;
        for (const i of border||[]) if(i!==u.idx && !this.pending.has(i)) {
          const score=cheb(i,u.idx)+(reserved.some(j=>cheb(i,j)<5)?12:0);
          if(score<distance) {goal=i;distance=score;}
        }
        if(goal!==undefined) reserved.push(goal);
        if (goal===undefined) {
          if (u.target!==null) continue;
          if (!candidates) {
            candidates=[];
            for (const i of this.botLand(p.id)) anyNeighbor(i,n=>{
              if (LAND_MASK[n] && this.grid[n]===-1 && !this.pending.has(n)) candidates.push(n);
              return false;
            });
          }
          goal=candidates[Math.floor(this.rng()*candidates.length)];
        }
        if (goal!==undefined && goal!==u.target) this.moveInfantry(p.id,goal,u.id);
      }
    }
  }

  /* ------------------------------------------------------------------- ROOM */
  /* Game + bağlı istemciler. Taşıyıcı (WebSocket / yerel) bir send(obj) fonksiyonu verir. */
  class Room {
    constructor(opts) {
      opts = opts || {};
      this.id = opts.id || 'room';
      this.name = opts.name || this.id;
      this.game = new Game(opts);
      this.sends = new Map();       // pid -> send(obj)
      this.emptyTicks = 0;
    }
    welcomeFor(pid, token) {
      return { t: 'welcome', you: pid, token: token, room: this.id, roomName: this.name, cfg: this.game.publicCfg() };
    }
    sendFlags(send) { const f = this.game.flagsFor(null); if (Object.keys(f).length) send({ t: 'flags', f: f }); }
    join(send, msg) {
      const r = this.game.addPlayer({ name: msg && msg.name, color: msg && msg.color, flag: msg && msg.flag }, false);
      if (!r.ok) return r;
      this.sends.set(r.pid, send);
      send(this.welcomeFor(r.pid, r.token));
      this.sendFlags(send);
      const mine = this.game.flagsFor([r.pid]);
      if (mine[r.pid]) for (const [pid, s] of this.sends) if (pid !== r.pid) s({ t: 'flags', f: mine });
      this.flush();
      return r;
    }
    findByToken(token) {
      if (typeof token !== 'string' || token.length < 16) return null;
      for (const p of this.game.players.values()) if (!p.isBot && p.token === token) return p;
      return null;
    }
    resume(token, send, lastSeq=0) {
      const p = this.findByToken(token);
      if (!p) return { ok: false, code: 'resume_failed', text: 'Oturum bulunamadı veya süresi doldu.' };
      this.sends.set(p.id, send);
      this.game.setConnected(p.id, true);
      send({...this.welcomeFor(p.id, p.token),lastSeq});
      this.sendFlags(send);
      send(this.game.snapshotFor(p.id));
      return { ok: true, pid: p.id, token: p.token };
    }
    detach(pid, send) {
      if (send && this.sends.get(pid) !== send) return; // eski bağlantı, yeni bağlantıyı bozmasın
      this.sends.delete(pid);
      this.game.setConnected(pid, false);
      this.flush();
    }
    receive(pid, msg) {
      this.game.handle(pid, msg);
      this.flush();
    }
    // gerçek zaman ilerletme: fetih ilerlemesi (ms hassasiyeti) + saniyelik tick
    advance(ms) {
      const g = this.game;
      const before = g.tickCount;
      g.advance(ms);
      if (g.tickCount !== before) this.emptyTicks = (g.connectedHumans() === 0) ? this.emptyTicks + (g.tickCount - before) : 0;
      this.flush();
    }
    tick() { this.advance(1000); }
    flush() {
      const items = this.game.drain();
      for (const it of items) {
        if (it.to === 'all') { for (const send of this.sends.values()) send(it.msg); }
        else { const s = this.sends.get(it.to); if (s) s(it.msg); }
      }
    }
    drainSuspects() { const a = Array.from(this.game.suspects); this.game.suspects.clear(); return a; }
    info() { return Object.assign({ id: this.id, name: this.name }, this.game.info()); }
    isFinished() {
      const g = this.game;
      if (g.phase === 'ENDED' && g.overTimer <= 0) return true;
      if (g.phase === 'LOBBY') return g.humanCount() === 0;
      return this.emptyTicks >= g.cfg.EMPTY_ROOM_SECONDS;
    }
  }

  const api={
    forMap,PROTOCOL, CONFIG, PALETTE, PALETTE_HEX, SEA_COLOR, LAND_COLOR, MAP_DATA, MAP_HASH, ROWS, COLS, N, LAND_MASK, DIRS8,
    FLAG_W, FLAG_H, FLAG_B64_LEN, REJECT_TEXT, Game, Room, captureCheck, adjacentOwned, anyNeighbor, rleEncode, rleDecode,
    freshGrid, sanitizeName, sanitizeChat, normalizeColor, hexToRgb, colorDistance, pairKey, mulberry32, hash32, gridHash,
    validateFlag, isBlueish, hslToHex, cheb, expansionRate, INDUSTRY, siteFor, PRODUCTS, specOf, isTank
  };
  return api;
});
    
