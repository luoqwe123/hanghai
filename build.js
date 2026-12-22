/**
 * 内容数据校验脚本
 * 运行：node build.js
 *
 * 新方案不再生成每个分类/产品的 HTML 文件。
 * 页面由 index.html + data/catalog.js + main.js 在运行时渲染，
 * 本脚本只负责在发布前检查内容数据的完整性和资源引用。
 */
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = __dirname;
const sandbox = { window: {} };
vm.createContext(sandbox);
vm.runInContext(fs.readFileSync(path.join(ROOT, 'data/catalog.js'), 'utf8'), sandbox);

const CATALOG = sandbox.window.CATALOG;
const SITE = sandbox.window.SITE;
const errors = [];

function check(condition, message) {
    if (!condition) { errors.push(message); }
}

function exists(relativePath) {
    return fs.existsSync(path.join(ROOT, relativePath));
}

if (!CATALOG || !SITE) {
    console.error('内容数据加载失败：请检查 data/catalog.js 是否暴露 CATALOG 和 SITE。');
    process.exit(1);
}

const categoryIds = new Set();
const productIds = new Set();
let categoryCount = 0;

function walkCategories(nodes, parentId) {
    nodes.forEach((node) => {
        categoryCount += 1;
        check(!categoryIds.has(node.id), `分类 id 重复：${node.id}`);
        check(Boolean(node.name), `分类 ${node.id} 缺少 name`);
        categoryIds.add(node.id);
        if (node.children) { walkCategories(node.children, node.id); }
    });
}
walkCategories(CATALOG.categories, null);

CATALOG.products.forEach((product) => {
    check(!productIds.has(product.id), `产品 id 重复：${product.id}`);
    check(Boolean(product.name), `产品 ${product.id} 缺少 name`);
    check(categoryIds.has(product.categoryId), `产品 ${product.id} 关联的分类不存在：${product.categoryId}`);
    if (product.image && /^assets\//.test(product.image)) {
        check(exists(product.image), `产品 ${product.id} 的图片不存在：${product.image}`);
    }
    productIds.add(product.id);
});

function checkAsset(name, label) {
    check(exists(path.join('assets/gsea', name)), `${label} 引用的图片不存在：${name}`);
}

function checkHash(href, label) {
    check(typeof href === 'string' && href.indexOf('#/') === 0, `${label} 的链接格式不正确：${href}`);
}

[SITE.logo, SITE.footerLogo, SITE.favicon].forEach((name) => checkAsset(name, '站点配置'));
checkAsset(SITE.home.hero.image, '首页 Hero');
checkAsset(SITE.home.about.image, '首页关于我们');
SITE.home.features.items.forEach((item) => {
    check(categoryIds.has(item.categoryId), `首页特色分类不存在：${item.categoryId}`);
    checkAsset(item.icon, `首页特色分类 ${item.categoryId}`);
    checkAsset(item.image, `首页特色分类 ${item.categoryId}`);
});
SITE.home.stats.forEach((stat) => {
    checkHash(stat.href, `首页统计卡 ${stat.value}`);
    checkAsset(stat.image, `首页统计卡 ${stat.value}`);
});
SITE.home.equipment.items.forEach((item) => {
    check(categoryIds.has(item.categoryId), `首页设备分类不存在：${item.categoryId}`);
    checkAsset(item.image, `首页设备 ${item.categoryId}`);
});
[SITE.home.hero.primary, SITE.home.hero.secondary, SITE.home.about.cta].forEach((item) => {
    checkHash(item.href, '首页按钮');
});
SITE.nav.forEach((item) => {
    if (item.mega) { return; }
    if (item.dropdown) {
        (item.items || []).forEach((link) => checkHash(link.href, `导航 ${item.label} / ${link.label}`));
        return;
    }
    checkHash(item.href, `导航 ${item.label}`);
});
Object.keys(SITE.pages || {}).forEach((key) => {
    var page = SITE.pages[key];
    check(Boolean(page.title && page.lead), `页面 ${key} 缺少标题或简介`);
    check(Array.isArray(page.blocks), `页面 ${key} 缺少内容块`);
});
SITE.footer.columns.forEach((column) => {
    column.links.forEach((link) => checkHash(link.href, `页脚 ${link.label}`));
});

if (errors.length) {
    console.error(`校验失败（${errors.length} 项）：`);
    errors.forEach((error) => console.error('  - ' + error));
    process.exit(1);
}

console.log(`校验通过：${categoryCount} 个分类，${CATALOG.products.length} 个产品，站点配置与图片引用均有效。`);
console.log('页面由单入口 index.html 动态渲染，无需生成分类/产品 HTML。');
