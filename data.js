// 食材与 Aldi UK 商品数据
// 价格来源：aldi.co.uk 官网分类页，2026-12-09/10 抓取；带 est:true 的为估价，请到店核对后在 App 里改。
// 营养为每 100g 可食部分（生重）近似值；yield = 可食比例（带骨/去皮损耗）。
// kcal 千卡, p 蛋白质 g, f 脂肪 g, c 碳水 g, fib 膳食纤维 g

window.ALDI_DATE = '2026-12-10';

window.ALDI = {
  protein: [
    { id:'ckbr1000', name:'鸡胸肉 Chicken Breast Fillets', pack:1000, price:6.69, kcal:106, p:24, f:1.3, c:0 },
    { id:'ckbr650',  name:'鸡胸肉 650g装', pack:650, price:4.69, kcal:106, p:24, f:1.3, c:0, group:'ckbr' },
    { id:'ckmini600',name:'鸡胸小里脊 Mini Fillets', pack:600, price:4.09, kcal:106, p:24, f:1.3, c:0 },
    { id:'ckdice600',name:'鸡胸肉丁 Diced Chicken Breast', pack:600, price:3.99, kcal:106, p:24, f:1.3, c:0 },
    { id:'ckthf900', name:'去骨鸡腿肉 Thigh Fillets', pack:900, price:5.39, kcal:150, p:19, f:8, c:0 },
    { id:'ckdrf900', name:'去骨鸡腿排 Drum Fillets', pack:900, price:3.99, kcal:160, p:19, f:9, c:0 },
    { id:'ckdrum1k', name:'带骨鸡琵琶腿 Drumsticks', pack:1000, price:2.15, kcal:170, p:18, f:10, c:0, yield:0.68 },
    { id:'cklegs1k', name:'带骨整鸡腿 Chicken Legs', pack:1000, price:2.05, kcal:190, p:17, f:13, c:0, yield:0.7 },
    { id:'ckthigh1k',name:'带骨鸡腿 Chicken Thighs', pack:1000, price:2.95, kcal:200, p:17, f:14, c:0, yield:0.72 },
    { id:'ckwing1k', name:'鸡翅 Chicken Wings', pack:1000, price:2.09, kcal:210, p:18, f:15, c:0, yield:0.6 },
    { id:'tkbr375',  name:'火鸡胸排 Turkey Breast Steaks 2%', pack:375, price:3.69, kcal:105, p:24, f:2, c:0 },
    { id:'tkmin500', name:'火鸡肉末 Turkey Mince 7%', pack:500, price:2.99, kcal:150, p:20, f:7, c:0 },
    { id:'bfmin5',   name:'瘦牛肉末 Lean Steak Mince 5%', pack:500, price:5.19, kcal:125, p:21, f:5, c:0 },
    { id:'bfmin20',  name:'牛肉末 Beef Mince 20%', pack:500, price:3.45, kcal:250, p:17, f:20, c:0 },
    { id:'bfdice',   name:'牛肉块 British Diced Beef', pack:400, price:4.49, kcal:140, p:21, f:6, c:0 },
    { id:'bfrump',   name:'西冷/臀肉牛排 Rump Steak', pack:232, price:3.99, kcal:160, p:22, f:7, c:0 },
    { id:'bfrumpxl', name:'臀肉牛排 XXL Rump Steaks', pack:800, price:13.49, kcal:160, p:22, f:7, c:0 },
    { id:'bfsteak',  name:'牛排 Everyday Beef Steak', pack:227, price:3.19, kcal:170, p:21, f:9, c:0 },
    { id:'bfsirl',   name:'沙朗牛排 Sirloin Steak', pack:195, price:4.59, kcal:200, p:21, f:13, c:0 },
    { id:'bfball5',  name:'低脂牛肉丸 Skinny Meatballs 5%', pack:340, price:3.39, kcal:135, p:18, f:5, c:2 },
    { id:'pkfil',    name:'猪里脊 Lean Pork Fillet', pack:500, price:3.48, kcal:110, p:22, f:2.5, c:0 },
    { id:'pkmed',    name:'猪里脊圆排 Lean Loin Medallions', pack:400, price:3.69, kcal:120, p:22, f:3.5, c:0 },
    { id:'pkmin5',   name:'瘦猪肉末 Lean Pork Mince 5%', pack:500, price:2.39, kcal:125, p:21, f:5, c:0 },
    { id:'pkloin',   name:'猪大排 Pork Loin Steaks', pack:480, price:2.99, kcal:180, p:21, f:10, c:0 },
    { id:'pkshld',   name:'猪肩肉排 Pork Shoulder Steaks', pack:700, price:3.89, kcal:210, p:18, f:15, c:0 },
    { id:'pkbelly',  name:'五花肉片 Pork Belly Slices', pack:500, price:3.39, kcal:450, p:10, f:45, c:0 },
    { id:'slm4',     name:'三文鱼柳 Salmon Fillets 4 Pack', pack:480, price:6.85, kcal:200, p:20, f:13, c:0 },
    { id:'slm2',     name:'三文鱼柳 Salmon Fillets 2 Pack', pack:240, price:3.49, kcal:200, p:20, f:13, c:0 },
    { id:'slmpc',    name:'三文鱼碎块 Salmon Pieces', pack:250, price:2.95, kcal:200, p:20, f:13, c:0 },
    { id:'cod2',     name:'鳕鱼柳 Cod Fillets 2 Pack', pack:250, price:4.99, kcal:80, p:18, f:0.7, c:0 },
    { id:'hake',     name:'无须鳕 Hake Fillets', pack:250, price:3.45, kcal:85, p:18, f:1, c:0 },
    { id:'basa',     name:'巴沙鱼 Basa Fillets 2 Pack', pack:250, price:1.79, kcal:90, p:14, f:3, c:0 },
    { id:'seabass',  name:'海鲈鱼 Sea Bass Fillets', pack:180, price:3.29, kcal:120, p:20, f:4, c:0 },
    { id:'trout',    name:'鳟鱼柳 Trout Fillets', pack:240, price:3.99, kcal:140, p:20, f:6, c:0 },
    { id:'mackerel', name:'烟熏鲭鱼 Hot Smoked Mackerel', pack:200, price:3.29, kcal:300, p:19, f:25, c:0 },
    { id:'prawn',    name:'大虾仁(生) King Prawns', pack:165, price:2.99, kcal:70, p:16, f:0.6, c:0 },
    { id:'tuna',     name:'水浸金枪鱼罐头 Tuna in Spring Water(沥干约102g)', pack:102, price:0.63, kcal:110, p:25, f:1, c:0 },
  ],
  veg: [
    { id:'broc',   name:'西兰花 Broccoli', pack:360, price:0.86, kcal:34, p:2.8, f:0.4, c:4, fib:2.6 },
    { id:'cauli',  name:'菜花 Cauliflower(1颗≈600g)', pack:600, price:1.18, kcal:25, p:1.9, f:0.3, c:3, fib:2 },
    { id:'sprout', name:'抱子甘蓝 Brussels Sprouts', pack:500, price:0.89, kcal:43, p:3.4, f:0.3, c:5, fib:3.8 },
    { id:'spin',   name:'嫩菠菜 Baby Spinach', pack:240, price:1.09, kcal:23, p:2.9, f:0.4, c:1.4, fib:2.2 },
    { id:'pepwk',  name:'彩椒(丑果装) Wonky Mixed Peppers', pack:600, price:1.69, kcal:28, p:1, f:0.3, c:5, fib:1.8 },
    { id:'pep3',   name:'彩椒3个 Mixed Peppers(≈480g)', pack:480, price:1.75, kcal:28, p:1, f:0.3, c:5, fib:1.8 },
    { id:'cherry', name:'樱桃番茄 Cherry Tomatoes', pack:330, price:0.89, kcal:18, p:0.9, f:0.2, c:3, fib:1.2 },
    { id:'vinetom',name:'藤番茄 Vine Tomatoes', pack:500, price:1.29, kcal:18, p:0.9, f:0.2, c:3, fib:1.2 },
    { id:'cuc',    name:'黄瓜 Cucumber(1根≈300g)', pack:300, price:0.99, kcal:15, p:0.7, f:0.1, c:2.5, fib:0.5 },
    { id:'onion',  name:'洋葱 Brown Onions', pack:1000, price:0.95, kcal:40, p:1.1, f:0.1, c:8, fib:1.7 },
    { id:'bcorn',  name:'玉米笋 Baby Corn', pack:145, price:1.09, kcal:26, p:2, f:0.2, c:4, fib:2 },
    { id:'aspar',  name:'芦笋尖 Asparagus Tips', pack:100, price:1.39, kcal:20, p:2.2, f:0.1, c:2, fib:2.1 },
    { id:'leaf',   name:'混合生菜 Mixed Leaf Salad', pack:200, price:0.95, kcal:17, p:1.3, f:0.2, c:2, fib:1.5 },
    { id:'squash', name:'南瓜 Butternut Squash(1个≈900g)', pack:900, price:1.09, kcal:45, p:1, f:0.1, c:10, fib:2, yield:0.8 },
    { id:'beet',   name:'熟甜菜根 Cooked Beetroot', pack:500, price:0.75, kcal:43, p:1.7, f:0.2, c:8, fib:2.8 },
    { id:'carrot', name:'胡萝卜 Carrots', pack:1000, price:0.55, kcal:41, p:0.9, f:0.2, c:8, fib:2.8, est:true },
    { id:'mush',   name:'白蘑菇 Closed Cup Mushrooms', pack:300, price:0.89, kcal:22, p:3.1, f:0.3, c:1, fib:1, est:true },
    { id:'courg',  name:'西葫芦 Courgettes', pack:500, price:1.09, kcal:17, p:1.2, f:0.3, c:2, fib:1, est:true },
    { id:'cabb',   name:'卷心菜 Savoy/White Cabbage(1颗≈900g)', pack:900, price:0.79, kcal:25, p:1.3, f:0.1, c:4, fib:2.5, est:true },
    { id:'beans',  name:'四季豆 Green Beans', pack:200, price:0.99, kcal:31, p:1.8, f:0.2, c:4, fib:3, est:true },
    { id:'frzveg', name:'冷冻混合蔬菜 Frozen Mixed Veg', pack:1000, price:1.15, kcal:50, p:3, f:0.5, c:7, fib:3, est:true },
    { id:'swpot',  name:'红薯 Sweet Potatoes(偏主食)', pack:1000, price:0.89, kcal:86, p:1.6, f:0.1, c:20, fib:3 },
    { id:'bpot',   name:'小土豆 Baby Potatoes(偏主食)', pack:1000, price:0.99, kcal:75, p:2, f:0.1, c:17, fib:1.8 },
  ],
  oil: [
    { id:'rape',  name:'菜籽油 British Rapeseed Oil', pack:500, price:2.49, kcal:900, f:100, q:5, note:'单不饱和高、含 Omega-3，耐热' },
    { id:'olive', name:'橄榄油 Olive Oil', pack:1000, price:5.29, kcal:900, f:100, q:4.5, note:'单不饱和高，适合炒' },
    { id:'evoo',  name:'特级初榨橄榄油 Extra Virgin', pack:1000, price:5.99, kcal:900, f:100, q:4.5, note:'适合凉拌/低温' },
    { id:'veg',   name:'植物油 Vegetable Oil', pack:1000, price:1.45, kcal:900, f:100, q:3.5, note:'一般为菜籽油，最便宜' },
    { id:'sun',   name:'葵花籽油 Sunflower Oil', pack:1000, price:1.45, kcal:900, f:100, q:3, note:'Omega-6 偏高' },
  ],
};

// 常见食物速查（手动记录用），每100g
window.FOODS = [
  ['熟米饭',130,2.7,0.3,28],['鸡胸肉',106,24,1.3,0],['去骨鸡腿肉',150,19,8,0],['鸡蛋',143,12.6,9.5,0.7],
  ['瘦牛肉',125,21,5,0],['牛排',160,22,7,0],['瘦猪肉',120,22,3.5,0],['五花肉',450,10,45,0],
  ['三文鱼',200,20,13,0],['鳕鱼',80,18,0.7,0],['虾仁',70,16,0.6,0],['豆腐',76,8,4.8,1.9],
  ['西兰花',34,2.8,0.4,4],['菠菜',23,2.9,0.4,1.4],['番茄',18,0.9,0.2,3],['黄瓜',15,0.7,0.1,2.5],
  ['彩椒',28,1,0.3,5],['洋葱',40,1.1,0.1,8],['胡萝卜',41,0.9,0.2,8],['蘑菇',22,3.1,0.3,1],
  ['卷心菜',25,1.3,0.1,4],['土豆',75,2,0.1,17],['红薯',86,1.6,0.1,20],['面条(熟)',138,4.5,2,25],
  ['全麦面包',247,13,3.4,41],['牛奶',64,3.4,3.6,4.8],['香蕉',89,1.1,0.3,23],['苹果',52,0.3,0.2,14],
  ['食用油',900,0,100,0],
];

// 烹饪方式：每 100g 食材(非米饭)估计吸收/使用的油 g
window.COOK = [
  { id:'raw',   name:'生吃/凉拌(无油)', oil:0 },
  { id:'steam', name:'清蒸', oil:0 },
  { id:'boil',  name:'水煮', oil:0.3 },
  { id:'light', name:'少油炒/煎', oil:1.5 },
  { id:'fry',   name:'正常炒', oil:3 },
  { id:'deep',  name:'油炸/重油', oil:8 },
];
