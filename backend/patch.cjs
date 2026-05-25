const fs = require('fs');

let service = fs.readFileSync('src/services/customer-staff.service.js', 'utf8');
service = service.replace(/async listCinemas\(query = \{\}\) \{/, `async listCombos() {
    const combos = await prisma.combo.findMany({
      where: { status: 'ACTIVE' },
      orderBy: { name: 'asc' },
    });
    return combos.map(combo => ({
      ...combo,
      comboId: combo.code,
      isCustom: combo.isCustom,
      category: combo.category,
      desc: combo.description
    }));
  },

  async listCinemas(query = {}) {`);
fs.writeFileSync('src/services/customer-staff.service.js', service);

let ctrl = fs.readFileSync('src/controllers/customer.controller.js', 'utf8');
ctrl = ctrl.replace(/async listCinemas\(req, res\) \{/, `async listCombos(_req, res) {
    const data = await customerService.listCombos();
    return sendSuccess(res, data, 'Fetched combos successfully');
  },

  async listCinemas(req, res) {`);
fs.writeFileSync('src/controllers/customer.controller.js', ctrl);

let route = fs.readFileSync('src/routes/customer.routes.js', 'utf8');
route = route.replace(/customerRouter\.get\('\/cinemas',/, `customerRouter.get('/combos', asyncHandler(customerController.listCombos));\ncustomerRouter.get('/cinemas',`);
fs.writeFileSync('src/routes/customer.routes.js', route);

console.log('Modified backend files for Combos successfully.');
