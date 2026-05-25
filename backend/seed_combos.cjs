const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

const FLAVORS = ['Truyền thống', 'Phô mai', 'Socola', 'Matcha'];
const DRINK_TYPES = ['Coca Cola', 'Pepsi', 'Sprite'];

const comboOptions = [
  // COMBOS
  { comboId: 'c1', name: 'Combo Single', price: 85000, category: 'combo', desc: '1 Bắp M + 1 Nước L', isCustom: true },
  { comboId: 'c2', name: 'Combo Couple', price: 125000, category: 'combo', desc: '1 Bắp L + 2 Nước L', isCustom: true },
  { comboId: 'c3', name: 'Combo Family', price: 195000, category: 'combo', desc: '2 Bắp L + 4 Nước L', isCustom: true },
  
  // POPCORN
  ...FLAVORS.flatMap(flavor => [
    { comboId: `p-${flavor}-s`, name: `Bắp ${flavor} (S)`, price: flavor === 'Truyền thống' ? 45000 : 55000, category: 'popcorn', isCustom: false },
    { comboId: `p-${flavor}-m`, name: `Bắp ${flavor} (M)`, price: flavor === 'Truyền thống' ? 55000 : 65000, category: 'popcorn', isCustom: false },
    { comboId: `p-${flavor}-l`, name: `Bắp ${flavor} (L)`, price: flavor === 'Truyền thống' ? 65000 : 75000, category: 'popcorn', isCustom: false },
  ]),
  
  // DRINKS
  ...DRINK_TYPES.flatMap(drink => [
    { comboId: `d-${drink}-s`, name: `${drink} (S)`, price: 35000, category: 'drink', isCustom: false },
    { comboId: `d-${drink}-m`, name: `${drink} (M)`, price: 45000, category: 'drink', isCustom: false },
    { comboId: `d-${drink}-l`, name: `${drink} (L)`, price: 55000, category: 'drink', isCustom: false },
  ])
];

async function seed() {
  for (const c of comboOptions) {
    await prisma.combo.upsert({
      where: { code: c.comboId },
      update: {
        name: c.name,
        price: c.price,
        category: c.category,
        description: c.desc || null,
        isCustom: c.isCustom || false,
      },
      create: {
        code: c.comboId,
        name: c.name,
        price: c.price,
        category: c.category,
        description: c.desc || null,
        isCustom: c.isCustom || false,
        status: 'ACTIVE'
      }
    });
  }
  console.log('Seeded combos successfully.');
}

seed().catch(console.error).finally(() => prisma.$disconnect());
