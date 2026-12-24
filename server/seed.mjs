// Initial catalog. `art` keys map to the SVG artwork drawn by the clients
// (web index.html today, mini program later), so the server stays art-agnostic.
export const SEED_CATALOG = [
  // flowers (price per stem, in cents)
  { kind: 'flower', slug: 'peony',        name: 'Peony',        name_zh: '牡丹',     price_cents: 600, art: 'peony',        sort: 1 },
  { kind: 'flower', slug: 'dahlia',       name: 'Dahlia',       name_zh: '大丽花',   price_cents: 500, art: 'dahlia',       sort: 2 },
  { kind: 'flower', slug: 'delphinium',   name: 'Delphinium',   name_zh: '飞燕草',   price_cents: 500, art: 'delphinium',   sort: 3 },
  { kind: 'flower', slug: 'daisy',        name: 'Daisy',        name_zh: '小雏菊',   price_cents: 300, art: 'daisy',        sort: 4 },
  { kind: 'flower', slug: 'tulip',        name: 'Tulip',        name_zh: '郁金香',   price_cents: 400, art: 'tulip',        sort: 5 },
  { kind: 'flower', slug: 'rose',         name: 'Rose',         name_zh: '玫瑰',     price_cents: 600, art: 'rose',         sort: 6 },
  { kind: 'flower', slug: 'ranunculus',   name: 'Ranunculus',   name_zh: '洋牡丹',   price_cents: 500, art: 'ranunculus',   sort: 7 },
  { kind: 'flower', slug: 'anemone',      name: 'Anemone',      name_zh: '银莲花',   price_cents: 500, art: 'anemone',      sort: 8 },
  { kind: 'flower', slug: 'craspedia',    name: 'Billy buttons',name_zh: '黄金球',   price_cents: 300, art: 'craspedia',    sort: 9 },
  { kind: 'flower', slug: 'eucalyptus',   name: 'Eucalyptus',   name_zh: '尤加利叶', price_cents: 300, art: 'eucalyptus',   sort: 10 },
  { kind: 'flower', slug: 'sunflower',    name: 'Sunflower',    name_zh: '向日葵',   price_cents: 500, art: 'sunflower',    sort: 11 },
  { kind: 'flower', slug: 'lily',         name: 'Lily',         name_zh: '百合',     price_cents: 600, art: 'lily',         sort: 12 },
  { kind: 'flower', slug: 'carnation',    name: 'Carnation',    name_zh: '康乃馨',   price_cents: 400, art: 'carnation',    sort: 13 },
  { kind: 'flower', slug: 'hydrangea',    name: 'Hydrangea',    name_zh: '绣球',     price_cents: 600, art: 'hydrangea',    sort: 14 },
  { kind: 'flower', slug: 'lavender',     name: 'Lavender',     name_zh: '薰衣草',   price_cents: 400, art: 'lavender',     sort: 15 },
  { kind: 'flower', slug: 'sakura',       name: 'Sakura',       name_zh: '樱花',     price_cents: 500, art: 'sakura',       sort: 16 },
  { kind: 'flower', slug: 'iris',         name: 'Iris',         name_zh: '鸢尾',     price_cents: 500, art: 'iris',         sort: 17 },
  { kind: 'flower', slug: 'poppy',        name: 'Poppy',        name_zh: '虞美人',   price_cents: 400, art: 'poppy',        sort: 18 },
  { kind: 'flower', slug: 'jasmine',      name: 'Jasmine',      name_zh: '茉莉',     price_cents: 400, art: 'jasmine',      sort: 19 },
  { kind: 'flower', slug: 'babysbreath',  name: "Baby's breath",name_zh: '满天星',   price_cents: 300, art: 'babysbreath',  sort: 20 },
  // vases (flat price)
  { kind: 'vase', slug: 'cobalt',     name: 'Cobalt vase',     name_zh: '宝蓝花瓶',   price_cents: 0, art: 'cobalt',     sort: 1 },
  { kind: 'vase', slug: 'terracotta', name: 'Terracotta vase', name_zh: '陶土花瓶',   price_cents: 0, art: 'terracotta', sort: 2 },
  { kind: 'vase', slug: 'cream',      name: 'Cream vase',      name_zh: '奶油花瓶',   price_cents: 0, art: 'cream',      sort: 3 },
  { kind: 'vase', slug: 'sage',       name: 'Sage vase',       name_zh: '鼠尾草花瓶', price_cents: 0, art: 'sage',       sort: 4 },
  // wrapping paper / bags (flat price, includes the wrap service fee base)
  { kind: 'wrap', slug: 'kraft',  name: 'Kraft paper',  name_zh: '牛皮纸',   price_cents: 1400, art: 'kraft',  sort: 1 },
  { kind: 'wrap', slug: 'blush',  name: 'Blush paper',  name_zh: '粉雾纸',   price_cents: 1600, art: 'blush',  sort: 2 },
  { kind: 'wrap', slug: 'linen',  name: 'Linen bag',    name_zh: '亚麻花袋', price_cents: 2200, art: 'linen',  sort: 3 },
  { kind: 'wrap', slug: 'clear',  name: 'Clear film',   name_zh: '透明花膜', price_cents: 1200, art: 'clear',  sort: 4 },
  // ribbons
  { kind: 'ribbon', slug: 'red',   name: 'Red ribbon',   name_zh: '红色缎带', price_cents: 0, art: 'red',   sort: 1 },
  { kind: 'ribbon', slug: 'pink',  name: 'Pink ribbon',  name_zh: '粉色缎带', price_cents: 0, art: 'pink',  sort: 2 },
  { kind: 'ribbon', slug: 'gold',  name: 'Gold ribbon',  name_zh: '金色丝带', price_cents: 200, art: 'gold', sort: 3 },
];
